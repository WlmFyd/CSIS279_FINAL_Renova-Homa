import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { User } from '../users/entities/user.entity.js';
import { UserType } from '../users/enums/user-type.enum.js';
import { Ticket } from '../tickets/entities/ticket.entity.js';
import { TicketStatus } from '../tickets/enums/ticket-status.enums.js';
import { CreateBuildingDto } from './dtos/create-building.dto.js';
import { UpdateBuildingDto } from './dtos/update-building.dto.js';
import {
  BuildingJoinRequest,
  JoinRequestStatus,
} from './entities/building-join-request.entity.js';
import { Building } from './entities/building.entity.js';

export type JoinDecision = 'approve' | 'decline';

@Injectable()
export class BuildingsService {
  constructor(
    @InjectRepository(Building)
    private readonly buildings: Repository<Building>,
    @InjectRepository(BuildingJoinRequest)
    private readonly joinRequests: Repository<BuildingJoinRequest>,
    @InjectRepository(User)
    private readonly users: Repository<User>,
    @InjectRepository(Ticket)
    private readonly tickets: Repository<Ticket>,
  ) {}

  findVisibleBuildings(actor: User): Promise<Building[]> {
    const query = this.buildings
      .createQueryBuilder('building')
      .orderBy('building.name', 'ASC');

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

  findAvailableBuildings(): Promise<Building[]> {
    return this.buildings.find({ order: { name: 'ASC' } });
  }

  async findById(id: number, actor: User): Promise<Building> {
    const building = await this.buildings.findOne({
      where: { id },
      relations: { managers: true, members: true },
    });
    if (!building) throw new NotFoundException('Property not found.');

    if (
      actor.type === UserType.MANAGER &&
      !building.managers.some((manager) => manager.id === actor.id)
    ) {
      throw new ForbiddenException(
        'You can only open properties assigned to you.',
      );
    }

    if (
      actor.type === UserType.USER &&
      !building.members.some((member) => member.id === actor.id)
    ) {
      throw new ForbiddenException(
        'You can only open properties you have joined.',
      );
    }

    if (actor.type === UserType.MANAGER) {
      building.ticketCount = await this.tickets.count({
        where: { forBuilding: { id } },
      });
    }

    return building;
  }

  async create(input: CreateBuildingDto): Promise<Building> {
    const landlords = input.landlordIds?.length
      ? await this.users.findBy({ id: In(input.landlordIds) })
      : [];

    if (landlords.length !== (input.landlordIds?.length ?? 0)) {
      throw new NotFoundException('One or more landlords were not found.');
    }
    if (landlords.some((user) => user.type !== UserType.MANAGER)) {
      throw new ConflictException(
        'Only landlord accounts can be assigned to a property.',
      );
    }

    const building = this.buildings.create({
      name: input.name.trim(),
      type: input.type,
      managers: landlords,
    });
    return this.buildings.save(building);
  }

  async update(id: number, input: UpdateBuildingDto, actor: User) {
    const building = await this.findById(id, actor);
    if (input.name !== undefined) building.name = input.name.trim();
    if (input.type !== undefined) building.type = input.type;
    return this.buildings.save(building);
  }

  async assignLandlord(buildingId: number, userId: number): Promise<Building> {
    const [building, user] = await Promise.all([
      this.buildings.findOne({
        where: { id: buildingId },
        relations: { managers: true },
      }),
      this.users.findOneBy({ id: userId }),
    ]);
    if (!building) throw new NotFoundException('Property not found.');
    if (!user) throw new NotFoundException('User not found.');
    if (user.type === UserType.ADMIN) {
      throw new ConflictException(
        'Administrator accounts cannot be reassigned as landlords.',
      );
    }

    if (user.type !== UserType.MANAGER) {
      user.type = UserType.MANAGER;
      await this.users.save(user);
    }
    if (!building.managers.some((manager) => manager.id === user.id)) {
      building.managers.push(user);
    }
    return this.buildings.save(building);
  }

  async requestAccess(
    buildingId: number,
    actor: User,
  ): Promise<BuildingJoinRequest> {
    if (actor.type !== UserType.USER) {
      throw new ForbiddenException(
        'Only resident users can request property access.',
      );
    }

    const building = await this.buildings.findOneBy({ id: buildingId });
    if (!building) throw new NotFoundException('Property not found.');

    const member = await this.users
      .createQueryBuilder('user')
      .innerJoin('user.in', 'building')
      .where('user.id = :userId AND building.id = :buildingId', {
        userId: actor.id,
        buildingId,
      })
      .getOne();
    if (member)
      throw new ConflictException('You already have access to this property.');

    let request = await this.joinRequests.findOneBy({
      userId: actor.id,
      buildingId,
    });
    if (request?.status === JoinRequestStatus.PENDING) {
      throw new ConflictException('Your request is already on the wait list.');
    }
    if (request?.status === JoinRequestStatus.APPROVED) {
      throw new ConflictException('This request has already been approved.');
    }

    if (request) {
      request.status = JoinRequestStatus.PENDING;
    } else {
      request = this.joinRequests.create({
        userId: actor.id,
        buildingId,
        status: JoinRequestStatus.PENDING,
      });
    }
    return this.joinRequests.save(request);
  }

  findPendingRequests(actor: User): Promise<BuildingJoinRequest[]> {
    const query = this.joinRequests
      .createQueryBuilder('request')
      .leftJoinAndSelect('request.user', 'requester')
      .leftJoinAndSelect('request.building', 'building')
      .leftJoin('building.managers', 'landlord')
      .where('request.status = :status', { status: JoinRequestStatus.PENDING })
      .orderBy('request.createdAt', 'ASC');

    if (actor.type === UserType.MANAGER) {
      query.andWhere('landlord.id = :userId', { userId: actor.id });
    }
    return query.getMany();
  }

  findMyRequests(actor: User): Promise<BuildingJoinRequest[]> {
    return this.joinRequests.find({
      where: { userId: actor.id },
      relations: { building: true },
      order: { createdAt: 'DESC' },
    });
  }

  async reviewRequest(id: number, decision: JoinDecision, actor: User) {
    const request = await this.joinRequests.findOne({
      where: { id },
      relations: { building: { managers: true }, user: { in: true } },
    });
    if (!request) throw new NotFoundException('Join request not found.');

    const isOwner = request.building.managers.some(
      (manager) => manager.id === actor.id,
    );
    if (
      actor.type !== UserType.ADMIN &&
      !(actor.type === UserType.MANAGER && isOwner)
    ) {
      throw new ForbiddenException(
        'You can only review requests for properties you own.',
      );
    }
    if (request.status !== JoinRequestStatus.PENDING) {
      throw new ConflictException('This request has already been reviewed.');
    }

    if (decision === 'approve') {
      const alreadyMember = request.user.in.some(
        (building) => building.id === request.buildingId,
      );
      if (!alreadyMember) {
        request.user.in.push(request.building);
        await this.users.save(request.user);
      }
      request.status = JoinRequestStatus.APPROVED;
    } else {
      request.status = JoinRequestStatus.DECLINED;
    }

    return this.joinRequests.save(request);
  }

  async delete(id: number): Promise<boolean> {
    const result = await this.buildings.delete(id);
    if (!result.affected) throw new NotFoundException('Property not found.');
    return true;
  }

  async metrics() {
    const [properties, users, tickets, openTickets, pendingRequests] =
      await Promise.all([
        this.buildings.count(),
        this.users.count(),
        this.tickets.count(),
        this.tickets.count({
          where: [
            { status: TicketStatus.PENDING },
            { status: TicketStatus.IN_PROGRESS },
          ],
        }),
        this.joinRequests.count({
          where: { status: JoinRequestStatus.PENDING },
        }),
      ]);

    return { properties, users, tickets, openTickets, pendingRequests };
  }
}
