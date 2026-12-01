import { ForbiddenException, UseGuards } from '@nestjs/common';
import { Args, Mutation, Resolver } from '@nestjs/graphql';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { GqlAuthGuard } from '../auth/gql-auth.guard.js';
import { Roles } from '../auth/roles.decorator.js';
import { RolesGuard } from '../auth/roles.guard.js';
import { AuthService } from '../auth/auth.service.js';
import { User } from '../users/entities/user.entity.js';
import { UserType } from '../users/enums/user-type.enum.js';
import { SupportInput } from './support.input.js';
import { SupportService } from './support.service.js';

@Resolver()
@UseGuards(GqlAuthGuard)
export class SupportResolver {
  constructor(
    private readonly support: SupportService,
    private readonly auth: AuthService,
  ) {}

  @Mutation(() => Boolean)
  @UseGuards(GqlAuthGuard, RolesGuard)
  @Roles(UserType.USER, UserType.MANAGER)
  async sendSupportMessage(
    @CurrentUser() user: User,
    @Args('input') input: SupportInput,
  ) {
    if (!(await this.auth.isGoogleLinked(user.id))) {
      throw new ForbiddenException(
        'Link a Google account before contacting support.',
      );
    }
    return this.support.sendMessage(user, input);
  }
}
