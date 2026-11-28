import { BadRequestException, Injectable } from '@nestjs/common';
import { ContentScope, PublishStatus } from '../common/enums/domain.enums.js';

export interface ScopedContentItem {
  id: string;
  scopeType: ContentScope;
  batchId: string | null;
  subBatchId: string | null;
  status: PublishStatus;
  displayOrder?: number;
  publishAt?: Date | null;
  expireAt?: Date | null;
}

export interface ScopeResolutionContext {
  batchId: string;
  subBatchId?: string | null;
  allowBatchFallback?: boolean;
  allowGlobalFallback?: boolean;
  includeDrafts?: boolean;
}

export interface ResolvedContentResult<T extends ScopedContentItem> {
  items: T[];
  resolvedFrom: ContentScope | 'NONE';
  isInherited: boolean;
  isOverridden: boolean;
}

/**
 * Domain service implementing strict multi-batch / multi-sub-batch content resolution:
 * Sub-batch override -> Batch default -> Global default.
 * Never falls back to another sub-batch or another batch.
 */
@Injectable()
export class ContentResolutionService {
  resolveCollection<T extends ScopedContentItem>(
    items: T[],
    context: ScopeResolutionContext,
  ): ResolvedContentResult<T> {
    const allowBatchFallback = context.allowBatchFallback ?? true;
    const allowGlobalFallback = context.allowGlobalFallback ?? true;
    const includeDrafts = context.includeDrafts ?? false;

    const visibleItems = items.filter((item) =>
      includeDrafts
        ? item.status !== PublishStatus.ARCHIVED
        : item.status === PublishStatus.PUBLISHED,
    );

    if (context.subBatchId) {
      const subBatchItems = this.sortItems(
        visibleItems.filter(
          (item) =>
            item.scopeType === ContentScope.SUB_BATCH &&
            item.batchId === context.batchId &&
            item.subBatchId === context.subBatchId,
        ),
      );
      if (subBatchItems.length > 0) {
        return {
          items: subBatchItems,
          resolvedFrom: ContentScope.SUB_BATCH,
          isInherited: false,
          isOverridden: true,
        };
      }
    }

    if (allowBatchFallback) {
      const batchItems = this.sortItems(
        visibleItems.filter(
          (item) =>
            item.scopeType === ContentScope.BATCH &&
            item.batchId === context.batchId &&
            item.subBatchId === null,
        ),
      );
      if (batchItems.length > 0) {
        return {
          items: batchItems,
          resolvedFrom: ContentScope.BATCH,
          isInherited: Boolean(context.subBatchId),
          isOverridden: false,
        };
      }
    }

    if (allowGlobalFallback) {
      const globalItems = this.sortItems(
        visibleItems.filter(
          (item) =>
            item.scopeType === ContentScope.GLOBAL &&
            item.batchId === null &&
            item.subBatchId === null,
        ),
      );
      if (globalItems.length > 0) {
        return {
          items: globalItems,
          resolvedFrom: ContentScope.GLOBAL,
          isInherited: true,
          isOverridden: false,
        };
      }
    }

    return {
      items: [],
      resolvedFrom: 'NONE',
      isInherited: false,
      isOverridden: false,
    };
  }

  resolveSingle<T extends ScopedContentItem>(
    items: T[],
    context: ScopeResolutionContext,
  ): {
    item: T | null;
    resolvedFrom: ContentScope | 'NONE';
    isInherited: boolean;
    isOverridden: boolean;
  } {
    const result = this.resolveCollection(items, context);
    return {
      item: result.items[0] ?? null,
      resolvedFrom: result.resolvedFrom,
      isInherited: result.isInherited,
      isOverridden: result.isOverridden,
    };
  }

  /**
   * Announcements merge relevant scopes (Sub-batch + parent Batch + Global)
   * while strictly excluding any sibling sub-batch or other batch.
   */
  resolveAnnouncements<T extends ScopedContentItem>(
    items: T[],
    context: ScopeResolutionContext,
    now: Date = new Date(),
  ): T[] {
    const includeDrafts = context.includeDrafts ?? false;
    const filtered = items.filter((item) => {
      if (!includeDrafts && item.status !== PublishStatus.PUBLISHED) {
        return false;
      }
      if (includeDrafts && item.status === PublishStatus.ARCHIVED) {
        return false;
      }
      if (item.publishAt && item.publishAt.getTime() > now.getTime()) {
        return false;
      }
      if (item.expireAt && item.expireAt.getTime() <= now.getTime()) {
        return false;
      }

      if (
        item.scopeType === ContentScope.GLOBAL &&
        item.batchId === null &&
        item.subBatchId === null
      ) {
        return true;
      }
      if (
        item.scopeType === ContentScope.BATCH &&
        item.batchId === context.batchId &&
        item.subBatchId === null
      ) {
        return true;
      }
      if (
        context.subBatchId &&
        item.scopeType === ContentScope.SUB_BATCH &&
        item.batchId === context.batchId &&
        item.subBatchId === context.subBatchId
      ) {
        return true;
      }
      return false;
    });

    return this.sortItems(filtered);
  }

  validateScopeOwnership(
    scopeType: ContentScope,
    batchId: string | null | undefined,
    subBatchId: string | null | undefined,
    actualSubBatchParentId?: string | null,
  ): void {
    if (scopeType === ContentScope.GLOBAL) {
      if (batchId || subBatchId) {
        throw new BadRequestException(
          'GLOBAL scoped content must not specify batchId or subBatchId',
        );
      }
      return;
    }

    if (scopeType === ContentScope.BATCH) {
      if (!batchId || subBatchId) {
        throw new BadRequestException(
          'BATCH scoped content requires batchId and must not specify subBatchId',
        );
      }
      return;
    }

    if (scopeType === ContentScope.SUB_BATCH) {
      if (!batchId || !subBatchId) {
        throw new BadRequestException(
          'SUB_BATCH scoped content requires both batchId and subBatchId',
        );
      }
      if (actualSubBatchParentId !== undefined && actualSubBatchParentId !== batchId) {
        throw new BadRequestException(
          'Selected sub-batch does not belong to the selected batch',
        );
      }
    }
  }

  private sortItems<T extends ScopedContentItem>(items: T[]): T[] {
    return [...items].sort(
      (a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0),
    );
  }
}
