import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { ChatsService } from './chats.service';
import { WhatsappService } from '../whatsapp/whatsapp.service';

@WebSocketGateway({ cors: { origin: '*' }, namespace: '/ws' })
export class ChatsGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  constructor(
    private chatsService: ChatsService,
    private whatsappService: WhatsappService,
  ) {}

  handleConnection(client: Socket) {
    console.log(`WS client connected: ${client.id}`);
  }

  handleDisconnect(client: Socket) {
    console.log(`WS client disconnected: ${client.id}`);
  }

  @SubscribeMessage('join_tenant')
  handleJoinTenant(@ConnectedSocket() client: Socket, @MessageBody() data: { tenantId: string }) {
    client.join(`tenant_${data.tenantId}`);
    return { event: 'joined', data: { room: `tenant_${data.tenantId}` } };
  }

  @SubscribeMessage('join_lead')
  handleJoinLead(@ConnectedSocket() client: Socket, @MessageBody() data: { leadId: string }) {
    client.join(`lead_${data.leadId}`);
  }

  @SubscribeMessage('send_message')
  async handleSendMessage(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: {
      tenantId: string;
      leadId: string;
      phone: string;
      channel: string;
      text: string;
      sessionId?: string;
      agentId?: string;
      agentName?: string;
    },
  ) {
    const msg = await this.chatsService.saveMessage({
      ...data,
      direction: 'out',
      messageType: 'text',
    });

    // If WhatsApp channel, actually send the message
    if (data.channel === 'whatsapp' && data.sessionId) {
      try {
        await this.whatsappService.sendMessage(data.sessionId, data.phone, data.text);
      } catch (e) {
        console.error('Error sending WhatsApp message:', e.message);
      }
    }

    // Broadcast to all clients in the lead room and tenant room
    this.server.to(`lead_${data.leadId}`).emit('new_message', msg);
    this.server.to(`tenant_${data.tenantId}`).emit('conversation_updated', {
      leadId: data.leadId,
      lastMessage: msg,
    });

    return msg;
  }

  // Called by WhatsApp module when an inbound message arrives
  broadcastIncoming(tenantId: string, leadId: string, message: any) {
    this.server.to(`lead_${leadId}`).emit('new_message', message);
    this.server.to(`tenant_${tenantId}`).emit('conversation_updated', {
      leadId,
      lastMessage: message,
    });
  }

  // Called by WhatsApp module for QR/status updates
  broadcastWhatsappStatus(tenantId: string, sessionId: string, status: any) {
    this.server.to(`tenant_${tenantId}`).emit('whatsapp_status', { sessionId, ...status });
  }
}
