import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import nodemailer from 'nodemailer';
import type { User } from '../users/entities/user.entity.js';
import type { SupportInput } from './support.input.js';

@Injectable()
export class SupportService {
  constructor(private readonly config: ConfigService) {}

  async sendMessage(user: User, input: SupportInput): Promise<boolean> {
    const host = this.config.get<string>('SMTP_HOST');
    const port = Number(this.config.get<string>('SMTP_PORT') ?? 587);
    const smtpUser = this.config.get<string>('SMTP_USER');
    const smtpPass = this.config.get<string>('SMTP_PASS');
    const recipient = this.config.get<string>('SUPPORT_EMAIL');

    if (!host || !smtpUser || !smtpPass || !recipient) {
      throw new ServiceUnavailableException(
        'Support email is not configured. Ask an administrator to configure SMTP settings.',
      );
    }

    const transport = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: { user: smtpUser, pass: smtpPass },
    });

    await transport.sendMail({
      from: smtpUser,
      to: recipient,
      replyTo: { name: user.name, address: user.email },
      subject: `[Renova Support] ${input.subject.trim()}`,
      text: `${input.message.trim()}\n\nFrom: ${user.name} <${user.email}> (account #${user.id})`,
    });
    return true;
  }
}
