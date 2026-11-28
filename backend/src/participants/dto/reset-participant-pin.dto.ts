import { IsOptional, IsString, Matches } from 'class-validator';

export class ResetParticipantPinDto {
  @IsOptional()
  @IsString()
  @Matches(/^\d{6}$/, { message: 'PIN must be exactly 6 digits' })
  customPin?: string;
}
