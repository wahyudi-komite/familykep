export enum RoleCode {
  SUPER_ADMIN = 'SUPER_ADMIN',
  EVENT_ADMIN = 'EVENT_ADMIN',
  PARTICIPANT = 'PARTICIPANT',
}

export enum ContentScope {
  GLOBAL = 'GLOBAL',
  BATCH = 'BATCH',
  SUB_BATCH = 'SUB_BATCH',
}

export enum PublishStatus {
  DRAFT = 'DRAFT',
  PUBLISHED = 'PUBLISHED',
  ARCHIVED = 'ARCHIVED',
}

export enum ParticipantStatus {
  ACTIVE = 'ACTIVE',
  INACTIVE = 'INACTIVE',
}

export enum AssignmentStatus {
  ACTIVE = 'ACTIVE',
  REASSIGNED = 'REASSIGNED',
  CANCELLED = 'CANCELLED',
}
