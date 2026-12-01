import { UseGuards } from '@nestjs/common';
import { Args, Mutation, Query, Resolver } from '@nestjs/graphql';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { GqlAuthGuard } from '../auth/gql-auth.guard.js';
import { User } from '../users/entities/user.entity.js';
import { FaceMatch } from './face-match.model.js';
import { FaceProfileInput } from './face-profile.input.js';
import { FaceRecognitionService } from './face-recognition.service.js';

@Resolver()
@UseGuards(GqlAuthGuard)
export class FaceRecognitionResolver {
  constructor(private readonly faces: FaceRecognitionService) {}

  @Query(() => Boolean)
  hasMyFaceProfile(@CurrentUser() user: User) {
    return this.faces.hasProfile(user.id);
  }

  @Mutation(() => Boolean)
  enrollMyFace(
    @CurrentUser() user: User,
    @Args('input') input: FaceProfileInput,
  ) {
    return this.faces.enroll(user.id, input);
  }

  @Mutation(() => FaceMatch)
  verifyMyFace(
    @CurrentUser() user: User,
    @Args('input') input: FaceProfileInput,
  ) {
    return this.faces.verify(user.id, input);
  }

  @Mutation(() => Boolean)
  deleteMyFaceProfile(@CurrentUser() user: User) {
    return this.faces.remove(user.id);
  }
}
