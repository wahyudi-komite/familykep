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

export enum PreparationCategory {
  DOCUMENTS = 'DOCUMENTS',
  DRESS_CODE = 'DRESS_CODE',
  ARRIVAL = 'ARRIVAL',
  PERSONAL_ITEMS = 'PERSONAL_ITEMS',
  OTHER = 'OTHER',
}

export enum InformationCategory {
  OVERVIEW = 'OVERVIEW',
  VISITOR_RULES = 'VISITOR_RULES',
  DRESS_CODE = 'DRESS_CODE',
  ACCESSIBILITY = 'ACCESSIBILITY',
  FOOD_BEVERAGE = 'FOOD_BEVERAGE',
  FACILITIES = 'FACILITIES',
  FAQ = 'FAQ',
  CONTACT = 'CONTACT',
}

export enum EmergencyContactType {
  EMERGENCY = 'EMERGENCY',
  GENERAL = 'GENERAL',
}

export enum AnnouncementPriority {
  NORMAL = 'NORMAL',
  HIGH = 'HIGH',
  URGENT = 'URGENT',
}

export enum AnnouncementScope {
  GLOBAL = 'GLOBAL',
  BATCH = 'BATCH',
  SUB_BATCH = 'SUB_BATCH',
  PARTICIPANT = 'PARTICIPANT',
}
