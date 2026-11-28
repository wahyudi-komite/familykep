import { BadRequestException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { ContentScope, PublishStatus } from '../common/enums/domain.enums.js';
import {
  ContentResolutionService,
  type ScopedContentItem,
} from './content-resolution.service.js';

describe('ContentResolutionService', () => {
  const service = new ContentResolutionService();

  const items: ScopedContentItem[] = [
    {
      id: 'global-1',
      scopeType: ContentScope.GLOBAL,
      batchId: null,
      subBatchId: null,
      status: PublishStatus.PUBLISHED,
      displayOrder: 1,
    },
    {
      id: 'batch-1-default',
      scopeType: ContentScope.BATCH,
      batchId: 'batch-1',
      subBatchId: null,
      status: PublishStatus.PUBLISHED,
      displayOrder: 1,
    },
    {
      id: 'sub-1a-override',
      scopeType: ContentScope.SUB_BATCH,
      batchId: 'batch-1',
      subBatchId: 'sub-1a',
      status: PublishStatus.PUBLISHED,
      displayOrder: 1,
    },
    {
      id: 'sub-1a-draft',
      scopeType: ContentScope.SUB_BATCH,
      batchId: 'batch-1',
      subBatchId: 'sub-1a',
      status: PublishStatus.DRAFT,
      displayOrder: 2,
    },
    {
      id: 'sub-1b-only',
      scopeType: ContentScope.SUB_BATCH,
      batchId: 'batch-1',
      subBatchId: 'sub-1b',
      status: PublishStatus.PUBLISHED,
      displayOrder: 1,
    },
  ];

  it('resolves Sub-batch override first and hides Draft items (AC-14, AC-19)', () => {
    const res = service.resolveCollection(items, {
      batchId: 'batch-1',
      subBatchId: 'sub-1a',
    });

    expect(res.resolvedFrom).toBe(ContentScope.SUB_BATCH);
    expect(res.isOverridden).toBe(true);
    expect(res.isInherited).toBe(false);
    expect(res.items.map((i) => i.id)).toEqual(['sub-1a-override']);
  });

  it('falls back to parent Batch default when sub-batch has no override, never to sibling sub-batch (AC-19, AC-20)', () => {
    const res = service.resolveCollection(items, {
      batchId: 'batch-1',
      subBatchId: 'sub-1c',
    });

    expect(res.resolvedFrom).toBe(ContentScope.BATCH);
    expect(res.isInherited).toBe(true);
    expect(res.isOverridden).toBe(false);
    expect(res.items.map((i) => i.id)).toEqual(['batch-1-default']);
  });

  it('never inherits Batch 1 content into Batch 2; falls back only to Global (AC-21)', () => {
    const res = service.resolveCollection(items, {
      batchId: 'batch-2',
      subBatchId: 'sub-2a',
    });

    expect(res.resolvedFrom).toBe(ContentScope.GLOBAL);
    expect(res.items.map((i) => i.id)).toEqual(['global-1']);
  });

  it('returns NONE when fallback is disabled and batch has no content', () => {
    const res = service.resolveCollection(items, {
      batchId: 'batch-2',
      subBatchId: 'sub-2a',
      allowGlobalFallback: false,
    });

    expect(res.resolvedFrom).toBe('NONE');
    expect(res.items).toEqual([]);
  });

  it('merges active announcements for exact sub-batch + parent batch + global, excluding siblings & expired', () => {
    const now = new Date('2026-11-28T10:00:00Z');
    const announcements: ScopedContentItem[] = [
      ...items,
      {
        id: 'ann-expired',
        scopeType: ContentScope.GLOBAL,
        batchId: null,
        subBatchId: null,
        status: PublishStatus.PUBLISHED,
        expireAt: new Date('2026-11-28T09:00:00Z'),
      },
      {
        id: 'ann-future',
        scopeType: ContentScope.BATCH,
        batchId: 'batch-1',
        subBatchId: null,
        status: PublishStatus.PUBLISHED,
        publishAt: new Date('2026-11-28T12:00:00Z'),
      },
    ];

    const resolved = service.resolveAnnouncements(
      announcements,
      { batchId: 'batch-1', subBatchId: 'sub-1a' },
      now,
    );

    expect(resolved.map((i) => i.id)).toEqual([
      'global-1',
      'batch-1-default',
      'sub-1a-override',
    ]);
  });

  it('validates scope ownership strictly', () => {
    expect(() =>
      service.validateScopeOwnership(ContentScope.GLOBAL, 'batch-1', null),
    ).toThrow(BadRequestException);
    expect(() =>
      service.validateScopeOwnership(ContentScope.BATCH, null, null),
    ).toThrow(BadRequestException);
    expect(() =>
      service.validateScopeOwnership(
        ContentScope.SUB_BATCH,
        'batch-1',
        'sub-2a',
        'batch-2',
      ),
    ).toThrow(BadRequestException);
  });
});
