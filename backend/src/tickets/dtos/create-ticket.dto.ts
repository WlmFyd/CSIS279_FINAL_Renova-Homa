import { Field, InputType, Int } from '@nestjs/graphql';
import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import { TicketUrgency } from '../enums/ticket-urgency.enums.js';

@InputType()
export class CreateTicketDto {
  @Field()
  @IsString()
  @IsNotEmpty()
  @MaxLength(160)
  title: string;

  @Field()
  @IsString()
  @IsNotEmpty()
  desc: string;

  @Field(() => Int)
  @IsInt()
  buildingId: number;

  @Field(() => TicketUrgency, { nullable: true })
  @IsOptional()
  @IsEnum(TicketUrgency)
  urgency?: TicketUrgency;

  @Field({ nullable: true })
  @IsOptional()
  @IsBoolean()
  allowComments?: boolean;
}
