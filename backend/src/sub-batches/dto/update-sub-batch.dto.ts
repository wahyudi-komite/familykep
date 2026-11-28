import { OmitType, PartialType } from '@nestjs/swagger';
import { CreateSubBatchDto } from './create-sub-batch.dto.js';

export class UpdateSubBatchDto extends PartialType(
  OmitType(CreateSubBatchDto, ['batchId'] as const),
) {}
