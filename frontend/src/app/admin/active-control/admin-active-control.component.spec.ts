import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { PublishStatus } from '../../core/models/domain.models';
import { AdminActiveControlComponent } from './admin-active-control.component';

describe('AdminActiveControlComponent', () => {
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AdminActiveControlComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('toggles individual sub-batch Active state independently of other sessions', () => {
    const fixture = TestBed.createComponent(AdminActiveControlComponent);
    fixture.detectChanges();

    httpMock
      .expectOne(`${environment.apiBaseUrl}/admin/batches?limit=100`)
      .flush({
        items: [
          {
            id: 'b-1',
            code: 'B1',
            name: 'Batch 1',
            description: null,
            eventConcept: null,
            coverMediaId: null,
            dateStart: '2026-12-05',
            dateEnd: '2026-12-06',
            timezone: 'Asia/Jakarta',
            status: PublishStatus.PUBLISHED,
            isActive: true,
            showInActiveHome: true,
            isPublicArchive: false,
            activeChangedAt: null,
            createdAt: '2026-11-28T00:00:00Z',
            updatedAt: '2026-11-28T00:00:00Z',
          },
        ],
        meta: { page: 1, limit: 100, totalItems: 1, totalPages: 1 },
      });

    httpMock
      .expectOne(`${environment.apiBaseUrl}/admin/sub-batches?limit=100`)
      .flush({
        items: [
          {
            id: 'sb-1a',
            batchId: 'b-1',
            code: '1A',
            name: 'Sub-batch 1A Pagi',
            description: null,
            eventConceptOverride: null,
            eventDate: '2026-12-05',
            startTime: '08:00',
            endTime: '12:00',
            venue: 'Karawang',
            capacity: 100,
            status: PublishStatus.PUBLISHED,
            isActive: false,
            showInActiveHome: false,
            displayOrder: 1,
            activeChangedAt: null,
            createdAt: '2026-11-28T00:00:00Z',
            updatedAt: '2026-11-28T00:00:00Z',
          },
        ],
        meta: { page: 1, limit: 100, totalItems: 1, totalPages: 1 },
      });

    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('Sub-batch 1A Pagi');

    const activateSubBtn = Array.from(el.querySelectorAll('button')).find(
      (b) => b.textContent?.trim() === 'Aktifkan',
    );
    activateSubBtn?.click();

    const patchReq = httpMock.expectOne(
      `${environment.apiBaseUrl}/admin/sub-batches/sb-1a/active`,
    );
    expect(patchReq.request.method).toBe('PATCH');
    expect(patchReq.request.body).toEqual({
      isActive: true,
      showInActiveHome: true,
    });
    patchReq.flush({
      id: 'sb-1a',
      batchId: 'b-1',
      code: '1A',
      name: 'Sub-batch 1A Pagi',
      status: PublishStatus.PUBLISHED,
      isActive: true,
      showInActiveHome: true,
      displayOrder: 1,
    });
    fixture.detectChanges();

    expect(el.textContent).toContain('1 sesi/batch berstatus Published + Active');
  });
});
