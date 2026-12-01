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
import { Building } from '../../buildings/entities/building.entity.js';
import { Comment } from '../../comments/entities/comment.entity.js';
import { Ticket } from '../../tickets/entities/ticket.entity.js';
import { UserIdentity } from './user-identity.entity.js';
import { UserType } from '../enums/user-type.enum.js';

registerEnumType(UserType, { name: 'UserType' });

@ObjectType()
@Entity('users')
export class User {
  @Field(() => Int)
  @PrimaryGeneratedColumn()
  id: number;

  @Field()
  @Column({ length: 80 })
  name: string;

  @Field({ nullable: true })
  @Column({ unique: true, length: 254 })
  email: string;

  @Column({ type: 'varchar', select: false, nullable: true })
  password: string | null;

  @Field(() => UserType)
  @Column({ type: 'enum', enum: UserType, default: UserType.USER })
  type: UserType;

  @Column({ default: false })
  emailVerified: boolean;

  @ManyToMany(() => Building, (building) => building.members)
  @JoinTable({ name: 'building_members' })
  in: Relation<Building[]>;

  @ManyToMany(() => Building, (building) => building.managers)
  managedBuildings: Relation<Building[]>;

  @OneToMany(() => Ticket, (ticket) => ticket.fromUser)
  tickets: Relation<Ticket[]>;

  @OneToMany(() => Comment, (comment) => comment.fromUser)
  comments: Relation<Comment[]>;

  @OneToMany(() => UserIdentity, (identity) => identity.user)
  identities: Relation<UserIdentity[]>;
}
