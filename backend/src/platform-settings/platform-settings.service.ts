import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuditLogsService } from '../audit-logs/audit-logs.service.js';
import type { AuthenticatedUser } from '../common/interfaces/authenticated-user.interface.js';
import { PlatformSettingEntity } from './entities/platform-setting.entity.js';

@Injectable()
export class PlatformSettingsService {
  constructor(
    @InjectRepository(PlatformSettingEntity)
    private readonly settingRepository: Repository<PlatformSettingEntity>,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  getAll(): Promise<PlatformSettingEntity[]> {
    return this.settingRepository.find({ order: { settingKey: 'ASC' } });
  }

  getSetting(settingKey: string): Promise<PlatformSettingEntity | null> {
    return this.settingRepository.findOne({ where: { settingKey } });
  }

  async upsertSetting(
    settingKey: string,
    valueJson: Record<string, unknown>,
    actor: AuthenticatedUser,
  ): Promise<PlatformSettingEntity> {
    const existing = await this.settingRepository.findOne({
      where: { settingKey },
    });
    const entity = existing
      ? Object.assign(existing, { valueJson, updatedBy: actor.id })
      : this.settingRepository.create({
          settingKey,
          valueJson,
          updatedBy: actor.id,
        });

    const saved = await this.settingRepository.save(entity);
    await this.auditLogsService.record({
      actor,
      action: 'PLATFORM_SETTING_UPDATED',
      entityType: 'platform_setting',
      entityId: settingKey,
      changeSummary: { settingKey },
    });
    return saved;
  }
}
