import {
  Column,
  Entity,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  type Relation,
} from 'typeorm';
import { Field, Int, ObjectType, registerEnumType } from '@nestjs/graphql';
import { TicketUrgency } from '../enums/ticket-urgency.enums.js';
import { TicketStatus } from '../enums/ticket-status.enums.js';
import { Building } from '../../buildings/entities/building.entity.js';
import { Comment } from '../../comments/entities/comment.entity.js';
import { User } from '../../users/entities/user.entity.js';

registerEnumType(TicketUrgency, { name: 'TicketUrgency' });
registerEnumType(TicketStatus, { name: 'TicketStatus' });

@ObjectType()
@Entity('tickets')
export class Ticket {
  @Field(() => Int)
  @PrimaryGeneratedColumn()
  id: number;

  @Field()
  @Column({ length: 160 })
  title: string;

  @Field()
  @Column({ type: 'text' })
  desc: string;

  @Field(() => TicketUrgency)
  @Column({ type: 'enum', enum: TicketUrgency, default: TicketUrgency.MEDIUM })
  urgency: TicketUrgency;

  @Field(() => TicketStatus)
  @Column({ type: 'enum', enum: TicketStatus, default: TicketStatus.PENDING })
  status: TicketStatus;

  @Field()
  @Column({ default: true })
  allowComments: boolean;

  @Field(() => User)
  @ManyToOne(() => User, (user) => user.tickets, { onDelete: 'CASCADE' })
  fromUser: Relation<User>;

  @Field(() => Building)
  @ManyToOne(() => Building, (building) => building.tickets, {
    onDelete: 'CASCADE',
  })
  forBuilding: Relation<Building>;

  @Field(() => [Comment], { nullable: true })
  @OneToMany(() => Comment, (comment) => comment.ticket)
  comments: Relation<Comment[]>;
}
