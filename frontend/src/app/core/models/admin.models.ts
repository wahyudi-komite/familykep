import { ContentScope, PublishStatus } from './domain.models';
import {
  AnnouncementPriority,
  EmergencyContactType,
  InformationCategory,
  PreparationCategory,
} from './public.models';

export type ParticipantStatus = 'ACTIVE' | 'INACTIVE';

export type AssignmentStatus = 'ACTIVE' | 'REASSIGNED' | 'CANCELLED';

export type AnnouncementScope = 'GLOBAL' | 'BATCH' | 'SUB_BATCH' | 'PARTICIPANT';

export type BatchActiveSubBatchMode = 'NONE' | 'ALL' | 'SELECTED';

export interface PaginationMeta {
  page: number;
  limit: number;
  totalItems: number;
  totalPages: number;
}

export interface PaginatedResponse<T> {
  items: T[];
  meta: PaginationMeta;
}

export interface AdminBatch {
  id: string;
  code: string;
  name: string;
  description: string | null;
  eventConcept: string | null;
  coverMediaId: string | null;
  dateStart: string | null;
  dateEnd: string | null;
  timezone: string;
  status: PublishStatus;
  isActive: boolean;
  showInActiveHome: boolean;
  isPublicArchive: boolean;
  activeChangedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateBatchPayload {
  code: string;
  name: string;
  description?: string | null;
  eventConcept?: string | null;
  coverMediaId?: string | null;
  dateStart?: string | null;
  dateEnd?: string | null;
  timezone?: string;
  isPublicArchive?: boolean;
}

export type UpdateBatchPayload = Partial<CreateBatchPayload>;

export interface UpdateBatchActivePayload {
  isActive: boolean;
  showInActiveHome?: boolean;
  subBatchMode?: BatchActiveSubBatchMode;
  subBatchIds?: string[];
}

export interface AdminSubBatch {
  id: string;
  batchId: string;
  code: string;
  name: string;
  description: string | null;
  eventConceptOverride: string | null;
  eventDate: string | null;
  startTime: string | null;
  endTime: string | null;
  venue: string | null;
  capacity: number | null;
  status: PublishStatus;
  isActive: boolean;
  showInActiveHome: boolean;
  displayOrder: number;
  activeChangedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateSubBatchPayload {
  batchId: string;
  code: string;
  name: string;
  description?: string | null;
  eventConceptOverride?: string | null;
  eventDate?: string | null;
  startTime?: string | null;
  endTime?: string | null;
  venue?: string | null;
  capacity?: number | null;
  displayOrder?: number;
}

export type UpdateSubBatchPayload = Partial<Omit<CreateSubBatchPayload, 'batchId'>>;

export interface UpdateSubBatchActivePayload {
  isActive: boolean;
  showInActiveHome?: boolean;
}

export interface AdminParticipant {
  id: string;
  participantCode: string;
  fullName: string;
  email: string | null;
  phone: string | null;
  department: string | null;
  status: ParticipantStatus;
  hasPin: boolean;
  pinIssuedAt: string | null;
  lastLoginAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateParticipantPayload {
  participantCode: string;
  fullName: string;
  email?: string | null;
  phone?: string | null;
  department?: string | null;
  issuePin?: boolean;
  customPin?: string;
}

export interface UpdateParticipantPayload {
  participantCode?: string;
  fullName?: string;
  email?: string | null;
  phone?: string | null;
  department?: string | null;
  status?: ParticipantStatus;
}

export interface CreateParticipantResult {
  participant: AdminParticipant;
  issuedPin: string | null;
}

export interface ResetParticipantPinResult {
  participantId: string;
  participantCode: string;
  issuedPin: string;
  pinIssuedAt: string;
}

export interface AdminAssignment {
  id: string;
  participantId: string;
  batchId: string;
  subBatchId: string;
  assignmentStatus: AssignmentStatus;
  isCurrent: boolean;
  assignedAt: string;
  assignedBy: string | null;
  unassignedAt: string | null;
  notes: string | null;
  participant?: AdminParticipant;
  batch?: Pick<AdminBatch, 'id' | 'code' | 'name' | 'status'>;
  subBatch?: Pick<AdminSubBatch, 'id' | 'batchId' | 'code' | 'name' | 'eventDate'>;
}

export interface AssignParticipantPayload {
  participantId: string;
  batchId: string;
  subBatchId: string;
  notes?: string | null;
}

export interface ScopedContentQuery {
  page?: number;
  limit?: number;
  scopeType?: ContentScope;
  batchId?: string;
  subBatchId?: string;
  status?: PublishStatus;
}

export interface AdminAgendaItem {
  id: string;
  scopeType: ContentScope;
  batchId: string | null;
  subBatchId: string | null;
  title: string;
  description: string | null;
  startTime: string;
  endTime: string | null;
  location: string | null;
  phaseCategory: string | null;
  iconOrMediaId: string | null;
  displayOrder: number;
  status: PublishStatus;
  isPlaceholder: boolean;
}

export interface CreateAgendaPayload {
  scopeType: ContentScope;
  batchId?: string | null;
  subBatchId?: string | null;
  title: string;
  description?: string | null;
  startTime: string;
  endTime?: string | null;
  location?: string | null;
  phaseCategory?: string | null;
  iconOrMediaId?: string | null;
  displayOrder?: number;
  isPlaceholder?: boolean;
}

export type UpdateAgendaPayload = Partial<
  Omit<CreateAgendaPayload, 'scopeType' | 'batchId' | 'subBatchId'>
>;

export interface AdminFactoryRouteStop {
  id: string;
  factoryRouteId: string;
  title: string;
  description: string | null;
  visitorInstructions: string | null;
  estimatedDurationMinutes: number | null;
  imageMediaId: string | null;
  mapCoordX: string | null;
  mapCoordY: string | null;
  displayOrder: number;
}

export interface AdminFactoryRoute {
  id: string;
  scopeType: ContentScope;
  batchId: string | null;
  subBatchId: string | null;
  title: string;
  description: string | null;
  mapMediaId: string | null;
  safetyNotice: string | null;
  isVerified: boolean;
  displayOrder: number;
  status: PublishStatus;
  isPlaceholder: boolean;
  stops?: AdminFactoryRouteStop[];
}

export interface CreateFactoryRoutePayload {
  scopeType: ContentScope;
  batchId?: string | null;
  subBatchId?: string | null;
  title: string;
  description?: string | null;
  mapMediaId?: string | null;
  safetyNotice?: string | null;
  isVerified?: boolean;
  displayOrder?: number;
  isPlaceholder?: boolean;
}

export type UpdateFactoryRoutePayload = Partial<
  Omit<CreateFactoryRoutePayload, 'scopeType' | 'batchId' | 'subBatchId'>
>;

export interface CreateFactoryRouteStopPayload {
  title: string;
  description?: string | null;
  visitorInstructions?: string | null;
  estimatedDurationMinutes?: number | null;
  imageMediaId?: string | null;
  mapCoordX?: string | null;
  mapCoordY?: string | null;
  displayOrder?: number;
}

export type UpdateFactoryRouteStopPayload = Partial<CreateFactoryRouteStopPayload>;

export interface AdminPreparationItem {
  id: string;
  scopeType: ContentScope;
  batchId: string | null;
  subBatchId: string | null;
  title: string;
  explanation: string | null;
  category: PreparationCategory;
  isMandatory: boolean;
  displayOrder: number;
  status: PublishStatus;
  isPlaceholder: boolean;
}

export interface CreatePreparationPayload {
  scopeType: ContentScope;
  batchId?: string | null;
  subBatchId?: string | null;
  title: string;
  explanation?: string | null;
  category?: PreparationCategory;
  isMandatory?: boolean;
  displayOrder?: number;
  isPlaceholder?: boolean;
}

export type UpdatePreparationPayload = Partial<
  Omit<CreatePreparationPayload, 'scopeType' | 'batchId' | 'subBatchId'>
>;

export interface AdminInformationPage {
  id: string;
  scopeType: ContentScope;
  batchId: string | null;
  subBatchId: string | null;
  slug: string;
  category: InformationCategory;
  title: string;
  bodyMarkdown: string;
  displayOrder: number;
  status: PublishStatus;
  isPlaceholder: boolean;
}

export interface CreateInformationPagePayload {
  scopeType: ContentScope;
  batchId?: string | null;
  subBatchId?: string | null;
  slug: string;
  category?: InformationCategory;
  title: string;
  bodyMarkdown: string;
  displayOrder?: number;
  isPlaceholder?: boolean;
}

export type UpdateInformationPagePayload = Partial<
  Omit<CreateInformationPagePayload, 'scopeType' | 'batchId' | 'subBatchId'>
>;

export interface AdminParkingInfo {
  id: string;
  scopeType: ContentScope;
  batchId: string | null;
  subBatchId: string | null;
  title: string;
  description: string | null;
  entryGate: string | null;
  arrivalGuidance: string | null;
  notes: string | null;
  mapMediaId: string | null;
  displayOrder: number;
  status: PublishStatus;
  isPlaceholder: boolean;
}

export interface CreateParkingPayload {
  scopeType: ContentScope;
  batchId?: string | null;
  subBatchId?: string | null;
  title: string;
  description?: string | null;
  entryGate?: string | null;
  arrivalGuidance?: string | null;
  notes?: string | null;
  mapMediaId?: string | null;
  displayOrder?: number;
  isPlaceholder?: boolean;
}

export type UpdateParkingPayload = Partial<
  Omit<CreateParkingPayload, 'scopeType' | 'batchId' | 'subBatchId'>
>;

export interface AdminActivity {
  id: string;
  scopeType: ContentScope;
  batchId: string | null;
  subBatchId: string | null;
  title: string;
  description: string | null;
  scheduleText: string | null;
  location: string | null;
  targetAudience: string | null;
  imageMediaId: string | null;
  linkedAgendaItemId: string | null;
  displayOrder: number;
  status: PublishStatus;
  isPlaceholder: boolean;
}

export interface CreateActivityPayload {
  scopeType: ContentScope;
  batchId?: string | null;
  subBatchId?: string | null;
  title: string;
  description?: string | null;
  scheduleText?: string | null;
  location?: string | null;
  targetAudience?: string | null;
  imageMediaId?: string | null;
  linkedAgendaItemId?: string | null;
  displayOrder?: number;
  isPlaceholder?: boolean;
}

export type UpdateActivityPayload = Partial<
  Omit<CreateActivityPayload, 'scopeType' | 'batchId' | 'subBatchId'>
>;

export interface AdminEmergencyContact {
  id: string;
  scopeType: ContentScope;
  batchId: string | null;
  subBatchId: string | null;
  label: string;
  contactType: EmergencyContactType;
  phoneNumber: string;
  instructions: string | null;
  isVerified: boolean;
  displayOrder: number;
  status: PublishStatus;
  isPlaceholder: boolean;
}

export interface CreateEmergencyContactPayload {
  scopeType: ContentScope;
  batchId?: string | null;
  subBatchId?: string | null;
  label: string;
  contactType?: EmergencyContactType;
  phoneNumber: string;
  instructions?: string | null;
  isVerified?: boolean;
  displayOrder?: number;
  isPlaceholder?: boolean;
}

export type UpdateEmergencyContactPayload = Partial<
  Omit<CreateEmergencyContactPayload, 'scopeType' | 'batchId' | 'subBatchId'>
>;

export interface AdminAnnouncement {
  id: string;
  scopeType: AnnouncementScope;
  batchId: string | null;
  subBatchId: string | null;
  targetParticipantId: string | null;
  title: string;
  message: string;
  priority: AnnouncementPriority;
  isPinned: boolean;
  publishAt: string | null;
  expireAt: string | null;
  attachmentMediaId: string | null;
  displayOrder: number;
  status: PublishStatus;
}

export interface CreateAnnouncementPayload {
  scopeType: AnnouncementScope;
  batchId?: string | null;
  subBatchId?: string | null;
  targetParticipantId?: string | null;
  title: string;
  message: string;
  priority?: AnnouncementPriority;
  isPinned?: boolean;
  publishAt?: string | null;
  expireAt?: string | null;
  attachmentMediaId?: string | null;
  displayOrder?: number;
}

export type UpdateAnnouncementPayload = Partial<
  Omit<
    CreateAnnouncementPayload,
    'scopeType' | 'batchId' | 'subBatchId' | 'targetParticipantId'
  >
>;

export interface AdminMediaAsset {
  id: string;
  storageKey: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  publicUrl: string;
  altText: string | null;
  scopeType: ContentScope;
  batchId: string | null;
  subBatchId: string | null;
  uploadedBy: string | null;
  createdAt: string;
}

export interface PlatformSetting {
  settingKey: string;
  valueJson: Record<string, unknown>;
  updatedAt: string;
  updatedBy: string | null;
}

export interface AuditLogEntry {
  id: string;
  actorUserId: string | null;
  actorRole: string | null;
  action: string;
  entityType: string;
  entityId: string;
  changeSummary: Record<string, unknown> | null;
  ipAddress: string | null;
  createdAt: string;
}
