import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn } from 'typeorm';

export enum LeadStatus {
  NEW = 'new',
  CONTACTED = 'contacted',
  QUALIFIED = 'qualified',
  PROPOSAL = 'proposal',
  WON = 'won',
  LOST = 'lost',
}

export enum LeadChannel {
  WHATSAPP = 'whatsapp',
  FACEBOOK = 'facebook',
  INSTAGRAM = 'instagram',
  TIKTOK = 'tiktok',
  FORM = 'form',
  ORGANIC = 'organic',
  CALL = 'call',
}

@Entity('leads')
export class Lead {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  tenantId: string;

  @Column()
  name: string;

  @Column({ nullable: true })
  phone: string;

  @Column({ nullable: true })
  email: string;

  @Column({ type: 'enum', enum: LeadStatus, default: LeadStatus.NEW })
  status: LeadStatus;

  @Column({ type: 'enum', enum: LeadChannel, default: LeadChannel.ORGANIC })
  channel: LeadChannel;

  @Column({ nullable: true })
  campaign: string;

  @Column({ nullable: true })
  assignedTo: string; // User ID

  @Column({ nullable: true })
  assignedToName: string;

  @Column({ type: 'text', nullable: true })
  notes: string;

  @Column({ nullable: true })
  source: string; // e.g. "street_banner", "radio", "facebook_ad_001"

  @Column({ type: 'jsonb', nullable: true })
  metadata: Record<string, any>; // extra data (country, city, etc.)

  @Column({ default: false })
  isConverted: boolean;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
