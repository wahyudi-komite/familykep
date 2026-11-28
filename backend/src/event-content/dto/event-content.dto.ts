import { OmitType, PartialType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsDateString,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
} from 'class-validator';
import { PaginationQueryDto } from '../../common/dto/pagination.dto.js';
import {
  AnnouncementPriority,
  AnnouncementScope,
  ContentScope,
  EmergencyContactType,
  InformationCategory,
  PreparationCategory,
  PublishStatus,
} from '../../common/enums/domain.enums.js';

export class ScopedContentQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsEnum(ContentScope)
  scopeType?: ContentScope;

  @IsOptional()
  @IsUUID()
  batchId?: string;

  @IsOptional()
  @IsUUID()
  subBatchId?: string;

  @IsOptional()
  @IsEnum(PublishStatus)
  status?: PublishStatus;
}

export class CreatePreparationItemDto {
  @IsEnum(ContentScope)
  scopeType: ContentScope;

  @IsOptional()
  @IsUUID()
  batchId?: string | null;

  @IsOptional()
  @IsUUID()
  subBatchId?: string | null;

  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  title: string;

  @IsOptional()
  @IsString()
  explanation?: string | null;

  @IsOptional()
  @IsEnum(PreparationCategory)
  category?: PreparationCategory = PreparationCategory.OTHER;

  @IsOptional()
  @IsBoolean()
  isMandatory?: boolean = false;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  displayOrder?: number = 0;

  @IsOptional()
  @IsBoolean()
  isPlaceholder?: boolean = false;
}

export class UpdatePreparationItemDto extends PartialType(
  OmitType(CreatePreparationItemDto, ['scopeType', 'batchId', 'subBatchId'] as const),
) {}

export class CreateInformationPageDto {
  @IsEnum(ContentScope)
  scopeType: ContentScope;

  @IsOptional()
  @IsUUID()
  batchId?: string | null;

  @IsOptional()
  @IsUUID()
  subBatchId?: string | null;

  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  slug: string;

  @IsOptional()
  @IsEnum(InformationCategory)
  category?: InformationCategory = InformationCategory.OVERVIEW;

  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  title: string;

  @IsString()
  @IsNotEmpty()
  bodyMarkdown: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  displayOrder?: number = 0;

  @IsOptional()
  @IsBoolean()
  isPlaceholder?: boolean = false;
}

export class UpdateInformationPageDto extends PartialType(
  OmitType(CreateInformationPageDto, ['scopeType', 'batchId', 'subBatchId'] as const),
) {}

export class CreateParkingInfoDto {
  @IsEnum(ContentScope)
  scopeType: ContentScope;

  @IsOptional()
  @IsUUID()
  batchId?: string | null;

  @IsOptional()
  @IsUUID()
  subBatchId?: string | null;

  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  title: string;

  @IsOptional()
  @IsString()
  description?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(150)
  entryGate?: string | null;

  @IsOptional()
  @IsString()
  arrivalGuidance?: string | null;

  @IsOptional()
  @IsString()
  notes?: string | null;

  @IsOptional()
  @IsUUID()
  mapMediaId?: string | null;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  displayOrder?: number = 0;

  @IsOptional()
  @IsBoolean()
  isPlaceholder?: boolean = false;
}

export class UpdateParkingInfoDto extends PartialType(
  OmitType(CreateParkingInfoDto, ['scopeType', 'batchId', 'subBatchId'] as const),
) {}

export class CreateActivityDto {
  @IsEnum(ContentScope)
  scopeType: ContentScope;

  @IsOptional()
  @IsUUID()
  batchId?: string | null;

  @IsOptional()
  @IsUUID()
  subBatchId?: string | null;

  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  title: string;

  @IsOptional()
  @IsString()
  description?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  scheduleText?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  location?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  targetAudience?: string | null;

  @IsOptional()
  @IsUUID()
  imageMediaId?: string | null;

  @IsOptional()
  @IsUUID()
  linkedAgendaItemId?: string | null;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  displayOrder?: number = 0;

  @IsOptional()
  @IsBoolean()
  isPlaceholder?: boolean = false;
}

export class UpdateActivityDto extends PartialType(
  OmitType(CreateActivityDto, ['scopeType', 'batchId', 'subBatchId'] as const),
) {}

export class CreateEmergencyContactDto {
  @IsEnum(ContentScope)
  scopeType: ContentScope;

  @IsOptional()
  @IsUUID()
  batchId?: string | null;

  @IsOptional()
  @IsUUID()
  subBatchId?: string | null;

  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  label: string;

  @IsOptional()
  @IsEnum(EmergencyContactType)
  contactType?: EmergencyContactType = EmergencyContactType.EMERGENCY;

  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  phoneNumber: string;

  @IsOptional()
  @IsString()
  instructions?: string | null;

  @IsOptional()
  @IsBoolean()
  isVerified?: boolean = false;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  displayOrder?: number = 0;

  @IsOptional()
  @IsBoolean()
  isPlaceholder?: boolean = false;
}

export class UpdateEmergencyContactDto extends PartialType(
  OmitType(CreateEmergencyContactDto, ['scopeType', 'batchId', 'subBatchId'] as const),
) {}

export class CreateAnnouncementDto {
  @IsEnum(AnnouncementScope)
  scopeType: AnnouncementScope;

  @IsOptional()
  @IsUUID()
  batchId?: string | null;

  @IsOptional()
  @IsUUID()
  subBatchId?: string | null;

  @IsOptional()
  @IsUUID()
  targetParticipantId?: string | null;

  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  title: string;

  @IsString()
  @IsNotEmpty()
  message: string;

  @IsOptional()
  @IsEnum(AnnouncementPriority)
  priority?: AnnouncementPriority = AnnouncementPriority.NORMAL;

  @IsOptional()
  @IsBoolean()
  isPinned?: boolean = false;

  @IsOptional()
  @IsDateString()
  publishAt?: string | null;

  @IsOptional()
  @IsDateString()
  expireAt?: string | null;

  @IsOptional()
  @IsUUID()
  attachmentMediaId?: string | null;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  displayOrder?: number = 0;
}

export class UpdateAnnouncementDto extends PartialType(
  OmitType(CreateAnnouncementDto, [
    'scopeType',
    'batchId',
    'subBatchId',
    'targetParticipantId',
  ] as const),
) {}

export class AnnouncementQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsEnum(AnnouncementScope)
  scopeType?: AnnouncementScope;

  @IsOptional()
  @IsUUID()
  batchId?: string;

  @IsOptional()
  @IsUUID()
  subBatchId?: string;

  @IsOptional()
  @IsEnum(PublishStatus)
  status?: PublishStatus;
}
