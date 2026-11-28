import { ParticipantStatus } from '../../common/enums/domain.enums.js';

export interface ParticipantResponseDto {
  id: string;
  participantCode: string;
  fullName: string;
  email: string | null;
  phone: string | null;
  department: string | null;
  status: ParticipantStatus;
  hasPin: boolean;
  pinIssuedAt: Date | null;
  lastLoginAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface ParticipantProfileDto {
  id: string;
  participantCode: string;
  fullName: string;
  email: string | null;
  department: string | null;
  status: ParticipantStatus;
  lastLoginAt: Date | null;
}

export interface CreateParticipantResultDto {
  participant: ParticipantResponseDto;
  issuedPin: string | null;
}

export interface ResetParticipantPinResultDto {
  participantId: string;
  participantCode: string;
  issuedPin: string;
  pinIssuedAt: Date;
}
