import { CanActivate, Injectable, UnauthorizedException } from '@nestjs/common';
import type { ExecutionContext } from '@nestjs/common';
import { GqlExecutionContext } from '@nestjs/graphql';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import type { AuthenticatedRequest } from './gql-context.js';
import { User } from '../users/entities/user.entity.js';

const COOKIE_NAME = 'renova_session';

@Injectable()
export class GqlAuthGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
    @InjectRepository(User)
    private readonly usersRepository: Repository<User>,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = GqlExecutionContext.create(context).getContext<{
      req: AuthenticatedRequest;
    }>().req;
    const token = request.headers.cookie
      ?.split(';')
      .map((part) => part.trim())
      .find((part) => part.startsWith(COOKIE_NAME + '='))
      ?.slice(COOKIE_NAME.length + 1);

    if (!token) {
      throw new UnauthorizedException('Please sign in to continue.');
    }

    try {
      const payload = await this.jwtService.verifyAsync<{ sub: number }>(
        decodeURIComponent(token),
      );
      const user = await this.usersRepository.findOneBy({ id: payload.sub });

      if (!user) {
        throw new UnauthorizedException('Your account is no longer available.');
      }

      request.user = user;
      return true;
    } catch (error) {
      if (error instanceof UnauthorizedException) throw error;
      throw new UnauthorizedException(
        'Your session has expired. Please sign in again.',
      );
    }
  }
}
