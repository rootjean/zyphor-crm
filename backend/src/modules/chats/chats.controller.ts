import { Controller, Get, Param, Query, UseGuards, Request } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ChatsService } from './chats.service';

@Controller('chats')
@UseGuards(AuthGuard('jwt'))
export class ChatsController {
  constructor(private chatsService: ChatsService) {}

  private getTenantId(req: any): string {
    return req.user.tenantId || req.user.id;
  }

  @Get(':leadId/messages')
  getMessages(@Request() req, @Param('leadId') leadId: string, @Query('limit') limit?: number) {
    return this.chatsService.getMessages(this.getTenantId(req), leadId, limit);
  }

  @Get(':leadId/ai-context')
  getAiContext(@Request() req, @Param('leadId') leadId: string) {
    return this.chatsService.getContextForAI(this.getTenantId(req), leadId);
  }
}
