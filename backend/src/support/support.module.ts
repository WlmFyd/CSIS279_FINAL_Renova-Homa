import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module.js';
import { User } from '../users/entities/user.entity.js';
import { SupportResolver } from './support.resolver.js';
import { SupportService } from './support.service.js';

@Module({
  imports: [AuthModule, TypeOrmModule.forFeature([User])],
  providers: [SupportResolver, SupportService],
})
export class SupportModule {}
