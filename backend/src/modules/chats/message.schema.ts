import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type MessageDocument = Message & Document;

@Schema({ timestamps: true, collection: 'messages' })
export class Message {
  @Prop({ required: true, index: true })
  tenantId: string;

  @Prop({ required: true, index: true })
  leadId: string;

  @Prop({ required: true })
  phone: string;

  @Prop({ required: true, enum: ['whatsapp', 'facebook', 'instagram', 'tiktok', 'form', 'organic', 'call'] })
  channel: string;

  @Prop({ required: true, enum: ['in', 'out'] })
  direction: string;

  @Prop({ required: true })
  text: string;

  @Prop({ default: 'text', enum: ['text', 'image', 'video', 'audio', 'document', 'sticker', 'call_log'] })
  messageType: string;

  @Prop({ nullable: true })
  externalId: string; // WhatsApp message ID, etc.

  @Prop({ nullable: true })
  agentId: string; // who sent it (if out)

  @Prop({ nullable: true })
  agentName: string;

  @Prop({ nullable: true })
  sessionId: string; // WhatsApp session

  @Prop({ default: false })
  isAiGenerated: boolean;

  createdAt?: Date;
  updatedAt?: Date;
}

export const MessageSchema = SchemaFactory.createForClass(Message);
MessageSchema.index({ tenantId: 1, leadId: 1, createdAt: -1 });
