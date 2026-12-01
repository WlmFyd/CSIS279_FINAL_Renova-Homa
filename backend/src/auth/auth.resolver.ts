import { Context, Mutation, Query, Resolver, Args } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { User } from '../users/entities/user.entity.js';
import { CurrentUser } from './current-user.decorator.js';
import type { GqlContext } from './gql-context.js';
import { GqlAuthGuard } from './gql-auth.guard.js';
import { AuthService } from './auth.service.js';
import { RegisterInput } from './register.input.js';

const COOKIE = 'renova_session';
const COOKIE_AGE = 8 * 60 * 60 * 1000;

@Resolver()
export class AuthResolver {
  constructor(private readonly auth: AuthService) {}

  @Query(() => User, { name: 'me' })
  @UseGuards(GqlAuthGuard)
  me(@CurrentUser() user: User) {
    return user;
  }

  @Mutation(() => User)
  async register(
    @Args('input') input: RegisterInput,
    @Context() ctx: GqlContext,
  ) {
    const result = await this.auth.register(input);
    this.setCookie(ctx, result.token);
    return result.user;
  }

  @Mutation(() => User)
  async login(
    @Args('email') email: string,
    @Args('password') password: string,
    @Context() ctx: GqlContext,
  ) {
    const result = await this.auth.login(email, password);
    this.setCookie(ctx, result.token);
    return result.user;
  }

  @Mutation(() => User)
  async googleLogin(
    @Args('credential') credential: string,
    @Context() ctx: GqlContext,
  ) {
    const result = await this.auth.loginWithGoogle(credential);
    this.setCookie(ctx, result.token);
    return result.user;
  }

  @Mutation(() => User)
  @UseGuards(GqlAuthGuard)
  linkGoogleAccount(
    @Args('credential') credential: string,
    @CurrentUser() user: User,
  ) {
    return this.auth.linkGoogleAccount(credential, user);
  }

  @Query(() => Boolean)
  @UseGuards(GqlAuthGuard)
  googleAccountLinked(@CurrentUser() user: User) {
    return this.auth.isGoogleLinked(user.id);
  }
  @Mutation(() => Boolean)
  logout(@Context() ctx: GqlContext): boolean {
    ctx.res.clearCookie(COOKIE, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
    });
    return true;
  }

  private setCookie(ctx: GqlContext, token: string) {
    ctx.res.cookie(COOKIE, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: COOKIE_AGE,
    });
  }
}
