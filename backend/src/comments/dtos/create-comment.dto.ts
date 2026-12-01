import { Field, InputType } from '@nestjs/graphql';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

@InputType()
export class CreateCommentDto {
  @Field()
  @IsString()
  @IsNotEmpty()
  @MaxLength(4000)
  text: string;
}
