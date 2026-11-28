import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { ContentScope, PublishStatus } from '../../core/models/domain.models';
import { AdminContentComponent } from './admin-content.component';

describe('AdminContentComponent', () => {
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [AdminContentComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  it('loads scoped agenda items and updates without sending forbidden scope keys on PATCH', async () => {
    const fixture = TestBed.createComponent(AdminContentComponent);
    fixture.componentRef.setInput('scopeType', ContentScope.SUB_BATCH);
    fixture.componentRef.setInput('batchId', 'b-1');
    fixture.componentRef.setInput('subBatchId', 'sb-1a');
    fixture.detectChanges();

    httpMock.expectOne(`${environment.apiBaseUrl}/admin/batches?limit=100`).flush({
      items: [{ id: 'b-1', code: 'B1', name: 'Batch 1', status: PublishStatus.PUBLISHED }],
      meta: { page: 1, limit: 100, totalItems: 1, totalPages: 1 },
    });
    httpMock.expectOne(`${environment.apiBaseUrl}/admin/sub-batches?limit=100`).flush({
      items: [{ id: 'sb-1a', batchId: 'b-1', code: '1A', name: 'Sub 1A' }],
      meta: { page: 1, limit: 100, totalItems: 1, totalPages: 1 },
    });
    httpMock.expectOne(`${environment.apiBaseUrl}/admin/media?limit=100`).flush({
      items: [],
      meta: { page: 1, limit: 100, totalItems: 0, totalPages: 1 },
    });

    httpMock
      .expectOne(
        `${environment.apiBaseUrl}/admin/agenda?limit=100&scopeType=SUB_BATCH&batchId=b-1&subBatchId=sb-1a`,
      )
      .flush({
        items: [
          {
            id: 'ag-1',
            scopeType: ContentScope.SUB_BATCH,
            batchId: 'b-1',
            subBatchId: 'sb-1a',
            title: 'Briefing Keselamatan',
            description: 'Penjelasan awal',
            startTime: '08:30:00',
            endTime: '09:00:00',
            location: 'Aula',
            phaseCategory: 'Opening',
            iconOrMediaId: null,
            displayOrder: 1,
            status: PublishStatus.DRAFT,
            isPlaceholder: false,
          },
        ],
        meta: { page: 1, limit: 100, totalItems: 1, totalPages: 1 },
      });

    fixture.detectChanges();
    await fixture.whenStable();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('Briefing Keselamatan');

    const editBtn = Array.from(el.querySelectorAll('button')).find(
      (b) => b.textContent?.trim() === 'Edit',
    );
    editBtn?.click();
    fixture.detectChanges();
    await fixture.whenStable();

    const submitBtn = el.querySelector('button[type="submit"]') as HTMLButtonElement;
    submitBtn.click();
    fixture.detectChanges();

    const patchReq = httpMock.expectOne(`${environment.apiBaseUrl}/admin/agenda/ag-1`);
    expect(patchReq.request.method).toBe('PATCH');
    expect('scopeType' in patchReq.request.body).toBe(false);
    expect('batchId' in patchReq.request.body).toBe(false);
    expect('subBatchId' in patchReq.request.body).toBe(false);
    patchReq.flush({ id: 'ag-1', title: 'Briefing Keselamatan' });

    httpMock
      .expectOne(
        `${environment.apiBaseUrl}/admin/agenda?limit=100&scopeType=SUB_BATCH&batchId=b-1&subBatchId=sb-1a`,
      )
      .flush({
        items: [],
        meta: { page: 1, limit: 100, totalItems: 0, totalPages: 1 },
      });
  });
});
