import { Field, InputType, Int } from '@nestjs/graphql';
import {
  IsArray,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  IsInt,
} from 'class-validator';
import { BuildingType } from '../enums/building-type.enum.js';

@InputType()
export class CreateBuildingDto {
  @Field()
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  name: string;

  @Field(() => BuildingType)
  @IsOptional()
  @IsEnum(BuildingType)
  type?: BuildingType;

  @Field(() => [Int], { nullable: true })
  @IsOptional()
  @IsArray()
  @IsInt({ each: true })
  landlordIds?: number[];
}
