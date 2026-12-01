import { UseGuards } from '@nestjs/common';
import {
  Args,
  Int,
  Mutation,
  Parent,
  Query,
  ResolveField,
  Resolver,
} from '@nestjs/graphql';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { GqlAuthGuard } from '../auth/gql-auth.guard.js';
import { Roles } from '../auth/roles.decorator.js';
import { RolesGuard } from '../auth/roles.guard.js';
import { User } from './entities/user.entity.js';
import { UserType } from './enums/user-type.enum.js';
import { UsersService } from './users.service.js';

@Resolver(() => User)
@UseGuards(GqlAuthGuard)
export class UsersResolver {
  constructor(private readonly users: UsersService) {}

  @Query(() => [User], { name: 'users' })
  @UseGuards(GqlAuthGuard, RolesGuard)
  @Roles(UserType.ADMIN)
  usersForAdmin() {
    return this.users.findAll();
  }

  @ResolveField(() => String, { nullable: true })
  email(@Parent() user: User, @CurrentUser() actor: User): string | null {
    return actor.type === UserType.ADMIN || actor.id === user.id
      ? user.email
      : null;
  }

  @Query(() => User, { name: 'user' })
  user(
    @Args('id', { type: () => Int }) id: number,
    @CurrentUser() actor: User,
  ) {
    return this.users.findById(id, actor);
  }

  @Mutation(() => Boolean)
  @UseGuards(GqlAuthGuard, RolesGuard)
  @Roles(UserType.ADMIN)
  deleteUser(@Args('id', { type: () => Int }) id: number) {
    return this.users.delete(id);
  }
}
