import {
  Column,
  Entity,
  ManyToOne,
  PrimaryGeneratedColumn,
  type Relation,
} from 'typeorm';
import { Field, Int, ObjectType } from '@nestjs/graphql';
import { Ticket } from '../../tickets/entities/ticket.entity.js';
import { User } from '../../users/entities/user.entity.js';

@ObjectType()
@Entity('comments')
export class Comment {
  @Field(() => Int)
  @PrimaryGeneratedColumn()
  id: number;

  @Field()
  @Column({ type: 'text' })
  text: string;

  @Field(() => User)
  @ManyToOne(() => User, (user) => user.comments, { onDelete: 'CASCADE' })
  fromUser: Relation<User>;

  @Field(() => Ticket)
  @ManyToOne(() => Ticket, (ticket) => ticket.comments, { onDelete: 'CASCADE' })
  ticket: Relation<Ticket>;
}
