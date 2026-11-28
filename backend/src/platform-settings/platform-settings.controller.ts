import { Body, Controller, Get, Param, Put } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { RoleCode } from '../common/enums/domain.enums.js';
import type { AuthenticatedUser } from '../common/interfaces/authenticated-user.interface.js';
import { UpsertPlatformSettingDto } from './dto/upsert-platform-setting.dto.js';
import { PlatformSettingsService } from './platform-settings.service.js';

@ApiTags('Admin - Platform Settings')
@ApiBearerAuth()
@Roles(RoleCode.SUPER_ADMIN)
@Controller('admin/settings')
export class PlatformSettingsController {
  constructor(private readonly settingsService: PlatformSettingsService) {}

  @Get()
  findAll() {
    return this.settingsService.getAll();
  }

  @Put(':key')
  upsert(
    @Param('key') key: string,
    @Body() dto: UpsertPlatformSettingDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.settingsService.upsertSetting(key, dto.valueJson, actor);
  }
}
