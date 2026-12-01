import { Field, Int, ObjectType } from '@nestjs/graphql';

@ObjectType()
export class AdminMetrics {
  @Field(() => Int)
  properties: number;

  @Field(() => Int)
  users: number;

  @Field(() => Int)
  tickets: number;

  @Field(() => Int)
  openTickets: number;

  @Field(() => Int)
  pendingRequests: number;
}
