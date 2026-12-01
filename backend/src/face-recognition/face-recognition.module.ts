import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module.js';
import { User } from '../users/entities/user.entity.js';
import { UserFaceProfile } from './face-profile.entity.js';
import { FaceRecognitionResolver } from './face-recognition.resolver.js';
import { FaceRecognitionService } from './face-recognition.service.js';

@Module({
  imports: [AuthModule, TypeOrmModule.forFeature([UserFaceProfile, User])],
  providers: [FaceRecognitionResolver, FaceRecognitionService],
})
export class FaceRecognitionModule {}
