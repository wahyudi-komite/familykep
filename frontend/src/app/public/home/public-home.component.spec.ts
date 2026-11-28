import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { environment } from '../../../environments/environment';
import { PublishStatus } from '../../core/models/domain.models';
import { PublicHomeComponent } from './public-home.component';

describe('PublicHomeComponent', () => {
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [PublicHomeComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
      ],
    }).compileComponents();
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  it('renders My Sub-batch distinctly alongside multiple simultaneous Active Events', () => {
    const fixture = TestBed.createComponent(PublicHomeComponent);
    fixture.detectChanges();

    const req = httpMock.expectOne(`${environment.apiBaseUrl}/public/home`);
    req.flush({
      mySubBatch: {
        assignmentId: 'a-1',
        assignedAt: '2026-11-28T00:00:00Z',
        batch: {
          id: 'b-1',
          code: 'B1',
          name: 'Batch 1',
          status: PublishStatus.PUBLISHED,
        },
        subBatch: {
          id: 'sb-1a',
          code: '1A',
          name: 'Sub-batch 1A Pagi',
          description: null,
          eventConcept: 'Safety & Tour',
          eventDate: '2026-12-05',
          startTime: '08:00',
          endTime: '12:00',
          venue: 'Plant Karawang',
          status: PublishStatus.PUBLISHED,
          isActive: true,
        },
      },
      activeBatches: [],
      activeSubBatches: [
        {
          id: 'sb-1a',
          batchId: 'b-1',
          batchCode: 'B1',
          batchName: 'Batch 1',
          code: '1A',
          name: 'Sub-batch 1A Pagi',
          description: null,
          eventConcept: 'Concept A',
          eventDate: '2026-12-05',
          startTime: '08:00',
          endTime: '12:00',
          venue: 'Plant Karawang',
          status: PublishStatus.PUBLISHED,
          isActive: true,
          displayOrder: 1,
        },
        {
          id: 'sb-1b',
          batchId: 'b-1',
          batchCode: 'B1',
          batchName: 'Batch 1',
          code: '1B',
          name: 'Sub-batch 1B Siang',
          description: null,
          eventConcept: 'Concept B',
          eventDate: '2026-12-06',
          startTime: '13:00',
          endTime: '16:30',
          venue: 'Plant Sunter',
          status: PublishStatus.PUBLISHED,
          isActive: true,
          displayOrder: 2,
        },
      ],
      announcements: [],
      hasActiveEvents: true,
      emptyState: { title: 'Tidak ada', message: 'Kosong' },
      defaultTimezone: 'Asia/Jakarta',
    });
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('My Sub-batch');
    expect(text).toContain('Active Events');
    expect(text).toContain('Sub-batch 1A Pagi');
    expect(text).toContain('Sub-batch 1B Siang');
  });

  it('renders empty state with All Batches CTA when no events are active', () => {
    const fixture = TestBed.createComponent(PublicHomeComponent);
    fixture.detectChanges();

    const req = httpMock.expectOne(`${environment.apiBaseUrl}/public/home`);
    req.flush({
      mySubBatch: null,
      activeBatches: [],
      activeSubBatches: [],
      announcements: [],
      hasActiveEvents: false,
      emptyState: {
        title: 'Belum ada event aktif',
        message: 'Silakan lihat seluruh batch pada All Batches.',
      },
      defaultTimezone: 'Asia/Jakarta',
    });
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Belum ada event aktif');
    expect(text).toContain('All Batches');
  });
});
