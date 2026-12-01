import { Field, InputType } from '@nestjs/graphql';
import {
  IsBoolean,
  IsEnum,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import { TicketStatus } from '../enums/ticket-status.enums.js';
import { TicketUrgency } from '../enums/ticket-urgency.enums.js';

@InputType()
export class UpdateTicketDto {
  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(160)
  title?: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  desc?: string;

  @Field(() => TicketUrgency, { nullable: true })
  @IsOptional()
  @IsEnum(TicketUrgency)
  urgency?: TicketUrgency;

  @Field(() => TicketStatus, { nullable: true })
  @IsOptional()
  @IsEnum(TicketStatus)
  status?: TicketStatus;

  @Field({ nullable: true })
  @IsOptional()
  @IsBoolean()
  allowComments?: boolean;
}
