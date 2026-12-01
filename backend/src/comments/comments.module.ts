import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module.js';
import { Ticket } from '../tickets/entities/ticket.entity.js';
import { User } from '../users/entities/user.entity.js';
import { Comment } from './entities/comment.entity.js';
import { CommentsResolver } from './comments.resolver.js';
import { CommentsService } from './comments.service.js';

@Module({
  imports: [AuthModule, TypeOrmModule.forFeature([Comment, User, Ticket])],
  providers: [CommentsResolver, CommentsService],
  exports: [CommentsService],
})
export class CommentsModule {}
