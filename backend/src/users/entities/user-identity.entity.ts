import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
  type Relation,
} from 'typeorm';
import { User } from './user.entity.js';

@Entity('user_identities')
@Unique(['provider', 'subject'])
export class UserIdentity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ length: 40 })
  provider: string;

  @Column({ length: 255 })
  subject: string;

  @ManyToOne(() => User, (user) => user.identities, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: Relation<User>;
}
