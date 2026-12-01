import { Field, Float, ObjectType } from '@nestjs/graphql';

@ObjectType()
export class FaceMatch {
  @Field()
  matched: boolean;

  @Field(() => Float)
  similarity: number;
}
