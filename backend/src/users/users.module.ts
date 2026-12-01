import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module.js';
import { Comment } from '../comments/entities/comment.entity.js';
import { User } from './entities/user.entity.js';
import { UsersResolver } from './users.resolver.js';
import { UsersService } from './users.service.js';

@Module({
  imports: [AuthModule, TypeOrmModule.forFeature([User, Comment])],
  providers: [UsersService, UsersResolver],
  exports: [UsersService],
})
export class UsersModule {}
