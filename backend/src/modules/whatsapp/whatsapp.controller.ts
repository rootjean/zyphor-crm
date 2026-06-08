import { Controller, Get, Post, Delete, Body, Param, Query, UseGuards, Request } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { WhatsappService } from './whatsapp.service';
import { v4 as uuidv4 } from 'uuid';

@Controller('whatsapp')
@UseGuards(AuthGuard('jwt'))
export class WhatsappController {
  constructor(private whatsappService: WhatsappService) {}

  private getTenantId(req: any): string {
    return req.user.tenantId || req.user.id;
  }

  @Get('sessions')
  getSessions(@Request() req) {
    return this.whatsappService.getAllSessionsStatus(this.getTenantId(req));
  }

  @Get('sessions/:sessionId')
  getSession(@Param('sessionId') sessionId: string) {
    return this.whatsappService.getSessionStatus(sessionId);
  }

  @Post('sessions')
  async createSession(@Request() req, @Body() body: { label?: string }) {
    const tenantId = this.getTenantId(req);
    const sessionId = `${tenantId}_${uuidv4().substring(0, 8)}`;
    await this.whatsappService.createSession(tenantId, sessionId, body.label);
    return { sessionId, message: 'Session created, scan the QR code via WebSocket' };
  }

  @Delete('sessions/:sessionId')
  deleteSession(@Param('sessionId') sessionId: string, @Query('unlink') unlink: string) {
    return this.whatsappService.deleteSession(sessionId, unlink === 'true');
  }

  @Post('sessions/:sessionId/send')
  async sendMessage(
    @Request() req,
    @Param('sessionId') sessionId: string,
    @Body() body: { to: string; text: string; leadId: string },
  ) {
    const tenantId = this.getTenantId(req);
    const result = await this.whatsappService.sendMessage(sessionId, body.to, body.text);
    return result;
  }
}
