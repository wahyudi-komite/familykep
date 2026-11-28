import { IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';

export class AssignParticipantDto {
  @IsUUID()
  participantId: string;

  @IsUUID()
  batchId: string;

  @IsUUID()
  subBatchId: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  notes?: string | null;
}
