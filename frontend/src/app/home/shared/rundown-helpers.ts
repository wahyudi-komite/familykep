import { BatchItem } from '../../core/models/batch.models';
import { RundownItem } from '../../core/models/rundown.models';

export type RundownTimelineStatus = 'past' | 'current' | 'next' | 'upcoming';

/**
 * Extracts the base series prefix from a batch code (e.g. "BATCH-01-B" -> "BATCH-01").
 * Returns null if the code has no dash suffix.
 */
function extractSeriesPrefix(code: string): string | null {
  const normalized = code.trim().toUpperCase();
  const lastDash = normalized.lastIndexOf('-');
  if (lastDash <= 0) return null;
  return normalized.slice(0, lastDash);
}

/**
 * Suggests the best existing batch ID to copy rundown from based on shared
 * series prefix (e.g. BATCH-01-B -> BATCH-01-A). Returns null when none matches.
 */
export function suggestRundownSource(
  newCode: string,
  batches: readonly BatchItem[],
): number | null {
  const prefix = extractSeriesPrefix(newCode);
  if (!prefix) return null;

  const normalizedNew = newCode.trim().toUpperCase();
  const match = batches.find((b) => {
    const bCode = b.code.trim().toUpperCase();
    return bCode !== normalizedNew && bCode.startsWith(`${prefix}-`);
  });

  return match?.id ?? null;
}

/**
 * Computes timeline status (past, current, next, upcoming) for a single item
 * relative to the given current Date.
 */
export function getItemStatus(
  item: Pick<RundownItem, 'startTime' | 'endTime'>,
  now: Date,
  visitDate?: string,
): 'past' | 'current' | 'upcoming' {
  if (visitDate) {
    const todayStr = [
      now.getFullYear(),
      String(now.getMonth() + 1).padStart(2, '0'),
      String(now.getDate()).padStart(2, '0'),
    ].join('-');
    if (visitDate < todayStr) return 'past';
    if (visitDate > todayStr) return 'upcoming';
  }

  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const currentHHmm = `${hh}:${mm}`;

  if (currentHHmm >= item.endTime) return 'past';
  if (currentHHmm >= item.startTime && currentHHmm < item.endTime) {
    return 'current';
  }
  return 'upcoming';
}

/**
 * Computes statuses for an ordered rundown list, marking the first upcoming
 * item as 'next'.
 */
export function getRundownTimelineStatuses(
  items: readonly RundownItem[],
  now: Date,
  visitDate?: string,
): RundownTimelineStatus[] {
  let nextAssigned = false;
  return items.map((item) => {
    const base = getItemStatus(item, now, visitDate);
    if (base === 'upcoming' && !nextAssigned) {
      nextAssigned = true;
      return 'next';
    }
    return base;
  });
}
