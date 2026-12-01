import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module.js';
import { Ticket } from '../tickets/entities/ticket.entity.js';
import { User } from '../users/entities/user.entity.js';
import { BuildingJoinRequest } from './entities/building-join-request.entity.js';
import { Building } from './entities/building.entity.js';
import { BuildingsResolver } from './buildings.resolver.js';
import { BuildingsService } from './buildings.service.js';

@Module({
  imports: [
    AuthModule,
    TypeOrmModule.forFeature([Building, BuildingJoinRequest, User, Ticket]),
  ],
  providers: [BuildingsService, BuildingsResolver],
  exports: [BuildingsService],
})
export class BuildingsModule {}
