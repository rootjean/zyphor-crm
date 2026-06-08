import { Controller, Get, UseGuards, Request } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { AuthService } from '../auth/auth.service';
import { LeadsService } from '../leads/leads.service';

@Controller('admin')
@UseGuards(AuthGuard('jwt'))
export class AdminController {
  constructor(
    private authService: AuthService,
    private leadsService: LeadsService,
  ) {}

  private getTenantId(req: any): string {
    return req.user.tenantId || req.user.id;
  }

  @Get('dashboard')
  async dashboard(@Request() req) {
    const tenantId = this.getTenantId(req);
    const [users, stats] = await Promise.all([
      this.authService.findAll(),
      this.leadsService.getStats(tenantId),
    ]);
    return { users, stats };
  }

  @Get('users')
  getUsers() {
    return this.authService.findAll();
  }
}
