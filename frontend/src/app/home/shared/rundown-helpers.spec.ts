import { BatchItem } from '../../core/models/batch.models';
import { RundownItem } from '../../core/models/rundown.models';
import {
  getItemStatus,
  getRundownTimelineStatuses,
  suggestRundownSource,
} from './rundown-helpers';

describe('suggestRundownSource', () => {
  const batches: BatchItem[] = [
    { id: 1, code: 'BATCH-01-A', name: 'Batch 1A' } as BatchItem,
    { id: 2, code: 'BATCH-02-A', name: 'Batch 2A' } as BatchItem,
  ];

  it('suggests sibling batch with matching prefix', () => {
    expect(suggestRundownSource('BATCH-01-B', batches)).toBe(1);
    expect(suggestRundownSource('batch-02-b', batches)).toBe(2);
  });

  it('returns null when no prefix matches or code has no dash suffix', () => {
    expect(suggestRundownSource('BATCH-03-A', batches)).toBeNull();
    expect(suggestRundownSource('BATCH01', batches)).toBeNull();
  });
});

describe('getItemStatus & getRundownTimelineStatuses', () => {
  const items: RundownItem[] = [
    { id: 1, startTime: '08:00', endTime: '09:00' } as RundownItem,
    { id: 2, startTime: '09:00', endTime: '10:30' } as RundownItem,
    { id: 3, startTime: '10:30', endTime: '11:30' } as RundownItem,
    { id: 4, startTime: '11:30', endTime: '12:30' } as RundownItem,
  ];

  it('marks past, current, next, and upcoming accurately at boundary times', () => {
    const now = new Date('2026-12-08T09:00:00');
    expect(getItemStatus(items[0], now, '2026-12-08')).toBe('past');
    expect(getItemStatus(items[1], now, '2026-12-08')).toBe('current');
    expect(getRundownTimelineStatuses(items, now, '2026-12-08')).toEqual([
      'past',
      'current',
      'next',
      'upcoming',
    ]);
  });

  it('marks all items upcoming for future visit dates', () => {
    const now = new Date('2026-12-07T15:00:00');
    expect(getRundownTimelineStatuses(items, now, '2026-12-08')).toEqual([
      'next',
      'upcoming',
      'upcoming',
      'upcoming',
    ]);
  });
});
