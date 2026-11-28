import { PublishStatus } from '../../core/models/domain.models';
import { BadgeStatusKind } from '../../shared/components/status-badge/status-badge.component';

const PUBLISH_BADGE_MAP: Record<PublishStatus, BadgeStatusKind> = {
  [PublishStatus.DRAFT]: 'Draft',
  [PublishStatus.PUBLISHED]: 'Published',
  [PublishStatus.ARCHIVED]: 'Archived',
};

export function publishStatusBadge(status: PublishStatus): BadgeStatusKind {
  return PUBLISH_BADGE_MAP[status] ?? 'Draft';
}

export function nullIfBlank(value: string | null | undefined): string | null {
  if (value === null || value === undefined) return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
