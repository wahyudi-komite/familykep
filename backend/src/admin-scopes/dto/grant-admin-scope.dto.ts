import { IsOptional, IsUUID } from 'class-validator';

export class GrantAdminScopeDto {
  @IsUUID()
  userId: string;

  @IsUUID()
  batchId: string;

  @IsOptional()
  @IsUUID()
  subBatchId?: string | null;
}
