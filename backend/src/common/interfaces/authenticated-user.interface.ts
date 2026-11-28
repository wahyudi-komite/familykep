import { RoleCode } from '../enums/domain.enums.js';

export type AuthSubjectType = 'USER' | 'PARTICIPANT';

export interface AuthenticatedUser {
  id: string;
  email: string | null;
  fullName: string;
  roles: RoleCode[];
  subjectType: AuthSubjectType;
  participantId?: string;
  participantCode?: string;
}
