import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { environment } from '../../../environments/environment';
import { RoleCode } from '../models/domain.models';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  let service: AuthService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(AuthService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  it('persists session on admin login and clears on logout', () => {
    service
      .loginAdmin({ email: 'admin@example.local', password: 'Password!123' })
      .subscribe((res) => {
        expect(res.accessToken).toBe('jwt-123');
      });

    const req = httpMock.expectOne(`${environment.apiBaseUrl}/auth/admin/login`);
    expect(req.request.method).toBe('POST');
    req.flush({
      accessToken: 'jwt-123',
      expiresIn: '8h',
      user: {
        id: 'u-1',
        email: 'admin@example.local',
        fullName: 'Super Admin',
        roles: [RoleCode.SUPER_ADMIN],
        subjectType: 'USER',
      },
    });

    expect(service.isAuthenticated()).toBe(true);
    expect(service.isAdmin()).toBe(true);
    expect(service.isSuperAdmin()).toBe(true);

    service.clearSession();
    expect(service.isAuthenticated()).toBe(false);
    expect(service.accessToken()).toBeNull();
  });

  it('persists session and sets isParticipant on participant Code + PIN login', () => {
    service
      .loginParticipant({ participantCode: 'ADM-1001', pin: '482910' })
      .subscribe((res) => {
        expect(res.accessToken).toBe('jwt-part');
      });

    const req = httpMock.expectOne(`${environment.apiBaseUrl}/auth/participant/login`);
    expect(req.request.method).toBe('POST');
    req.flush({
      accessToken: 'jwt-part',
      expiresIn: '12h',
      user: {
        id: 'p-1',
        email: null,
        fullName: 'Peserta Uji',
        roles: [RoleCode.PARTICIPANT],
        subjectType: 'PARTICIPANT',
        participantId: 'p-1',
        participantCode: 'ADM-1001',
      },
    });

    expect(service.isAuthenticated()).toBe(true);
    expect(service.isParticipant()).toBe(true);
    expect(service.isAdmin()).toBe(false);
  });
});
