import { SetMetadata } from '@nestjs/common';
import type { UserType } from '../users/enums/user-type.enum.js';

export const ROLES_KEY = 'renova_roles';
export const Roles = (...roles: UserType[]) => SetMetadata(ROLES_KEY, roles);
