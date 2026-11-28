import { IsObject } from 'class-validator';

export class UpsertPlatformSettingDto {
  @IsObject()
  valueJson: Record<string, unknown>;
}
