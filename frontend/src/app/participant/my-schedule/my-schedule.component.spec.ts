import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { environment } from '../../../environments/environment';
import { PublishStatus, RoleCode } from '../../core/models/domain.models';
import { MyScheduleComponent } from './my-schedule.component';

describe('MyScheduleComponent', () => {
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [MyScheduleComponent],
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

  it('logs in participant with Participant Code + 6-digit PIN and loads My Sub-batch assignment', async () => {
    const fixture = TestBed.createComponent(MyScheduleComponent);
    fixture.detectChanges();
    await fixture.whenStable();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('Masuk ke My Sub-batch');

    const codeInput = el.querySelector('#participantCode') as HTMLInputElement;
    const pinInput = el.querySelector('#pin') as HTMLInputElement;
    codeInput.value = 'adm-1001';
    codeInput.dispatchEvent(new Event('input', { bubbles: true }));
    pinInput.value = '482910';
    pinInput.dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();
    await fixture.whenStable();

    const submitButton = el.querySelector('button[type="submit"]') as HTMLButtonElement;
    submitButton.click();
    fixture.detectChanges();

    const loginReq = httpMock.expectOne(
      `${environment.apiBaseUrl}/auth/participant/login`,
    );
    expect(loginReq.request.body).toEqual({
      participantCode: 'ADM-1001',
      pin: '482910',
    });
    loginReq.flush({
      accessToken: 'jwt-participant',
      expiresIn: '12h',
      user: {
        id: 'p-1',
        email: null,
        fullName: 'Budi Santoso',
        roles: [RoleCode.PARTICIPANT],
        subjectType: 'PARTICIPANT',
        participantId: 'p-1',
        participantCode: 'ADM-1001',
      },
    });

    const profileReq = httpMock.expectOne(`${environment.apiBaseUrl}/me`);
    profileReq.flush({
      id: 'p-1',
      participantCode: 'ADM-1001',
      fullName: 'Budi Santoso',
      email: null,
      department: 'Assembly',
      status: 'ACTIVE',
      lastLoginAt: '2026-11-28T06:00:00Z',
    });

    const assignReq = httpMock.expectOne(`${environment.apiBaseUrl}/me/assignment`);
    assignReq.flush({
      assignment: {
        assignmentId: 'a-1',
        assignedAt: '2026-11-28T06:00:00Z',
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
          startTime: '08:00:00',
          endTime: '12:00:00',
          venue: 'Plant Karawang',
          status: PublishStatus.PUBLISHED,
          isActive: true,
        },
      },
    });

    fixture.detectChanges();
    expect(el.textContent).toContain('Budi Santoso');
    expect(el.textContent).toContain('Sub-batch 1A Pagi');
  });
});
