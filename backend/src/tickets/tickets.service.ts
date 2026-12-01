import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Building } from '../buildings/entities/building.entity.js';
import { User } from '../users/entities/user.entity.js';
import { UserType } from '../users/enums/user-type.enum.js';
import { TicketStatus } from './enums/ticket-status.enums.js';
import { CreateTicketDto } from './dtos/create-ticket.dto.js';
import { UpdateTicketDto } from './dtos/update-ticket.dto.js';
import { Ticket } from './entities/ticket.entity.js';

@Injectable()
export class TicketsService {
  constructor(
    @InjectRepository(Ticket)
    private readonly tickets: Repository<Ticket>,
    @InjectRepository(User)
    private readonly users: Repository<User>,
    @InjectRepository(Building)
    private readonly buildings: Repository<Building>,
  ) {}

  findAll(actor: User): Promise<Ticket[]> {
    const query = this.tickets
      .createQueryBuilder('ticket')
      .leftJoinAndSelect('ticket.fromUser', 'creator')
      .innerJoinAndSelect('ticket.forBuilding', 'building')
      .orderBy('ticket.id', 'DESC');

    if (actor.type === UserType.MANAGER) {
      query.innerJoin('building.managers', 'owner', 'owner.id = :userId', {
        userId: actor.id,
      });
    } else if (actor.type === UserType.USER) {
      query.innerJoin('building.members', 'member', 'member.id = :userId', {
        userId: actor.id,
      });
    }
    return query.getMany();
  }

  async findById(id: number, actor: User): Promise<Ticket> {
    const ticket = await this.tickets.findOne({
      where: { id },
      relations: {
        fromUser: true,
        forBuilding: { managers: true, members: true },
      },
    });
    if (!ticket || !ticket.forBuilding) {
      throw new NotFoundException('Work order or its property was not found.');
    }
    this.assertCanView(ticket, actor);
    return ticket;
  }

  async create(input: CreateTicketDto, actor: User): Promise<Ticket> {
    const building = await this.buildings.findOne({
      where: { id: input.buildingId },
      relations: { managers: true, members: true },
    });
    if (!building) throw new NotFoundException('Property not found.');

    const isMember = building.members.some((member) => member.id === actor.id);
    const isLandlord = building.managers.some(
      (manager) => manager.id === actor.id,
    );
    if (
      actor.type !== UserType.ADMIN &&
      !isMember &&
      !(actor.type === UserType.MANAGER && isLandlord)
    ) {
      throw new ForbiddenException(
        'Join this property before submitting a work order.',
      );
    }

    const ticket = this.tickets.create({
      title: input.title.trim(),
      desc: input.desc.trim(),
      urgency: input.urgency,
      allowComments: input.allowComments ?? true,
      fromUser: actor,
      forBuilding: building,
    });
    return this.tickets.save(ticket);
  }

  async update(
    id: number,
    input: UpdateTicketDto,
    actor: User,
  ): Promise<Ticket> {
    const ticket = await this.findById(id, actor);
    const isLandlord = ticket.forBuilding.managers.some(
      (manager) => manager.id === actor.id,
    );

    if (actor.type === UserType.USER) {
      if (
        ticket.fromUser.id !== actor.id ||
        ticket.status !== TicketStatus.PENDING
      ) {
        throw new ForbiddenException(
          'You can only edit your own pending work orders.',
        );
      }
      if (
        input.status !== undefined ||
        input.urgency !== undefined ||
        input.allowComments !== undefined
      ) {
        throw new ForbiddenException(
          'Only staff can change status, urgency, or comment settings.',
        );
      }
    } else if (actor.type !== UserType.ADMIN && !isLandlord) {
      throw new ForbiddenException(
        'You can only update work orders for properties you own.',
      );
    }

    // Optional GraphQL DTO properties can exist with `undefined` values.
    // Do not let those unset fields overwrite values loaded from the database.
    if (input.title !== undefined) ticket.title = input.title.trim();
    if (input.desc !== undefined) ticket.desc = input.desc.trim();
    if (input.urgency !== undefined) ticket.urgency = input.urgency;
    if (input.status !== undefined) ticket.status = input.status;
    if (input.allowComments !== undefined)
      ticket.allowComments = input.allowComments;

    return this.tickets.save(ticket);
  }

  async delete(id: number, actor: User): Promise<boolean> {
    const ticket = await this.findById(id, actor);
    const isLandlord = ticket.forBuilding.managers.some(
      (manager) => manager.id === actor.id,
    );
    if (actor.type !== UserType.ADMIN && !isLandlord) {
      throw new ForbiddenException(
        'You can only delete work orders for properties you own.',
      );
    }

    await this.tickets.delete(id);
    return true;
  }

  async countForProperty(buildingId: number): Promise<number> {
    return this.tickets.count({ where: { forBuilding: { id: buildingId } } });
  }

  private assertCanView(ticket: Ticket, actor: User) {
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
