import { Controller, Get, Post, Patch, Delete, Body, Param, Query, UseGuards, Request } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { LeadsService } from './leads.service';
import { CreateLeadDto, UpdateLeadDto, LeadFilterDto } from './lead.dto';

@Controller('leads')
@UseGuards(AuthGuard('jwt'))
export class LeadsController {
  constructor(private leadsService: LeadsService) {}

  private getTenantId(req: any): string {
    return req.user.tenantId || req.user.id;
  }

  @Get('stats')
  stats(@Request() req) {
    return this.leadsService.getStats(this.getTenantId(req));
  }

  @Get()
  findAll(@Request() req, @Query() filter: LeadFilterDto) {
    return this.leadsService.findAll(this.getTenantId(req), filter);
  }

  @Get(':id')
  findOne(@Request() req, @Param('id') id: string) {
    return this.leadsService.findOne(this.getTenantId(req), id);
  }

  @Post()
  create(@Request() req, @Body() dto: CreateLeadDto) {
    return this.leadsService.create(this.getTenantId(req), dto);
  }

  @Patch(':id')
  update(@Request() req, @Param('id') id: string, @Body() dto: UpdateLeadDto) {
    return this.leadsService.update(this.getTenantId(req), id, dto);
  }

  @Delete(':id')
  remove(@Request() req, @Param('id') id: string) {
    return this.leadsService.remove(this.getTenantId(req), id);
  }
}
