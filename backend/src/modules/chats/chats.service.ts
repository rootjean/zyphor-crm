import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Message, MessageDocument } from './message.schema';

@Injectable()
export class ChatsService {
  constructor(
    @InjectModel(Message.name) private messageModel: Model<MessageDocument>,
  ) {}

  async getMessages(tenantId: string, leadId: string, limit = 100) {
    return this.messageModel
      .find({ tenantId, leadId })
      .sort({ createdAt: 1 })
      .limit(limit)
      .lean();
  }

  async saveMessage(data: {
    tenantId: string;
    leadId: string;
    phone: string;
    channel: string;
    direction: 'in' | 'out';
    text: string;
    messageType?: string;
    externalId?: string;
    agentId?: string;
    agentName?: string;
    sessionId?: string;
    isAiGenerated?: boolean;
  }): Promise<MessageDocument> {
    // Deduplicate by externalId if provided
    if (data.externalId) {
      const existing = await this.messageModel.findOne({ externalId: data.externalId, tenantId: data.tenantId });
      if (existing) return existing;
    }
    const msg = new this.messageModel(data);
    return msg.save();
  }

  // Returns the last message per lead for sidebar preview
  async getConversationPreviews(tenantId: string, leadIds: string[]) {
    const results = await this.messageModel.aggregate([
      { $match: { tenantId, leadId: { $in: leadIds } } },
      { $sort: { createdAt: -1 } },
      { $group: { _id: '$leadId', last: { $first: '$$ROOT' } } },
    ]);
    const map: Record<string, any> = {};
    results.forEach((r) => { map[r._id] = r.last; });
    return map;
  }

  async getContextForAI(tenantId: string, leadId: string, limit = 50) {
    const msgs = await this.messageModel
      .find({ tenantId, leadId })
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();
    return msgs.reverse().map((m) => ({
      role: m.direction === 'out' ? 'assistant' : 'user',
      content: m.text,
    }));
  }
}
