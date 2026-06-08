import { Module } from '@nestjs/common';
import { AdminController } from './admin.controller';
import { AuthModule } from '../auth/auth.module';
import { LeadsModule } from '../leads/leads.module';

@Module({
  imports: [AuthModule, LeadsModule],
  controllers: [AdminController],
})
export class AdminModule {}
