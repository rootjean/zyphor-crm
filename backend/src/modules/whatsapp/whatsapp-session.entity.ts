import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn } from 'typeorm';

@Entity('whatsapp_sessions')
export class WhatsappSession {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  sessionId: string;

  @Column()
  tenantId: string;

  @Column({ nullable: true })
  phone: string;

  @Column({ nullable: true })
  label: string; // e.g. "Ventas Principal"

  @Column({ default: 'disconnected' })
  status: string; // 'connected' | 'disconnected' | 'qr_pending'

  @Column({ nullable: true })
  connectedAt: Date;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
