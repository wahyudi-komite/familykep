import { IsBoolean, IsOptional } from 'class-validator';

export class UpdateSubBatchActiveDto {
  @IsBoolean()
  isActive: boolean;

  @IsOptional()
  @IsBoolean()
  showInActiveHome?: boolean;
}
