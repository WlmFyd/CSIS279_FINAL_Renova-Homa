import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
  type Relation,
} from 'typeorm';
import { Field, Int, ObjectType, registerEnumType } from '@nestjs/graphql';
import { Building } from './building.entity.js';
import { User } from '../../users/entities/user.entity.js';

export enum JoinRequestStatus {
  PENDING = 'pending',
  APPROVED = 'approved',
  DECLINED = 'declined',
}
registerEnumType(JoinRequestStatus, { name: 'JoinRequestStatus' });

export enum JoinRequestDecision {
  APPROVE = 'approve',
  DECLINE = 'decline',
}
registerEnumType(JoinRequestDecision, { name: 'JoinRequestDecision' });

@ObjectType()
@Entity('building_join_requests')
@Unique(['userId', 'buildingId'])
export class BuildingJoinRequest {
  @Field(() => Int)
  @PrimaryGeneratedColumn()
  id: number;

  @Field(() => JoinRequestStatus)
  @Column({
    type: 'enum',
    enum: JoinRequestStatus,
    default: JoinRequestStatus.PENDING,
  })
  status: JoinRequestStatus;

  @Field()
  @CreateDateColumn()
  createdAt: Date;

  @Field(() => User)
  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: Relation<User>;

  @Column()
  userId: number;

  @Field(() => Building)
  @ManyToOne(() => Building, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'buildingId' })
  building: Relation<Building>;

  @Column()
  buildingId: number;
}
