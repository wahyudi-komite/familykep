import { OmitType, PartialType } from '@nestjs/swagger';
import { IsEnum, IsOptional } from 'class-validator';
import { ParticipantStatus } from '../../common/enums/domain.enums.js';
import { CreateParticipantDto } from './create-participant.dto.js';

export class UpdateParticipantDto extends PartialType(
  OmitType(CreateParticipantDto, ['issuePin', 'customPin'] as const),
) {
  @IsOptional()
  @IsEnum(ParticipantStatus)
  status?: ParticipantStatus;
}
