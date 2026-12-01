import { InputType, PartialType } from '@nestjs/graphql';
import { CreateBuildingDto } from './create-building.dto.js';

@InputType()
export class UpdateBuildingDto extends PartialType(CreateBuildingDto) {}
