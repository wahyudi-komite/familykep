import { IsEnum } from 'class-validator';
import { PublishStatus } from '../../common/enums/domain.enums.js';

export class UpdatePublishStatusDto {
  @IsEnum(PublishStatus)
  status: PublishStatus;
}
