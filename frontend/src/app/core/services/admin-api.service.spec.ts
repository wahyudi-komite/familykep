import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { ContentScope, PublishStatus } from '../models/domain.models';
import { AdminApiService } from './admin-api.service';

describe('AdminApiService', () => {
  let service: AdminApiService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), AdminApiService],
    });
    service = TestBed.inject(AdminApiService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('calls admin batches active toggle and agenda endpoints cleanly', () => {
    service
      .updateBatchActive('b-1', {
        isActive: true,
        showInActiveHome: true,
        subBatchMode: 'ALL',
      })
      .subscribe();

    const activeReq = httpMock.expectOne(
      `${environment.apiBaseUrl}/admin/batches/b-1/active`,
    );
    expect(activeReq.request.method).toBe('PATCH');
    expect(activeReq.request.body).toEqual({
      isActive: true,
      showInActiveHome: true,
      subBatchMode: 'ALL',
    });
    activeReq.flush({ id: 'b-1', isActive: true });

    service
      .listAgenda({ scopeType: ContentScope.SUB_BATCH, batchId: 'b-1', subBatchId: 'sb-1' })
      .subscribe();

    const agendaReq = httpMock.expectOne(
      (req) =>
        req.url === `${environment.apiBaseUrl}/admin/agenda` &&
        req.params.get('scopeType') === ContentScope.SUB_BATCH &&
        req.params.get('batchId') === 'b-1' &&
        req.params.get('subBatchId') === 'sb-1',
    );
    expect(agendaReq.request.method).toBe('GET');
    agendaReq.flush({
      items: [],
      meta: { page: 1, limit: 20, totalItems: 0, totalPages: 1 },
    });
  });

  it('uploads media via multipart FormData with file field and updates status', () => {
    const file = new File(['abc'], 'route-map.png', { type: 'image/png' });
    service
      .uploadMedia(file, {
        scopeType: ContentScope.SUB_BATCH,
        batchId: 'b-1',
        subBatchId: 'sb-1',
        folder: 'routes',
      })
      .subscribe();

    const uploadReq = httpMock.expectOne(`${environment.apiBaseUrl}/admin/media`);
    expect(uploadReq.request.method).toBe('POST');
    expect(uploadReq.request.body instanceof FormData).toBe(true);
    uploadReq.flush({ id: 'm-1', originalName: 'route-map.png' });

    service.updateChecklistStatus('c-1', PublishStatus.PUBLISHED).subscribe();
    const statusReq = httpMock.expectOne(
      `${environment.apiBaseUrl}/admin/checklists/c-1/status`,
    );
    expect(statusReq.request.body).toEqual({ status: PublishStatus.PUBLISHED });
    statusReq.flush({ id: 'c-1', status: PublishStatus.PUBLISHED });
  });
});
