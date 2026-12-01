import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from './entities/user.entity.js';
import { UserType } from './enums/user-type.enum.js';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly users: Repository<User>,
  ) {}

  findAll(): Promise<User[]> {
    return this.users.find({ order: { name: 'ASC' } });
  }

  async findById(id: number, actor: User): Promise<User> {
    if (actor.type !== UserType.ADMIN && actor.id !== id) {
      throw new ForbiddenException('You can only view your own account.');
    }
    const user = await this.users.findOneBy({ id });
    if (!user) throw new NotFoundException('User not found.');
    return user;
  }

  async delete(id: number): Promise<boolean> {
    const result = await this.users.delete(id);
    if (!result.affected) throw new NotFoundException('User not found.');
    return true;
  }
}
