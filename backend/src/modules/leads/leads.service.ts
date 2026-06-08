import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Like, FindOptionsWhere } from 'typeorm';
import { Lead, LeadStatus, LeadChannel } from './lead.entity';
import { CreateLeadDto, UpdateLeadDto, LeadFilterDto } from './lead.dto';

@Injectable()
export class LeadsService {
  constructor(
    @InjectRepository(Lead) private leadRepo: Repository<Lead>,
  ) {}

  async create(tenantId: string, dto: CreateLeadDto): Promise<Lead> {
    const lead = this.leadRepo.create({ ...dto, tenantId });
    return this.leadRepo.save(lead);
  }

  async findAll(tenantId: string, filter: LeadFilterDto) {
    const { status, channel, assignedTo, search, page = 1, limit = 50 } = filter;
    const where: FindOptionsWhere<Lead> = { tenantId };

    if (status) where.status = status;
    if (channel) where.channel = channel;
    if (assignedTo) where.assignedTo = assignedTo;

    const qb = this.leadRepo.createQueryBuilder('lead')
      .where('lead.tenantId = :tenantId', { tenantId });

    if (status) qb.andWhere('lead.status = :status', { status });
    if (channel) qb.andWhere('lead.channel = :channel', { channel });
    if (assignedTo) qb.andWhere('lead.assignedTo = :assignedTo', { assignedTo });
    if (search) {
      qb.andWhere('(lead.name ILIKE :search OR lead.phone ILIKE :search OR lead.email ILIKE :search)', {
        search: `%${search}%`,
      });
    }

    const [data, total] = await qb
      .orderBy('lead.createdAt', 'DESC')
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    return { data, total, page, limit, pages: Math.ceil(total / limit) };
  }

  async findOne(tenantId: string, id: string): Promise<Lead> {
    const lead = await this.leadRepo.findOne({ where: { id, tenantId } });
    if (!lead) throw new NotFoundException('Lead not found');
    return lead;
  }

  async update(tenantId: string, id: string, dto: UpdateLeadDto): Promise<Lead> {
    const lead = await this.findOne(tenantId, id);
    Object.assign(lead, dto);
    return this.leadRepo.save(lead);
  }

  async remove(tenantId: string, id: string): Promise<void> {
    const lead = await this.findOne(tenantId, id);
    await this.leadRepo.remove(lead);
  }

  async getStats(tenantId: string) {
    const total = await this.leadRepo.count({ where: { tenantId } });
    const byStatus = await this.leadRepo
      .createQueryBuilder('lead')
      .select('lead.status', 'status')
      .addSelect('COUNT(*)', 'count')
      .where('lead.tenantId = :tenantId', { tenantId })
      .groupBy('lead.status')
      .getRawMany();

    const byChannel = await this.leadRepo
      .createQueryBuilder('lead')
      .select('lead.channel', 'channel')
      .addSelect('COUNT(*)', 'count')
      .where('lead.tenantId = :tenantId', { tenantId })
      .groupBy('lead.channel')
      .getRawMany();

    return { total, byStatus, byChannel };
  }

  // Called from WhatsApp module when a new contact messages
  async createFromWhatsapp(tenantId: string, phone: string, name?: string): Promise<Lead> {
    // Check if lead already exists by phone
    const existing = await this.leadRepo.findOne({ where: { phone, tenantId } });
    if (existing) return existing;

    return this.create(tenantId, {
      name: name || `+${phone}`,
      phone,
      channel: LeadChannel.WHATSAPP,
      source: 'whatsapp_inbound',
    });
  }
}
