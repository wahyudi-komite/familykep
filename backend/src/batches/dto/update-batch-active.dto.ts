import {
  IsArray,
  IsBoolean,
  IsIn,
  IsOptional,
  IsUUID,
} from 'class-validator';

export type BatchActiveSubBatchMode = 'NONE' | 'ALL' | 'SELECTED';

export class UpdateBatchActiveDto {
  @IsBoolean()
  isActive: boolean;

  @IsOptional()
  @IsBoolean()
  showInActiveHome?: boolean;

  @IsOptional()
  @IsIn(['NONE', 'ALL', 'SELECTED'])
  subBatchMode?: BatchActiveSubBatchMode;

  @IsOptional()
  @IsArray()
  @IsUUID('4', { each: true })
  subBatchIds?: string[];
}
