import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiErrorResponse } from '../models/domain.models';
import {
  ActivityView,
  AgendaItemView,
  InformationPageView,
  MyAssignmentResponse,
  MyParticipantProfile,
  PreparationItemView,
  PublicAnnouncement,
  PublicBatchView,
  PublicEmergencyContactsResponse,
  PublicFactoryRouteResponse,
  PublicHomeResponse,
  PublicParkingResponse,
  PublicSubBatchSummary,
  ScopedResolution,
} from '../models/public.models';

@Injectable({ providedIn: 'root' })
export class PublicApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.apiBaseUrl;

  getHome(): Observable<PublicHomeResponse> {
    return this.http.get<PublicHomeResponse>(`${this.baseUrl}/public/home`);
  }

  getBatches(): Observable<PublicBatchView[]> {
    return this.http.get<PublicBatchView[]>(`${this.baseUrl}/public/batches`);
  }

  getBatch(batchId: string): Observable<PublicBatchView> {
    return this.http.get<PublicBatchView>(`${this.baseUrl}/public/batches/${batchId}`);
  }

  getBatchSubBatches(batchId: string): Observable<PublicSubBatchSummary[]> {
    return this.http.get<PublicSubBatchSummary[]>(
      `${this.baseUrl}/public/batches/${batchId}/sub-batches`,
    );
  }

  getSubBatch(subBatchId: string): Observable<PublicSubBatchSummary> {
    return this.http.get<PublicSubBatchSummary>(
      `${this.baseUrl}/public/sub-batches/${subBatchId}`,
    );
  }

  getSubBatchAgenda(subBatchId: string): Observable<ScopedResolution<AgendaItemView>> {
    return this.http.get<ScopedResolution<AgendaItemView>>(
      `${this.baseUrl}/public/sub-batches/${subBatchId}/agenda`,
    );
  }

  getSubBatchFactoryRoute(subBatchId: string): Observable<PublicFactoryRouteResponse> {
    return this.http.get<PublicFactoryRouteResponse>(
      `${this.baseUrl}/public/sub-batches/${subBatchId}/factory-route`,
    );
  }

  getSubBatchChecklist(
    subBatchId: string,
  ): Observable<ScopedResolution<PreparationItemView>> {
    return this.http.get<ScopedResolution<PreparationItemView>>(
      `${this.baseUrl}/public/sub-batches/${subBatchId}/checklist`,
    );
  }

  getSubBatchInformation(
    subBatchId: string,
  ): Observable<ScopedResolution<InformationPageView>> {
    return this.http.get<ScopedResolution<InformationPageView>>(
      `${this.baseUrl}/public/sub-batches/${subBatchId}/information`,
    );
  }

  getSubBatchParking(subBatchId: string): Observable<PublicParkingResponse> {
    return this.http.get<PublicParkingResponse>(
      `${this.baseUrl}/public/sub-batches/${subBatchId}/parking`,
    );
  }

  getSubBatchActivities(
    subBatchId: string,
  ): Observable<ScopedResolution<ActivityView>> {
    return this.http.get<ScopedResolution<ActivityView>>(
      `${this.baseUrl}/public/sub-batches/${subBatchId}/activities`,
    );
  }

  getSubBatchEmergencyContacts(
    subBatchId: string,
  ): Observable<PublicEmergencyContactsResponse> {
    return this.http.get<PublicEmergencyContactsResponse>(
      `${this.baseUrl}/public/sub-batches/${subBatchId}/emergency-contacts`,
    );
  }

  getSubBatchAnnouncements(subBatchId: string): Observable<PublicAnnouncement[]> {
    return this.http.get<PublicAnnouncement[]>(
      `${this.baseUrl}/public/sub-batches/${subBatchId}/announcements`,
    );
  }

  getGlobalAnnouncements(): Observable<PublicAnnouncement[]> {
    return this.http.get<PublicAnnouncement[]>(`${this.baseUrl}/public/announcements`);
  }

  getGlobalInformation(): Observable<InformationPageView[]> {
    return this.http.get<InformationPageView[]>(`${this.baseUrl}/public/information`);
  }

  getGlobalActivities(): Observable<ActivityView[]> {
    return this.http.get<ActivityView[]>(`${this.baseUrl}/public/activities`);
  }

  getMyProfile(): Observable<MyParticipantProfile> {
    return this.http.get<MyParticipantProfile>(`${this.baseUrl}/me`);
  }

  getMyAssignment(): Observable<MyAssignmentResponse> {
    return this.http.get<MyAssignmentResponse>(`${this.baseUrl}/me/assignment`);
  }

  resolveMediaUrl(url: string | null | undefined): string | null {
    if (!url) return null;
    if (/^https?:\/\//i.test(url)) return url;
    if (this.baseUrl.startsWith('http://') || this.baseUrl.startsWith('https://')) {
      try {
        const origin = new URL(this.baseUrl).origin;
        return `${origin}${url.startsWith('/') ? '' : '/'}${url}`;
      } catch {
        return url;
      }
    }
    return url;
  }
}

export function formatApiErrorMessage(err: unknown, fallback: string): string {
  if (err instanceof HttpErrorResponse) {
    if (err.status === 429) {
      return 'Terlalu banyak percobaan login. Tunggu sebentar lalu coba lagi.';
    }
    const payload = err.error as Partial<ApiErrorResponse> | undefined;
    if (payload?.message) {
      return Array.isArray(payload.message)
        ? payload.message.join(', ')
        : payload.message;
    }
  }
  return fallback;
}
