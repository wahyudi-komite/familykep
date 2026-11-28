import { ContentScope, PublishStatus } from './domain.models';

export type BatchDateStatusLabel = 'Upcoming' | 'Ongoing' | 'Previous' | 'Archived';

export type PreparationCategory =
  | 'DOCUMENTS'
  | 'DRESS_CODE'
  | 'ARRIVAL'
  | 'PERSONAL_ITEMS'
  | 'OTHER';

export type InformationCategory =
  | 'OVERVIEW'
  | 'VISITOR_RULES'
  | 'DRESS_CODE'
  | 'ACCESSIBILITY'
  | 'FOOD_BEVERAGE'
  | 'FACILITIES'
  | 'FAQ'
  | 'CONTACT';

export type EmergencyContactType = 'EMERGENCY' | 'GENERAL';

export type AnnouncementPriority = 'NORMAL' | 'HIGH' | 'URGENT';

export interface ParticipantLoginRequest {
  participantCode: string;
  pin: string;
}

export interface MyAssignmentView {
  assignmentId: string;
  assignedAt: string;
  batch: {
    id: string;
    code: string;
    name: string;
    status: PublishStatus;
  };
  subBatch: {
    id: string;
    code: string;
    name: string;
    description: string | null;
    eventConcept: string | null;
    eventDate: string | null;
    startTime: string | null;
    endTime: string | null;
    venue: string | null;
    status: PublishStatus;
    isActive: boolean;
  };
}

export interface MyParticipantProfile {
  id: string;
  participantCode: string;
  fullName: string;
  email: string | null;
  department: string | null;
  status: 'ACTIVE' | 'INACTIVE';
  lastLoginAt: string | null;
}

export interface MyAssignmentResponse {
  assignment: MyAssignmentView | null;
}

export interface PublicSubBatchSummary {
  id: string;
  batchId: string;
  batchCode: string;
  batchName: string;
  code: string;
  name: string;
  description: string | null;
  eventConcept: string | null;
  eventDate: string | null;
  startTime: string | null;
  endTime: string | null;
  venue: string | null;
  status: PublishStatus;
  isActive: boolean;
  displayOrder: number;
}

export interface PublicBatchView {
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
  isPublicArchive: boolean;
  dateStatusLabel: BatchDateStatusLabel;
  subBatches: PublicSubBatchSummary[];
}

export interface PublicAnnouncement {
  id: string;
  scopeType: ContentScope;
  batchId: string | null;
  subBatchId: string | null;
  title: string;
  message: string;
  priority: AnnouncementPriority;
  isPinned: boolean;
  publishAt: string | null;
  expireAt: string | null;
  attachmentMediaId: string | null;
  status: PublishStatus;
}

export interface PublicHomeResponse {
  mySubBatch: MyAssignmentView | null;
  activeBatches: PublicBatchView[];
  activeSubBatches: PublicSubBatchSummary[];
  announcements: PublicAnnouncement[];
  hasActiveEvents: boolean;
  emptyState: {
    title: string;
    message: string;
  };
  defaultTimezone: string;
}

export interface ScopedResolution<T> {
  subBatchId: string;
  batchId: string;
  resolvedFrom: ContentScope | null;
  isInherited: boolean;
  isOverridden: boolean;
  items: T[];
}

export interface AgendaItemView {
  id: string;
  scopeType: ContentScope;
  title: string;
  description: string | null;
  startTime: string;
  endTime: string;
  location: string | null;
  phaseCategory: string | null;
  iconOrMediaId: string | null;
  displayOrder: number;
  isPlaceholder: boolean;
}

export interface FactoryRouteStopView {
  id: string;
  title: string;
  description: string | null;
  visitorInstructions: string | null;
  estimatedDurationMinutes: number | null;
  imageMediaId: string | null;
  imageUrl: string | null;
  mapCoordX: string | number | null;
  mapCoordY: string | number | null;
  displayOrder: number;
}

export interface FactoryRouteView {
  id: string;
  scopeType: ContentScope;
  title: string;
  description: string | null;
  mapMediaId: string | null;
  safetyNotice: string | null;
  isVerified: boolean;
  isPlaceholder: boolean;
  stops: FactoryRouteStopView[];
}

export interface PublicFactoryRouteResponse {
  subBatchId: string;
  batchId: string;
  resolvedFrom: ContentScope | null;
  isInherited: boolean;
  isOverridden: boolean;
  route: FactoryRouteView | null;
  mapUrl: string | null;
  mapPlaceholder: string | null;
}

export interface PreparationItemView {
  id: string;
  scopeType: ContentScope;
  title: string;
  explanation: string | null;
  category: PreparationCategory;
  isMandatory: boolean;
  displayOrder: number;
  isPlaceholder: boolean;
}

export interface InformationPageView {
  id: string;
  scopeType: ContentScope;
  slug: string;
  category: InformationCategory;
  title: string;
  bodyMarkdown: string;
  displayOrder: number;
  isPlaceholder: boolean;
}

export interface ParkingInformationView {
  id: string;
  scopeType: ContentScope;
  title: string;
  description: string | null;
  entryGate: string | null;
  arrivalGuidance: string | null;
  notes: string | null;
  mapMediaId: string | null;
  mapUrl: string | null;
  isPlaceholder: boolean;
}

export interface PublicParkingResponse extends ScopedResolution<ParkingInformationView> {
  placeholderNotice: string | null;
}

export interface ActivityView {
  id: string;
  scopeType: ContentScope;
  title: string;
  description: string | null;
  scheduleText: string | null;
  location: string | null;
  targetAudience: string | null;
  imageMediaId: string | null;
  imageUrl: string | null;
  linkedAgendaItemId: string | null;
  displayOrder: number;
  isPlaceholder: boolean;
}

export interface EmergencyContactView {
  id: string;
  scopeType: ContentScope;
  label: string;
  contactType: EmergencyContactType;
  phoneNumber: string;
  instructions: string | null;
  isVerified: boolean;
  isPlaceholder: boolean;
  displayOrder: number;
}

export interface PublicEmergencyContactsResponse
  extends ScopedResolution<EmergencyContactView> {
  officialNotice: string;
  placeholderNotice: string | null;
}
