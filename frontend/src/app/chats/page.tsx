'use client';
import { useEffect, useState, useRef, useCallback } from 'react';
import { useSearchParams } from 'next/navigation';
import AppLayout from '@/components/layout/AppLayout';
import { leadsApi, chatsApi, whatsappApi } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { useSocket } from '@/lib/socket';
import { CHANNEL_META, STATUS_META, initials, timeAgo, cn } from '@/lib/utils';
import ChannelIcon from '@/components/ui/ChannelIcon';
import { Search, Send, Phone, Mail, User2, Tag, Calendar, Wifi, WifiOff, QrCode, Plus, RefreshCw } from 'lucide-react';
import WaSessionsPanel from '@/components/chats/WaSessionsPanel';

export default function ChatsPage() {
  const searchParams = useSearchParams();
  const { user } = useAuth();
  const tenantId = user?.tenantId || user?.id || '';
  const { joinLead, sendMessage: wsSend, on } = useSocket(tenantId);

  const [leads, setLeads] = useState<any[]>([]);
  const [previews, setPreviews] = useState<Record<string, any>>({});
  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(searchParams.get('leadId'));
  const [messages, setMessages] = useState<any[]>([]);
  const [draft, setDraft] = useState('');
  const [query, setQuery] = useState('');
  const [sessions, setSessions] = useState<any[]>([]);
  const [activeSession, setActiveSession] = useState<string>('');
  const [showSessions, setShowSessions] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  const selectedLead = leads.find((l) => l.id === selectedLeadId);

  // Load leads
  useEffect(() => {
    leadsApi.getAll({ limit: 100 }).then((r) => setLeads(r.data));
  }, []);

  // Load WA sessions
  useEffect(() => {
    whatsappApi.getSessions().then(setSessions).catch(() => {});
  }, []);

  // Load messages when lead changes
  useEffect(() => {
    if (!selectedLeadId) return;
    chatsApi.getMessages(selectedLeadId).then(setMessages).catch(() => {});
    joinLead(selectedLeadId);
  }, [selectedLeadId, joinLead]);

  // Real-time messages
  useEffect(() => {
    const off = on('new_message', (msg: any) => {
      if (msg.leadId === selectedLeadId) {
        setMessages((prev) => {
          if (prev.some((m) => m._id === msg._id)) return prev;
          return [...prev, msg];
        });
      }
      setPreviews((prev) => ({ ...prev, [msg.leadId]: msg }));
    });
    return off;
  }, [on, selectedLeadId]);

  // Scroll to bottom
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  async function handleSend() {
    if (!draft.trim() || !selectedLead) return;
    const channel = selectedLead.channel;
    const connectedSession = sessions.find((s) => s.connected);

    await wsSend({
      tenantId,
      leadId: selectedLead.id,
      phone: selectedLead.phone,
      channel,
      text: draft.trim(),
      sessionId: channel === 'whatsapp' ? (activeSession || connectedSession?.sessionId) : undefined,
      agentId: user?.id,
      agentName: user?.name,
    });
    setDraft('');
  }

  const filteredLeads = leads.filter((l) =>
    !query || l.name.toLowerCase().includes(query.toLowerCase()) || l.phone?.includes(query),
  );

  return (
    <AppLayout>
      <div className="h-full flex overflow-hidden">
        {/* LEFT: conversation list */}
        <aside className="w-[280px] shrink-0 border-r bg-white flex flex-col">
          <div className="p-3 border-b space-y-2">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold">Chats</h2>
              <button
                onClick={() => setShowSessions(!showSessions)}
                className="h-7 w-7 rounded-lg hover:bg-muted grid place-items-center transition relative"
                title="Sesiones WhatsApp"
              >
                <svg viewBox="0 0 24 24" className="h-4 w-4 fill-[#25D366]">
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
                </svg>
                {sessions.filter((s) => s.connected).length > 0 && (
                  <span className="absolute -top-1 -right-1 h-3.5 w-3.5 bg-green-500 rounded-full text-[8px] text-white grid place-items-center font-bold">
                    {sessions.filter((s) => s.connected).length}
                  </span>
                )}
              </button>
            </div>
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar lead..."
                className="w-full h-8 pl-8 pr-3 rounded-lg border bg-background text-xs focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto">
            {filteredLeads.map((lead) => {
              const last = previews[lead.id];
              const active = lead.id === selectedLeadId;
              const ch = CHANNEL_META[lead.channel] || {};
              return (
                <button
                  key={lead.id}
                  onClick={() => setSelectedLeadId(lead.id)}
                  className={cn(
                    'w-full flex items-center gap-2.5 px-3 py-2.5 border-b hover:bg-muted/50 transition-colors text-left',
                    active && 'bg-primary/5 border-l-2 border-l-primary',
                  )}
                >
                  <div className="relative shrink-0">
                    <div className="h-9 w-9 rounded-full bg-gradient-to-br from-primary/20 to-blue-500/20 grid place-items-center text-[11px] font-semibold">
                      {initials(lead.name)}
                    </div>
                    <span className={cn('absolute -bottom-0.5 -right-0.5 h-3.5 w-3.5 rounded-full grid place-items-center', ch.dot)}>
                      <ChannelIcon channel={lead.channel} className="h-2 w-2 text-white" colored={false} />
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-medium truncate">{lead.name}</span>
                      <span className="text-[10px] text-muted-foreground shrink-0">
                        {timeAgo(last?.createdAt || lead.createdAt)}
                      </span>
                    </div>
                    <div className="text-[11px] text-muted-foreground truncate">
                      {last ? (last.direction === 'out' ? 'Tú: ' : '') + last.text : lead.notes || lead.phone || '—'}
                    </div>
                  </div>
                </button>
              );
            })}
            {filteredLeads.length === 0 && (
              <div className="py-10 text-center text-xs text-muted-foreground">Sin conversaciones</div>
            )}
          </div>
        </aside>

        {/* MIDDLE: chat window */}
        <section className="flex-1 min-w-0 flex flex-col bg-slate-50">
          {!selectedLead ? (
            <div className="flex-1 grid place-items-center text-sm text-muted-foreground">
              <div className="text-center space-y-2">
                <div className="h-16 w-16 rounded-2xl bg-muted grid place-items-center mx-auto">
                  <Send className="h-7 w-7 text-muted-foreground" />
                </div>
                <p>Selecciona un lead para chatear</p>
              </div>
            </div>
          ) : (
            <>
              {/* Header */}
              <header className="h-14 border-b bg-white px-4 flex items-center gap-3 shrink-0">
                <div className="h-9 w-9 rounded-full bg-gradient-to-br from-primary/20 to-blue-500/20 grid place-items-center text-[11px] font-semibold shrink-0">
                  {initials(selectedLead.name)}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-semibold truncate">{selectedLead.name}</div>
                  <div className="text-[11px] text-muted-foreground flex items-center gap-1.5">
                    <ChannelIcon channel={selectedLead.channel} className="h-3 w-3" />
                    {CHANNEL_META[selectedLead.channel]?.label}
                    {selectedLead.phone && ` · ${selectedLead.phone}`}
                  </div>
                </div>
                <span className={cn('status-badge border text-xs', STATUS_META[selectedLead.status]?.bg, STATUS_META[selectedLead.status]?.color)}>
                  {STATUS_META[selectedLead.status]?.label}
                </span>
              </header>

              {/* Messages */}
              <div className="flex-1 overflow-y-auto px-4 py-4 space-y-2">
                {messages.length === 0 && (
                  <div className="text-center text-xs text-muted-foreground py-10">
                    Aún no hay mensajes. Envía el primero.
                  </div>
                )}
                {messages.map((m, i) => {
                  const out = m.direction === 'out';
                  return (
                    <div key={m._id || i} className={cn('flex', out ? 'justify-end' : 'justify-start')}>
                      <div className={cn(
                        'max-w-[72%] rounded-2xl px-3 py-2 text-sm shadow-sm',
                        out ? 'bg-primary text-primary-foreground rounded-br-sm' : 'bg-white border rounded-bl-sm',
                      )}>
                        <div className="whitespace-pre-wrap break-words">{m.text}</div>
                        <div className={cn('mt-1 flex items-center gap-1.5 text-[10px]', out ? 'text-primary-foreground/70' : 'text-muted-foreground')}>
                          <ChannelIcon channel={m.channel} className="h-2.5 w-2.5" />
                          <span>{new Date(m.createdAt).toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' })}</span>
                          {m.agentName && out && <span>· {m.agentName}</span>}
                        </div>
                      </div>
                    </div>
                  );
                })}
                <div ref={endRef} />
              </div>

              {/* Input */}
              <footer className="border-t bg-white p-3 space-y-2 shrink-0">
                {selectedLead.channel === 'whatsapp' && sessions.length > 0 && (
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] text-muted-foreground">Sesión WA:</span>
                    <select
                      value={activeSession}
                      onChange={(e) => setActiveSession(e.target.value)}
                      className="h-7 px-2 rounded-lg border bg-background text-xs focus:outline-none"
                    >
                      <option value="">Auto</option>
                      {sessions.map((s) => (
                        <option key={s.sessionId} value={s.sessionId} disabled={!s.connected}>
                          {s.phone || s.sessionId} {s.connected ? '✓' : '✗'}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
                <div className="flex items-end gap-2">
                  <textarea
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); }
                    }}
                    placeholder="Escribe un mensaje... (Enter para enviar)"
                    rows={1}
                    className="flex-1 resize-none rounded-xl border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring min-h-[40px] max-h-32"
                  />
                  <button
                    onClick={handleSend}
                    disabled={!draft.trim()}
                    className="h-10 w-10 rounded-xl bg-primary text-primary-foreground grid place-items-center hover:opacity-90 transition disabled:opacity-40 shrink-0"
                  >
                    <Send className="h-4 w-4" />
                  </button>
                </div>
              </footer>
            </>
          )}
        </section>

        {/* RIGHT: lead info */}
        {selectedLead && (
          <aside className="w-[280px] shrink-0 border-l bg-white overflow-y-auto">
            <div className="p-4 border-b text-center">
              <div className="mx-auto h-14 w-14 rounded-full bg-gradient-to-br from-primary/20 to-blue-500/20 grid place-items-center text-base font-semibold">
                {initials(selectedLead.name)}
              </div>
              <div className="mt-2 text-sm font-semibold">{selectedLead.name}</div>
              <div className="text-[10px] text-muted-foreground font-mono">{selectedLead.id.slice(-12)}</div>
              <span className={cn('status-badge border mt-2', STATUS_META[selectedLead.status]?.bg, STATUS_META[selectedLead.status]?.color)}>
                {STATUS_META[selectedLead.status]?.label}
              </span>
            </div>

            <div className="p-4 space-y-3 text-xs">
              {selectedLead.phone && <InfoRow icon={<Phone className="h-3.5 w-3.5" />} label="Teléfono" value={selectedLead.phone} />}
              {selectedLead.email && <InfoRow icon={<Mail className="h-3.5 w-3.5" />} label="Email" value={selectedLead.email} />}
              {selectedLead.assignedToName && <InfoRow icon={<User2 className="h-3.5 w-3.5" />} label="Asesor" value={selectedLead.assignedToName} />}
              {selectedLead.campaign && <InfoRow icon={<Tag className="h-3.5 w-3.5" />} label="Campaña" value={selectedLead.campaign} />}
              <InfoRow icon={<Calendar className="h-3.5 w-3.5" />} label="Recibido" value={new Date(selectedLead.createdAt).toLocaleDateString('es-PE')} />
            </div>

            {selectedLead.notes && (
              <div className="px-4 pb-4">
                <div className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground mb-1.5">Notas</div>
                <div className="bg-muted/60 rounded-lg p-2.5 text-xs">{selectedLead.notes}</div>
              </div>
            )}
          </aside>
        )}

        {/* WhatsApp sessions panel */}
        {showSessions && (
          <WaSessionsPanel
            sessions={sessions}
            onClose={() => setShowSessions(false)}
            onRefresh={() => whatsappApi.getSessions().then(setSessions)}
          />
        )}
      </div>
    </AppLayout>
  );
}

function InfoRow({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-start gap-2">
      <span className="text-muted-foreground mt-0.5">{icon}</span>
      <div className="min-w-0 flex-1">
        <div className="text-[10px] uppercase tracking-wide text-muted-foreground">{label}</div>
        <div className="truncate text-xs">{value}</div>
      </div>
    </div>
  );
}
