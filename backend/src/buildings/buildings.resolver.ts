import { UseGuards } from '@nestjs/common';
import { Args, Int, Mutation, Query, Resolver } from '@nestjs/graphql';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { GqlAuthGuard } from '../auth/gql-auth.guard.js';
import { Roles } from '../auth/roles.decorator.js';
import { RolesGuard } from '../auth/roles.guard.js';
import { User } from '../users/entities/user.entity.js';
import { UserType } from '../users/enums/user-type.enum.js';
import { CreateBuildingDto } from './dtos/create-building.dto.js';
import { UpdateBuildingDto } from './dtos/update-building.dto.js';
import {
  BuildingJoinRequest,
  JoinRequestDecision,
} from './entities/building-join-request.entity.js';
import { Building } from './entities/building.entity.js';
import { BuildingsService } from './buildings.service.js';
import { AdminMetrics } from './admin-metrics.model.js';

@Resolver(() => Building)
@UseGuards(GqlAuthGuard)
export class BuildingsResolver {
  constructor(private readonly buildings: BuildingsService) {}

  @Query(() => [Building], { name: 'properties' })
  properties(@CurrentUser() user: User) {
    return this.buildings.findVisibleBuildings(user);
  }

  @Query(() => [Building], { name: 'availableProperties' })
  @UseGuards(GqlAuthGuard, RolesGuard)
  availableProperties() {
    return this.buildings.findAvailableBuildings();
  }

  @Query(() => Building, { name: 'property' })
  property(
    @Args('id', { type: () => Int }) id: number,
    @CurrentUser() user: User,
  ) {
    return this.buildings.findById(id, user);
  }

  @Query(() => [BuildingJoinRequest], { name: 'propertyJoinRequests' })
  @UseGuards(GqlAuthGuard, RolesGuard)
  @Roles(UserType.ADMIN, UserType.MANAGER)
  joinRequests(@CurrentUser() user: User) {
    return this.buildings.findPendingRequests(user);
  }

  @Query(() => [BuildingJoinRequest], { name: 'myPropertyJoinRequests' })
  myJoinRequests(@CurrentUser() user: User) {
    return this.buildings.findMyRequests(user);
  }

  @Query(() => AdminMetrics, { name: 'adminMetrics' })
  @UseGuards(GqlAuthGuard, RolesGuard)
  @Roles(UserType.ADMIN)
  adminMetrics() {
    return this.buildings.metrics();
  }

  @Mutation(() => Building)
  @UseGuards(GqlAuthGuard, RolesGuard)
  @Roles(UserType.ADMIN)
  createProperty(@Args('input') input: CreateBuildingDto) {
    return this.buildings.create(input);
  }

  @Mutation(() => Building)
  @UseGuards(GqlAuthGuard, RolesGuard)
  @Roles(UserType.ADMIN, UserType.MANAGER)
  updateProperty(
    @Args('id', { type: () => Int }) id: number,
    @Args('input') input: UpdateBuildingDto,
    @CurrentUser() user: User,
  ) {
    return this.buildings.update(id, input, user);
  }

  @Mutation(() => Building)
  @UseGuards(GqlAuthGuard, RolesGuard)
  @Roles(UserType.ADMIN)
  assignLandlord(
    @Args('propertyId', { type: () => Int }) propertyId: number,
    @Args('userId', { type: () => Int }) userId: number,
  ) {
    return this.buildings.assignLandlord(propertyId, userId);
  }

  @Mutation(() => BuildingJoinRequest)
  requestPropertyAccess(
    @Args('propertyId', { type: () => Int }) propertyId: number,
    @CurrentUser() user: User,
  ) {
    return this.buildings.requestAccess(propertyId, user);
  }

  @Mutation(() => BuildingJoinRequest)
  @UseGuards(GqlAuthGuard, RolesGuard)
  @Roles(UserType.ADMIN, UserType.MANAGER)
  reviewPropertyAccess(
    @Args('requestId', { type: () => Int }) requestId: number,
    @Args('decision', { type: () => JoinRequestDecision })
    decision: JoinRequestDecision,
    @CurrentUser() user: User,
  ) {
    return this.buildings.reviewRequest(requestId, decision, user);
  }

  @Mutation(() => Boolean)
  @UseGuards(GqlAuthGuard, RolesGuard)
  @Roles(UserType.ADMIN)
  deleteProperty(@Args('id', { type: () => Int }) id: number) {
    return this.buildings.delete(id);
  }
}
