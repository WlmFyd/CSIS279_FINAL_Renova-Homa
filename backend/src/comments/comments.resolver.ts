import { UseGuards } from '@nestjs/common';
import { Args, Int, Mutation, Query, Resolver } from '@nestjs/graphql';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { GqlAuthGuard } from '../auth/gql-auth.guard.js';
import { User } from '../users/entities/user.entity.js';
import { CreateCommentDto } from './dtos/create-comment.dto.js';
import { UpdateCommentDto } from './dtos/update-comment.dto.js';
import { Comment } from './entities/comment.entity.js';
import { CommentsService } from './comments.service.js';

@Resolver(() => Comment)
@UseGuards(GqlAuthGuard)
export class CommentsResolver {
  constructor(private readonly comments: CommentsService) {}

  @Query(() => [Comment], { name: 'commentsForTicket' })
  findForTicket(
    @Args('ticketId', { type: () => Int }) ticketId: number,
    @CurrentUser() user: User,
  ) {
    return this.comments.findForTicket(ticketId, user);
  }

  @Mutation(() => Comment, { name: 'createComment' })
  create(
    @Args('ticketId', { type: () => Int }) ticketId: number,
    @Args('input') input: CreateCommentDto,
    @CurrentUser() user: User,
  ) {
    return this.comments.create(input, ticketId, user);
  }

  @Mutation(() => Comment, { name: 'updateComment' })
  update(
    @Args('id', { type: () => Int }) id: number,
    @Args('input') input: UpdateCommentDto,
    @CurrentUser() user: User,
  ) {
    return this.comments.update(id, input, user);
  }

  @Mutation(() => Boolean, { name: 'deleteComment' })
  delete(
    @Args('id', { type: () => Int }) id: number,
    @CurrentUser() user: User,
  ) {
    return this.comments.delete(id, user);
  }
}
