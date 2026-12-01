import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { FaceProfileInput } from './face-profile.input.js';
import { UserFaceProfile } from './face-profile.entity.js';

@Injectable()
export class FaceRecognitionService {
  constructor(
    @InjectRepository(UserFaceProfile)
    private readonly profiles: Repository<UserFaceProfile>,
  ) {}

  hasProfile(userId: number): Promise<boolean> {
    return this.profiles.existsBy({ userId });
  }

  async enroll(userId: number, input: FaceProfileInput): Promise<boolean> {
    const descriptor = validateDescriptor(input.descriptor);
    const profile = await this.profiles.findOneBy({ userId });
    if (profile) {
      profile.descriptor = descriptor;
      await this.profiles.save(profile);
    } else {
      await this.profiles.save(this.profiles.create({ userId, descriptor }));
    }
    return true;
  }

  async verify(userId: number, input: FaceProfileInput) {
    const profile = await this.profiles.findOneBy({ userId });
    if (!profile) {
      throw new NotFoundException('Create a face profile before matching.');
    }

    const candidate = validateDescriptor(input.descriptor);
    const reference = validateDescriptor(profile.descriptor);
    if (candidate.length !== reference.length) {
      return { matched: false, similarity: 0 };
    }

    const squaredDistance = candidate.reduce(
      (sum, value, index) => sum + (value - reference[index]) ** 2,
      0,
    );
    const distance = Math.round(100 * 25 * squaredDistance) / 100;
    const similarity =
      Math.round(
        100 *
          Math.max(
            0,
            Math.min(1, (0.8 - Math.sqrt(distance) / 100 - 0.2) / 0.6),
          ),
      ) / 100;

    return { matched: similarity >= 0.65, similarity };
  }

  async remove(userId: number): Promise<boolean> {
    const result = await this.profiles.delete({ userId });
    return (result.affected ?? 0) > 0;
  }
}

function validateDescriptor(descriptor: number[]): number[] {
  if (
    !Array.isArray(descriptor) ||
    descriptor.length < 64 ||
    descriptor.length > 4096 ||
    descriptor.some((value) => !Number.isFinite(value) || Math.abs(value) > 10)
  ) {
    throw new BadRequestException(
      'The face descriptor is invalid. Please scan again.',
    );
  }
  return descriptor;
}
