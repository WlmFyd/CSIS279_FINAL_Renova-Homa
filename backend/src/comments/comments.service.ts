import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../users/entities/user.entity.js';
import { UserType } from '../users/enums/user-type.enum.js';
import { Ticket } from '../tickets/entities/ticket.entity.js';
import { TicketStatus } from '../tickets/enums/ticket-status.enums.js';
import { CreateCommentDto } from './dtos/create-comment.dto.js';
import { UpdateCommentDto } from './dtos/update-comment.dto.js';
import { Comment } from './entities/comment.entity.js';

@Injectable()
export class CommentsService {
  constructor(
    @InjectRepository(Comment)
    private readonly comments: Repository<Comment>,
    @InjectRepository(Ticket)
    private readonly tickets: Repository<Ticket>,
  ) {}

  async findForTicket(ticketId: number, actor: User): Promise<Comment[]> {
    await this.getAccessibleTicket(ticketId, actor);
    return this.comments.find({
      where: { ticket: { id: ticketId } },
      relations: { fromUser: true },
      order: { id: 'ASC' },
    });
  }

  async create(input: CreateCommentDto, ticketId: number, actor: User) {
    const ticket = await this.getAccessibleTicket(ticketId, actor);
    if (!ticket.allowComments) {
      throw new ConflictException(
        'Comments are turned off for this work order.',
      );
    }

    const comment = this.comments.create({
      text: input.text.trim(),
      fromUser: actor,
      ticket,
    });
    return this.comments.save(comment);
  }

  async update(id: number, input: UpdateCommentDto, actor: User) {
    const comment = await this.comments.findOne({
      where: { id },
      relations: {
        fromUser: true,
        ticket: { forBuilding: { managers: true, members: true } },
      },
    });
    if (!comment) throw new NotFoundException('Comment not found.');
    await this.assertTicketAccess(comment.ticket, actor);

    if (actor.type !== UserType.ADMIN && comment.fromUser.id !== actor.id) {
      throw new ForbiddenException('You can only edit your own comments.');
    }

    comment.text = input.text.trim();
    return this.comments.save(comment);
  }

  async delete(id: number, actor: User): Promise<boolean> {
    const comment = await this.comments.findOne({
      where: { id },
      relations: {
        fromUser: true,
        ticket: { forBuilding: { managers: true, members: true } },
      },
    });
    if (!comment) throw new NotFoundException('Comment not found.');
    await this.assertTicketAccess(comment.ticket, actor);

    const landlordOwnsProperty = comment.ticket.forBuilding.managers.some(
      (manager) => manager.id === actor.id,
    );
    if (
      actor.type !== UserType.ADMIN &&
      !landlordOwnsProperty &&
      comment.fromUser.id !== actor.id
    ) {
      throw new ForbiddenException('You can only delete your own comments.');
    }

    await this.comments.delete(id);
    return true;
  }

  private async getAccessibleTicket(id: number, actor: User): Promise<Ticket> {
    const ticket = await this.tickets.findOne({
      where: { id },
      relations: { forBuilding: { managers: true, members: true } },
    });
    if (!ticket) throw new NotFoundException('Work order not found.');
    await this.assertTicketAccess(ticket, actor);
    return ticket;
  }

  private async assertTicketAccess(ticket: Ticket, actor: User) {
    if (!ticket.forBuilding) {
      throw new ForbiddenException(
        'This work order is not linked to an accessible property.',
      );
    }

    if (actor.type === UserType.ADMIN) return;

    if (
      actor.type === UserType.MANAGER &&
      ticket.forBuilding.managers.some((manager) => manager.id === actor.id)
    ) {
      return;
    }

    if (
      actor.type === UserType.USER &&
      ticket.forBuilding.members.some((member) => member.id === actor.id)
    ) {
      return;
    }

    throw new ForbiddenException('You do not have access to this work order.');
  }
}
