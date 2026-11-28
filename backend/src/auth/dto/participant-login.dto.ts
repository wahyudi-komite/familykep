import { IsNotEmpty, IsString, Matches, MaxLength } from 'class-validator';

export class ParticipantLoginDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  participantCode: string;

  @IsString()
  @Matches(/^\d{6}$/, { message: 'PIN must be exactly 6 digits' })
  pin: string;
}
