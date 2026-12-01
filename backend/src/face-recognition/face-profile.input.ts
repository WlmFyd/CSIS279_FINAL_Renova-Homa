import { Field, Float, InputType } from '@nestjs/graphql';
import { ArrayMaxSize, ArrayMinSize, IsArray, IsNumber } from 'class-validator';

@InputType()
export class FaceProfileInput {
  @Field(() => [Float])
  @IsArray()
  @ArrayMinSize(64)
  @ArrayMaxSize(4096)
  @IsNumber({}, { each: true })
  descriptor: number[];
}
