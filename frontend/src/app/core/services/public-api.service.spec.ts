import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { PublicApiService } from './public-api.service';

describe('PublicApiService', () => {
  let service: PublicApiService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        PublicApiService,
      ],
    });
    service = TestBed.inject(PublicApiService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('requests /public/home and scoped sub-batch endpoints', () => {
    service.getHome().subscribe();
    const homeReq = httpMock.expectOne(`${environment.apiBaseUrl}/public/home`);
    expect(homeReq.request.method).toBe('GET');
    homeReq.flush({
      mySubBatch: null,
      activeBatches: [],
      activeSubBatches: [],
      announcements: [],
      hasActiveEvents: false,
      emptyState: { title: 'Kosong', message: 'Belum ada' },
      defaultTimezone: 'Asia/Jakarta',
    });

    service.getSubBatchFactoryRoute('sb-1').subscribe();
    const routeReq = httpMock.expectOne(
      `${environment.apiBaseUrl}/public/sub-batches/sb-1/factory-route`,
    );
    expect(routeReq.request.method).toBe('GET');
    routeReq.flush({
      subBatchId: 'sb-1',
      batchId: 'b-1',
      resolvedFrom: null,
      isInherited: false,
      isOverridden: false,
      route: null,
      mapUrl: null,
      mapPlaceholder: null,
    });
  });

  it('resolves relative /uploads media URLs against backend origin in dev mode', () => {
    const resolved = service.resolveMediaUrl('/uploads/routes/map.png');
    expect(resolved).toContain('/uploads/routes/map.png');
    expect(service.resolveMediaUrl('https://cdn.example.com/a.png')).toBe(
      'https://cdn.example.com/a.png',
    );
    expect(service.resolveMediaUrl(null)).toBeNull();
  });
});
