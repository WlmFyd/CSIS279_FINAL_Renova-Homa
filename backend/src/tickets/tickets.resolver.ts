import { UseGuards } from '@nestjs/common';
import { Args, Int, Mutation, Query, Resolver } from '@nestjs/graphql';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { GqlAuthGuard } from '../auth/gql-auth.guard.js';
import { User } from '../users/entities/user.entity.js';
import { CreateTicketDto } from './dtos/create-ticket.dto.js';
import { UpdateTicketDto } from './dtos/update-ticket.dto.js';
import { Ticket } from './entities/ticket.entity.js';
import { TicketsService } from './tickets.service.js';

@Resolver(() => Ticket)
@UseGuards(GqlAuthGuard)
export class TicketsResolver {
  constructor(private readonly tickets: TicketsService) {}

  @Query(() => [Ticket], { name: 'tickets' })
  findAll(@CurrentUser() user: User) {
    return this.tickets.findAll(user);
  }

  @Query(() => Ticket, { name: 'ticket' })
  findOne(
    @Args('id', { type: () => Int }) id: number,
    @CurrentUser() user: User,
  ) {
    return this.tickets.findById(id, user);
  }

  @Mutation(() => Ticket, { name: 'createTicket' })
  create(@Args('input') input: CreateTicketDto, @CurrentUser() user: User) {
    return this.tickets.create(input, user);
  }

  @Mutation(() => Ticket, { name: 'updateTicket' })
  update(
    @Args('id', { type: () => Int }) id: number,
    @Args('input') input: UpdateTicketDto,
    @CurrentUser() user: User,
  ) {
    return this.tickets.update(id, input, user);
  }

  @Mutation(() => Boolean, { name: 'deleteTicket' })
  delete(
    @Args('id', { type: () => Int }) id: number,
    @CurrentUser() user: User,
  ) {
    return this.tickets.delete(id, user);
  }
}
