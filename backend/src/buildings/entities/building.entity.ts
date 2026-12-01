import {
  Column,
  Entity,
  JoinTable,
  ManyToMany,
  OneToMany,
  PrimaryGeneratedColumn,
  type Relation,
} from 'typeorm';
import { Field, Int, ObjectType, registerEnumType } from '@nestjs/graphql';
import { BuildingType } from '../enums/building-type.enum.js';
import { User } from '../../users/entities/user.entity.js';
import { Ticket } from '../../tickets/entities/ticket.entity.js';
import { BuildingJoinRequest } from './building-join-request.entity.js';

registerEnumType(BuildingType, { name: 'BuildingType' });

@ObjectType()
@Entity('buildings')
export class Building {
  @Field(() => Int)
  @PrimaryGeneratedColumn()
  id: number;

  @Field()
  @Column({ length: 120 })
  name: string;

  @Field(() => BuildingType)
  @Column({
    type: 'enum',
    enum: BuildingType,
    default: BuildingType.RESIDENTIAL,
  })
  type: BuildingType;

  @ManyToMany(() => User, (user) => user.in)
  members: Relation<User[]>;

  @ManyToMany(() => User, (user) => user.managedBuildings)
  @JoinTable({ name: 'building_managers' })
  managers: Relation<User[]>;

  @Field(() => Int, { nullable: true })
  ticketCount?: number;

  @OneToMany(() => Ticket, (ticket) => ticket.forBuilding)
  tickets: Relation<Ticket[]>;

  @OneToMany(() => BuildingJoinRequest, (request) => request.building)
  joinRequests: Relation<BuildingJoinRequest[]>;
}
