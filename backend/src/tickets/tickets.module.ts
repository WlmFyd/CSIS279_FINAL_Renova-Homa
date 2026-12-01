import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module.js';
import { Building } from '../buildings/entities/building.entity.js';
import { User } from '../users/entities/user.entity.js';
import { Ticket } from './entities/ticket.entity.js';
import { TicketsResolver } from './tickets.resolver.js';
import { TicketsService } from './tickets.service.js';

@Module({
  imports: [AuthModule, TypeOrmModule.forFeature([Ticket, User, Building])],
  providers: [TicketsResolver, TicketsService],
  exports: [TicketsService],
})
export class TicketsModule {}
