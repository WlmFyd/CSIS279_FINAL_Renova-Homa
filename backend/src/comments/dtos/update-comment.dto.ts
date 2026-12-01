import { Field, InputType } from '@nestjs/graphql';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

@InputType()
export class UpdateCommentDto {
  @Field()
  @IsString()
  @IsNotEmpty()
  @MaxLength(4000)
  text: string;
}
