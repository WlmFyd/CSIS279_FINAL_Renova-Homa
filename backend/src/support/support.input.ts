import { Field, InputType } from '@nestjs/graphql';
import { IsString, MaxLength, MinLength } from 'class-validator';

@InputType()
export class SupportInput {
  @Field()
  @IsString()
  @MinLength(3)
  @MaxLength(120)
  subject: string;

  @Field()
  @IsString()
  @MinLength(10)
  @MaxLength(5000)
  message: string;
}
