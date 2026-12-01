import {
  ConflictException,
  Injectable,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { OAuth2Client, type TokenPayload } from 'google-auth-library';
import * as bcrypt from 'bcrypt';
import { Repository } from 'typeorm';
import { User } from '../users/entities/user.entity.js';
import { UserIdentity } from '../users/entities/user-identity.entity.js';
import { UserType } from '../users/enums/user-type.enum.js';
import type { RegisterInput } from './register.input.js';

@Injectable()
export class AuthService {
  private readonly googleClient: OAuth2Client;
  private readonly googleClientId: string;
  private readonly adminEmails: Set<string>;

  constructor(
    @InjectRepository(User)
    private readonly users: Repository<User>,
    @InjectRepository(UserIdentity)
    private readonly identities: Repository<UserIdentity>,
    private readonly jwt: JwtService,
    config: ConfigService,
  ) {
    this.googleClientId = config.get<string>('GOOGLE_CLIENT_ID') ?? '';
    this.googleClient = new OAuth2Client(this.googleClientId || undefined);
    this.adminEmails = new Set(
      (config.get<string>('ADMIN_EMAILS') ?? '')
        .split(',')
        .map((email) => email.trim().toLowerCase())
        .filter(Boolean),
    );
  }

  async register(input: RegisterInput) {
    const email = input.email.trim().toLowerCase();
    if (this.adminEmails.has(email)) {
      throw new ConflictException(
        'This address is reserved for Google administrator sign-in.',
      );
    }
    if (await this.users.findOneBy({ email })) {
      throw new ConflictException('An account with this email already exists.');
    }

    const user = this.users.create({
      name: input.name.trim(),
      email,
      password: await bcrypt.hash(input.password, 12),
      emailVerified: false,
      type: UserType.USER,
    });
    return this.createSession(await this.users.save(user));
  }

  async login(emailInput: string, password: string) {
    const email = emailInput.trim().toLowerCase();
    const user = await this.users
      .createQueryBuilder('user')
      .addSelect('user.password')
      .where('LOWER(user.email) = :email', { email })
      .getOne();

    if (!user?.password || !(await bcrypt.compare(password, user.password))) {
      throw new UnauthorizedException('Email or password is incorrect.');
    }
    return this.createSession(user);
  }

  async loginWithGoogle(credential: string) {
    const payload = await this.verifyGoogleCredential(credential);
    const linked = await this.identities.findOne({
      where: { provider: 'google', subject: payload.sub! },
      relations: { user: true },
    });
    if (linked) return this.createSession(linked.user);

    const email = payload.email!.toLowerCase();
    let user = await this.users.findOneBy({ email });
    if (user) {
      if (!this.adminEmails.has(email)) {
        throw new ConflictException(
          'This email already has a Renova account. Sign in with its password, then connect Google from Account settings.',
        );
      }
      user.type = UserType.ADMIN;
      user.emailVerified = true;
      user = await this.users.save(user);
    } else {
      user = this.users.create({
        name: payload.name?.trim() || email.split('@')[0],
        email,
        password: null,
        emailVerified: true,
        type: this.adminEmails.has(email) ? UserType.ADMIN : UserType.USER,
      });
      user = await this.users.save(user);
    }

    await this.saveGoogleIdentity(payload.sub!, user);
    return this.createSession(user);
  }

  async linkGoogleAccount(credential: string, user: User): Promise<User> {
    const payload = await this.verifyGoogleCredential(credential);
    const existing = await this.identities.findOne({
      where: { provider: 'google', subject: payload.sub! },
      relations: { user: true },
    });

    if (existing && existing.user.id !== user.id) {
      throw new ConflictException(
        'This Google account is linked to another Renova account.',
      );
    }
    if (!existing) await this.saveGoogleIdentity(payload.sub!, user);

    return user;
  }

  isGoogleLinked(userId: number): Promise<boolean> {
    return this.identities.exists({
      where: { provider: 'google', user: { id: userId } },
    });
  }

  private async verifyGoogleCredential(
    credential: string,
  ): Promise<TokenPayload> {
    if (!this.googleClientId) {
      throw new ServiceUnavailableException(
        'Google sign-in is not configured on this server.',
      );
    }

    try {
      const ticket = await this.googleClient.verifyIdToken({
        idToken: credential,
        audience: this.googleClientId,
      });
      const payload = ticket.getPayload();

      if (!payload?.sub || !payload.email || payload.email_verified !== true) {
        throw new UnauthorizedException(
          'Google did not provide a verified email address.',
        );
      }
      return payload;
    } catch (error) {
      if (error instanceof UnauthorizedException) throw error;
      throw new UnauthorizedException(
        'Google could not verify this sign-in. Please try again.',
      );
    }
  }

  private async saveGoogleIdentity(subject: string, user: User) {
    try {
      await this.identities.save(
        this.identities.create({ provider: 'google', subject, user }),
      );
    } catch {
      const duplicate = await this.identities.findOne({
        where: { provider: 'google', subject },
        relations: { user: true },
      });
      if (!duplicate || duplicate.user.id !== user.id) {
        throw new ConflictException('This Google account is already linked.');
      }
    }
  }

  private async createSession(user: User) {
    const token = await this.jwt.signAsync(
      { sub: user.id },
      { expiresIn: '8h' },
    );
    return { user, token };
  }
}
