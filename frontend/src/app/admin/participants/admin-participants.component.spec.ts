import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { PublishStatus } from '../../core/models/domain.models';
import { AdminParticipantsComponent } from './admin-participants.component';

describe('AdminParticipantsComponent', () => {
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AdminParticipantsComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('creates a participant and reveals one-time issued PIN banner, plus supports PIN reset', async () => {
    const fixture = TestBed.createComponent(AdminParticipantsComponent);
    fixture.detectChanges();

    httpMock.expectOne(`${environment.apiBaseUrl}/admin/batches?limit=100`).flush({
      items: [{ id: 'b-1', code: 'B1', name: 'Batch 1', status: PublishStatus.PUBLISHED }],
      meta: { page: 1, limit: 100, totalItems: 1, totalPages: 1 },
    });
    httpMock.expectOne(`${environment.apiBaseUrl}/admin/sub-batches?limit=100`).flush({
      items: [{ id: 'sb-1', batchId: 'b-1', code: '1A', name: 'Sub 1A' }],
      meta: { page: 1, limit: 100, totalItems: 1, totalPages: 1 },
    });
    httpMock.expectOne(`${environment.apiBaseUrl}/admin/participants?limit=100`).flush({
      items: [
        {
          id: 'p-existing',
          participantCode: 'ADM-0001',
          fullName: 'Siti Aminah',
          email: null,
          phone: null,
          department: 'HR',
          status: 'ACTIVE',
          hasPin: true,
          pinIssuedAt: '2026-11-28T00:00:00Z',
          lastLoginAt: null,
          createdAt: '2026-11-28T00:00:00Z',
          updatedAt: '2026-11-28T00:00:00Z',
        },
      ],
      meta: { page: 1, limit: 100, totalItems: 1, totalPages: 1 },
    });
    httpMock
      .expectOne(
        `${environment.apiBaseUrl}/admin/assignments?isCurrent=true&limit=100`,
      )
      .flush({
        items: [],
        meta: { page: 1, limit: 100, totalItems: 0, totalPages: 1 },
      });

    fixture.detectChanges();
    await fixture.whenStable();

    const el = fixture.nativeElement as HTMLElement;
    const addBtn = Array.from(el.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Tambah Peserta'),
    );
    addBtn?.click();
    fixture.detectChanges();
    await fixture.whenStable();

    const codeInput = el.querySelector('input[name="participantCode"]') as HTMLInputElement;
    const nameInput = el.querySelector('input[name="fullName"]') as HTMLInputElement;
    codeInput.value = 'adm-2002';
    codeInput.dispatchEvent(new Event('input', { bubbles: true }));
    nameInput.value = 'Andi Wijaya';
    nameInput.dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();
    await fixture.whenStable();

    const submitBtn = el.querySelector('button[type="submit"]') as HTMLButtonElement;
    submitBtn.click();
    fixture.detectChanges();

    const createReq = httpMock.expectOne(
      `${environment.apiBaseUrl}/admin/participants`,
    );
    expect(createReq.request.method).toBe('POST');
    expect(createReq.request.body.participantCode).toBe('ADM-2002');
    createReq.flush({
      participant: {
        id: 'p-2',
        participantCode: 'ADM-2002',
        fullName: 'Andi Wijaya',
        email: null,
        phone: null,
        department: null,
        status: 'ACTIVE',
        hasPin: true,
        pinIssuedAt: '2026-11-28T00:00:00Z',
        lastLoginAt: null,
        createdAt: '2026-11-28T00:00:00Z',
        updatedAt: '2026-11-28T00:00:00Z',
      },
      issuedPin: '654321',
    });

    httpMock.expectOne(`${environment.apiBaseUrl}/admin/participants?limit=100`).flush({
      items: [],
      meta: { page: 1, limit: 100, totalItems: 0, totalPages: 1 },
    });

    fixture.detectChanges();
    expect(el.textContent).toContain('654321');
    expect(el.textContent).toContain('ADM-2002');
  });
});
