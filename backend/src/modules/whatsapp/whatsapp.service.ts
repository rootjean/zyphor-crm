import { Injectable, Inject, forwardRef, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { WhatsappSession } from './whatsapp-session.entity';
import * as fs from 'fs';
import * as path from 'path';

// Baileys types — loaded dynamically to avoid ESM issues
let makeWASocket: any;
let useMultiFileAuthState: any;
let DisconnectReason: any;
let fetchLatestBaileysVersion: any;
let Pino: any;
let QRCode: any;

@Injectable()
export class WhatsappService implements OnModuleInit {
  private sessions: Map<string, {
    sock: any;
    qr: string | null;
    connected: boolean;
    phone: string | null;
    tenantId: string;
    connectedAt: string | null;
    reconnecting: boolean;
  }> = new Map();

  private readonly AUTH_DIR = path.join(process.cwd(), 'whatsapp-auth');

  // Injected lazily to avoid circular dependency
  private chatsService: any;
  private chatsGateway: any;
  private leadsService: any;

  constructor(
    @InjectRepository(WhatsappSession)
    private sessionRepo: Repository<WhatsappSession>,
  ) {}

  setServices(chatsService: any, chatsGateway: any, leadsService: any) {
    this.chatsService = chatsService;
    this.chatsGateway = chatsGateway;
    this.leadsService = leadsService;
  }

  async onModuleInit() {
    // Dynamically load ESM-only baileys
    try {
      const baileys = await (Function('return import("@whiskeysockets/baileys")')() as Promise<any>);
      makeWASocket = baileys.default;
      useMultiFileAuthState = baileys.useMultiFileAuthState;
      DisconnectReason = baileys.DisconnectReason;
      fetchLatestBaileysVersion = baileys.fetchLatestBaileysVersion;
      Pino = (await (Function('return import("pino")')() as Promise<any>)).default;
      QRCode = require('qrcode');

      if (!fs.existsSync(this.AUTH_DIR)) fs.mkdirSync(this.AUTH_DIR, { recursive: true });

      await this.restoreAllSessions();
    } catch (e) {
      console.warn('Baileys not loaded (ESM issue in dev):', e.message);
    }
  }

  // ── Helpers ──────────────────────────────────────────────────────

  private extractPhoneNumber(jid: string): string | null {
    if (!jid) return null;
    let clean = jid.split('@')[0];
    if (clean.includes(':')) clean = clean.split(':')[0];
    clean = clean.replace(/[^0-9]/g, '');
    return clean.length >= 8 ? clean : null;
  }

  private getFullJid(phone: string): string {
    return `${phone.replace(/[^0-9]/g, '')}@s.whatsapp.net`;
  }

  private isValidContactJid(jid: string): boolean {
    if (!jid) return false;
    if (jid.endsWith('@g.us') || jid.endsWith('@broadcast') ||
        jid.endsWith('@newsletter') || jid.endsWith('@status')) return false;
    return jid.endsWith('@s.whatsapp.net') || jid.endsWith('@lid');
  }

  private extractTextMessage(msg: any): { text: string | null; type: string } {
    if (msg.message?.conversation) return { text: msg.message.conversation, type: 'text' };
    if (msg.message?.extendedTextMessage?.text) return { text: msg.message.extendedTextMessage.text, type: 'text' };
    if (msg.message?.imageMessage?.caption) return { text: msg.message.imageMessage.caption, type: 'image' };
    if (msg.message?.videoMessage?.caption) return { text: msg.message.videoMessage.caption, type: 'video' };
    if (msg.message?.documentMessage?.caption) return { text: msg.message.documentMessage.caption, type: 'document' };
    if (msg.message?.audioMessage) return { text: '[Audio]', type: 'audio' };
    if (msg.message?.stickerMessage) return { text: '[Sticker]', type: 'sticker' };
    return { text: null, type: 'unknown' };
  }

  // ── Session Management ───────────────────────────────────────────

  async createSession(tenantId: string, sessionId: string, label?: string): Promise<void> {
    if (!makeWASocket) throw new Error('Baileys not initialized');

    // Close existing socket if any
    const existing = this.sessions.get(sessionId);
    if (existing?.sock) {
      try { existing.sock.end(); } catch {}
    }

    const authPath = path.join(this.AUTH_DIR, sessionId);
    if (!fs.existsSync(authPath)) fs.mkdirSync(authPath, { recursive: true });

    const { state, saveCreds } = await useMultiFileAuthState(authPath);
    const { version } = await fetchLatestBaileysVersion();

    const sock = makeWASocket({
      version,
      logger: Pino({ level: 'silent' }),
      auth: state,
      browser: ['CRM-SaaS', 'Chrome', '120.0'],
      generateHighQualityLinkPreview: false,
      getMessage: async () => ({ conversation: '' }),
    });

    this.sessions.set(sessionId, {
      sock, qr: null, connected: false,
      phone: null, tenantId, connectedAt: null, reconnecting: false,
    });

    sock.ev.on('creds.update', saveCreds);

    sock.ev.on('connection.update', async (update: any) => {
      const { connection, lastDisconnect, qr } = update;
      const session = this.sessions.get(sessionId);
      if (!session) return;

      if (qr) {
        session.qr = await QRCode.toDataURL(qr);
        await this.sessionRepo.upsert(
          { sessionId, tenantId, label, status: 'qr_pending' },
          ['sessionId'],
        );
        this.chatsGateway?.broadcastWhatsappStatus(tenantId, sessionId, { status: 'qr', qr: session.qr });
        console.log(`📱 QR generated for session: ${sessionId}`);
      }

      if (connection === 'open') {
        session.connected = true;
        session.qr = null;
        session.connectedAt = new Date().toISOString();
        session.reconnecting = false;

        const userId = sock.user?.id?.split(':')?.[0]?.replace(/[^0-9]/g, '');
        if (userId) session.phone = userId;

        await this.sessionRepo.upsert(
          { sessionId, tenantId, label, phone: session.phone, status: 'connected', connectedAt: new Date() },
          ['sessionId'],
        );
        this.chatsGateway?.broadcastWhatsappStatus(tenantId, sessionId, { status: 'connected', phone: session.phone });
        console.log(`✅ Session connected: ${sessionId} (${session.phone})`);
      }

      if (connection === 'close') {
        session.connected = false;
        session.qr = null;
        await this.sessionRepo.update({ sessionId }, { status: 'disconnected' });
        this.chatsGateway?.broadcastWhatsappStatus(tenantId, sessionId, { status: 'disconnected' });

        const statusCode = lastDisconnect?.error?.output?.statusCode;
        const shouldReconnect = statusCode !== DisconnectReason.loggedOut;

        if (shouldReconnect && !session.reconnecting) {
          session.reconnecting = true;
          setTimeout(() => this.createSession(tenantId, sessionId, label), 3000);
        } else if (!shouldReconnect) {
          console.log(`❌ Session logged out: ${sessionId}`);
        }
      }
    });

    sock.ev.on('messages.upsert', async (event: any) => {
      if (!this.chatsService || !this.leadsService) return;
      for (const msg of event.messages) {
        await this.handleIncomingMessage(tenantId, sessionId, msg);
      }
    });
  }

  private async handleIncomingMessage(tenantId: string, sessionId: string, msg: any) {
    try {
      const remoteJid = msg.key.remoteJid;
      if (!remoteJid || !this.isValidContactJid(remoteJid)) return;

      const { text, type } = this.extractTextMessage(msg);
      if (!text && type !== 'audio' && type !== 'sticker') return;

      const phone = this.extractPhoneNumber(remoteJid);
      if (!phone) return;

      const direction = msg.key.fromMe ? 'out' : 'in';
      const messageContent = text || `[${type}]`;

      // Get or create lead
      const session = this.sessions.get(sessionId);
      const contactName = session?.sock?.contacts?.[remoteJid]?.name || null;
      const lead = await this.leadsService.createFromWhatsapp(tenantId, phone, contactName);

      // Save message
      const saved = await this.chatsService.saveMessage({
        tenantId,
        leadId: lead.id,
        phone,
        channel: 'whatsapp',
        direction,
        text: messageContent,
        messageType: type,
        externalId: msg.key.id,
        sessionId,
      });

      // Broadcast via WebSocket
      this.chatsGateway?.broadcastIncoming(tenantId, lead.id, saved);

      console.log(`${direction === 'in' ? '📩 From' : '📤 To'} ${phone}: ${messageContent.substring(0, 40)}`);
    } catch (e) {
      console.error('Error handling WhatsApp message:', e.message);
    }
  }

  async restoreAllSessions(): Promise<void> {
    if (!fs.existsSync(this.AUTH_DIR)) return;

    const dbSessions = await this.sessionRepo.find();
    for (const s of dbSessions) {
      const credsPath = path.join(this.AUTH_DIR, s.sessionId, 'creds.json');
      if (fs.existsSync(credsPath)) {
        try {
          await this.createSession(s.tenantId, s.sessionId, s.label);
        } catch (e) {
          console.error(`Error restoring session ${s.sessionId}:`, e.message);
        }
      }
    }
  }

  async sendMessage(sessionId: string, to: string, text: string) {
    const session = this.sessions.get(sessionId);
    if (!session?.connected) throw new Error('Session not connected');

    const phone = to.replace(/[^0-9]/g, '');
    const jid = this.getFullJid(phone);
    const result = await session.sock.sendMessage(jid, { text });
    return { messageId: result?.key?.id, timestamp: new Date().toISOString() };
  }

  async deleteSession(sessionId: string, unlink = false): Promise<void> {
    const session = this.sessions.get(sessionId);
    if (session?.sock) {
      try { unlink ? await session.sock.logout() : session.sock.end(); } catch {}
    }
    this.sessions.delete(sessionId);

    if (unlink) {
      const authPath = path.join(this.AUTH_DIR, sessionId);
      if (fs.existsSync(authPath)) fs.rmSync(authPath, { recursive: true, force: true });
      await this.sessionRepo.delete({ sessionId });
    } else {
      await this.sessionRepo.update({ sessionId }, { status: 'disconnected' });
    }
  }

  getSessionStatus(sessionId: string) {
    const s = this.sessions.get(sessionId);
    if (!s) return null;
    return { sessionId, connected: s.connected, phone: s.phone, qr: s.qr, connectedAt: s.connectedAt };
  }

  getAllSessionsStatus(tenantId: string) {
    const result: any[] = [];
    this.sessions.forEach((s, id) => {
      if (s.tenantId === tenantId) {
        result.push({ sessionId: id, connected: s.connected, phone: s.phone, qr: s.qr, connectedAt: s.connectedAt });
      }
    });
    return result;
  }
}
