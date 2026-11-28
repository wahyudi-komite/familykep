import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { environment } from '../../../environments/environment';
import { ContentScope, PublishStatus } from '../../core/models/domain.models';
import { SubBatchDetailComponent } from './sub-batch-detail.component';

describe('SubBatchDetailComponent', () => {
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [SubBatchDetailComponent],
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

  function flushSubBatchRequests(subBatchId = 'sb-1'): void {
    httpMock
      .expectOne(`${environment.apiBaseUrl}/public/sub-batches/${subBatchId}`)
      .flush({
        id: subBatchId,
        batchId: 'b-1',
        batchCode: 'B1',
        batchName: 'Batch 1',
        code: '1A',
        name: 'Sub-batch 1A',
        description: 'Deskripsi sesi 1A',
        eventConcept: 'Konsep 1A',
        eventDate: '2026-12-05',
        startTime: '08:00:00',
        endTime: '12:00:00',
        venue: 'Plant Karawang',
        status: PublishStatus.PUBLISHED,
        isActive: true,
        displayOrder: 1,
      });

    httpMock
      .expectOne(`${environment.apiBaseUrl}/public/sub-batches/${subBatchId}/agenda`)
      .flush({
        subBatchId,
        batchId: 'b-1',
        resolvedFrom: ContentScope.SUB_BATCH,
        isInherited: false,
        isOverridden: true,
        items: [
          {
            id: 'ag-1',
            scopeType: ContentScope.SUB_BATCH,
            title: 'Registrasi Keluarga',
            description: 'Check-in peserta',
            startTime: '08:00:00',
            endTime: '08:30:00',
            location: 'Lobby Utama',
            phaseCategory: 'Registrasi',
            iconOrMediaId: null,
            displayOrder: 1,
            isPlaceholder: false,
          },
        ],
      });

    httpMock
      .expectOne(
        `${environment.apiBaseUrl}/public/sub-batches/${subBatchId}/factory-route`,
      )
      .flush({
        subBatchId,
        batchId: 'b-1',
        resolvedFrom: ContentScope.SUB_BATCH,
        isInherited: false,
        isOverridden: true,
        route: {
          id: 'fr-1',
          scopeType: ContentScope.SUB_BATCH,
          title: 'Rute Tour Stamping & Assembly',
          description: 'Mengikuti jalur aman hijau',
          mapMediaId: null,
          safetyNotice: 'Wajib menggunakan sepatu tertutup.',
          isVerified: false,
          isPlaceholder: true,
          stops: [
            {
              id: 'st-1',
              title: 'Stop 1: Welding Line',
              description: 'Pengamatan area robotik',
              visitorInstructions: 'Tetap di dalam garis kuning',
              estimatedDurationMinutes: 20,
              imageMediaId: null,
              imageUrl: null,
              mapCoordX: null,
              mapCoordY: null,
              displayOrder: 1,
            },
          ],
        },
        mapUrl: null,
        mapPlaceholder: '[Menunggu konfirmasi peta resmi ADM]',
      });

    httpMock
      .expectOne(`${environment.apiBaseUrl}/public/sub-batches/${subBatchId}/checklist`)
      .flush({
        subBatchId,
        batchId: 'b-1',
        resolvedFrom: null,
        isInherited: false,
        isOverridden: false,
        items: [],
      });

    httpMock
      .expectOne(`${environment.apiBaseUrl}/public/sub-batches/${subBatchId}/parking`)
      .flush({
        subBatchId,
        batchId: 'b-1',
        resolvedFrom: null,
        isInherited: false,
        isOverridden: false,
        items: [],
        placeholderNotice: null,
      });

    httpMock
      .expectOne(`${environment.apiBaseUrl}/public/sub-batches/${subBatchId}/activities`)
      .flush({
        subBatchId,
        batchId: 'b-1',
        resolvedFrom: null,
        isInherited: false,
        isOverridden: false,
        items: [],
      });

    httpMock
      .expectOne(
        `${environment.apiBaseUrl}/public/sub-batches/${subBatchId}/information`,
      )
      .flush({
        subBatchId,
        batchId: 'b-1',
        resolvedFrom: null,
        isInherited: false,
        isOverridden: false,
        items: [],
      });

    httpMock
      .expectOne(
        `${environment.apiBaseUrl}/public/sub-batches/${subBatchId}/emergency-contacts`,
      )
      .flush({
        subBatchId,
        batchId: 'b-1',
        resolvedFrom: ContentScope.SUB_BATCH,
        isInherited: false,
        isOverridden: false,
        items: [
          {
            id: 'ec-1',
            scopeType: ContentScope.SUB_BATCH,
            label: 'Posko Medis ADM',
            contactType: 'EMERGENCY',
            phoneNumber: '021-555-0199',
            instructions: 'Hubungi segera untuk bantuan medis',
            isVerified: true,
            isPlaceholder: false,
            displayOrder: 1,
          },
        ],
        officialNotice: 'Gunakan hanya kontak resmi.',
        placeholderNotice: null,
      });

    httpMock
      .expectOne(
        `${environment.apiBaseUrl}/public/sub-batches/${subBatchId}/announcements`,
      )
      .flush([]);
  }

  it('loads sub-batch tabs including placeholder notice for route and tel: emergency link', () => {
    const fixture = TestBed.createComponent(SubBatchDetailComponent);
    fixture.componentRef.setInput('subBatchId', 'sb-1');
    fixture.detectChanges();

    flushSubBatchRequests('sb-1');
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('Registrasi Keluarga');

    // Switch to Factory Visit Route tab
    const routeTabBtn = Array.from(el.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Factory Visit Route'),
    );
    routeTabBtn?.click();
    fixture.detectChanges();

    expect(el.textContent).toContain('[Menunggu konfirmasi panitia]');
    expect(el.textContent).toContain('Stop 1: Welding Line');

    // Switch to Emergency Contacts tab
    const emergencyTabBtn = Array.from(el.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Emergency Contacts'),
    );
    emergencyTabBtn?.click();
    fixture.detectChanges();

    const telAnchor = el.querySelector('a[href="tel:0215550199"]');
    expect(telAnchor).not.toBeNull();
    expect(el.textContent).toContain('Posko Medis ADM');
  });
});
