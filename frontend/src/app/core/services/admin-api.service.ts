import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  AdminActivity,
  AdminAgendaItem,
  AdminAssignment,
  AdminBatch,
  AdminEmergencyContact,
  AdminFactoryRoute,
  AdminFactoryRouteStop,
  AdminInformationPage,
  AdminMediaAsset,
  AdminParkingInfo,
  AdminParticipant,
  AdminPreparationItem,
  AdminSubBatch,
  AnnouncementScope,
  AdminAnnouncement,
  AssignParticipantPayload,
  AuditLogEntry,
  CreateActivityPayload,
  CreateAgendaPayload,
  CreateAnnouncementPayload,
  CreateBatchPayload,
  CreateEmergencyContactPayload,
  CreateFactoryRoutePayload,
  CreateFactoryRouteStopPayload,
  CreateInformationPagePayload,
  CreateParkingPayload,
  CreateParticipantPayload,
  CreateParticipantResult,
  CreatePreparationPayload,
  CreateSubBatchPayload,
  PaginatedResponse,
  ParticipantStatus,
  PlatformSetting,
  ResetParticipantPinResult,
  ScopedContentQuery,
  UpdateActivityPayload,
  UpdateAgendaPayload,
  UpdateAnnouncementPayload,
  UpdateBatchActivePayload,
  UpdateBatchPayload,
  UpdateEmergencyContactPayload,
  UpdateFactoryRoutePayload,
  UpdateFactoryRouteStopPayload,
  UpdateInformationPagePayload,
  UpdateParkingPayload,
  UpdateParticipantPayload,
  UpdatePreparationPayload,
  UpdateSubBatchActivePayload,
  UpdateSubBatchPayload,
} from '../models/admin.models';
import { ContentScope, PublishStatus } from '../models/domain.models';
import { PublicApiService } from './public-api.service';

@Injectable({ providedIn: 'root' })
export class AdminApiService {
  private readonly http = inject(HttpClient);
  private readonly publicApi = inject(PublicApiService);
  private readonly baseUrl = `${environment.apiBaseUrl}/admin`;

  resolveMediaUrl(url: string | null | undefined): string | null {
    return this.publicApi.resolveMediaUrl(url);
  }

  // ---- Batches ----
  listBatches(query?: {
    page?: number;
    limit?: number;
  }): Observable<PaginatedResponse<AdminBatch>> {
    return this.http.get<PaginatedResponse<AdminBatch>>(`${this.baseUrl}/batches`, {
      params: this.toParams(query),
    });
  }

  getBatch(id: string): Observable<AdminBatch> {
    return this.http.get<AdminBatch>(`${this.baseUrl}/batches/${id}`);
  }

  createBatch(payload: CreateBatchPayload): Observable<AdminBatch> {
    return this.http.post<AdminBatch>(`${this.baseUrl}/batches`, payload);
  }

  updateBatch(id: string, payload: UpdateBatchPayload): Observable<AdminBatch> {
    return this.http.patch<AdminBatch>(`${this.baseUrl}/batches/${id}`, payload);
  }

  updateBatchStatus(id: string, status: PublishStatus): Observable<AdminBatch> {
    return this.http.patch<AdminBatch>(`${this.baseUrl}/batches/${id}/status`, {
      status,
    });
  }

  updateBatchActive(
    id: string,
    payload: UpdateBatchActivePayload,
  ): Observable<AdminBatch> {
    return this.http.patch<AdminBatch>(`${this.baseUrl}/batches/${id}/active`, payload);
  }

  // ---- Sub-batches ----
  listSubBatches(query?: {
    page?: number;
    limit?: number;
    batchId?: string;
    status?: PublishStatus;
    isActive?: boolean;
  }): Observable<PaginatedResponse<AdminSubBatch>> {
    return this.http.get<PaginatedResponse<AdminSubBatch>>(
      `${this.baseUrl}/sub-batches`,
      { params: this.toParams(query) },
    );
  }

  getSubBatch(id: string): Observable<AdminSubBatch> {
    return this.http.get<AdminSubBatch>(`${this.baseUrl}/sub-batches/${id}`);
  }

  createSubBatch(payload: CreateSubBatchPayload): Observable<AdminSubBatch> {
    return this.http.post<AdminSubBatch>(`${this.baseUrl}/sub-batches`, payload);
  }

  updateSubBatch(id: string, payload: UpdateSubBatchPayload): Observable<AdminSubBatch> {
    return this.http.patch<AdminSubBatch>(`${this.baseUrl}/sub-batches/${id}`, payload);
  }

  updateSubBatchStatus(id: string, status: PublishStatus): Observable<AdminSubBatch> {
    return this.http.patch<AdminSubBatch>(`${this.baseUrl}/sub-batches/${id}/status`, {
      status,
    });
  }

  updateSubBatchActive(
    id: string,
    payload: UpdateSubBatchActivePayload,
  ): Observable<AdminSubBatch> {
    return this.http.patch<AdminSubBatch>(
      `${this.baseUrl}/sub-batches/${id}/active`,
      payload,
    );
  }

  // ---- Participants ----
  listParticipants(query?: {
    page?: number;
    limit?: number;
    search?: string;
    status?: ParticipantStatus;
    batchId?: string;
    subBatchId?: string;
  }): Observable<PaginatedResponse<AdminParticipant>> {
    return this.http.get<PaginatedResponse<AdminParticipant>>(
      `${this.baseUrl}/participants`,
      { params: this.toParams(query) },
    );
  }

  createParticipant(
    payload: CreateParticipantPayload,
  ): Observable<CreateParticipantResult> {
    return this.http.post<CreateParticipantResult>(
      `${this.baseUrl}/participants`,
      payload,
    );
  }

  updateParticipant(
    id: string,
    payload: UpdateParticipantPayload,
  ): Observable<AdminParticipant> {
    return this.http.patch<AdminParticipant>(
      `${this.baseUrl}/participants/${id}`,
      payload,
    );
  }

  resetParticipantPin(
    id: string,
    customPin?: string,
  ): Observable<ResetParticipantPinResult> {
    return this.http.post<ResetParticipantPinResult>(
      `${this.baseUrl}/participants/${id}/reset-pin`,
      customPin ? { customPin } : {},
    );
  }

  // ---- Assignments ----
  listAssignments(query?: {
    page?: number;
    limit?: number;
    batchId?: string;
    subBatchId?: string;
    participantId?: string;
    isCurrent?: boolean;
  }): Observable<PaginatedResponse<AdminAssignment>> {
    return this.http.get<PaginatedResponse<AdminAssignment>>(
      `${this.baseUrl}/assignments`,
      { params: this.toParams(query) },
    );
  }

  assignParticipant(payload: AssignParticipantPayload): Observable<AdminAssignment> {
    return this.http.post<AdminAssignment>(`${this.baseUrl}/assignments`, payload);
  }

  getParticipantAssignmentHistory(participantId: string): Observable<AdminAssignment[]> {
    return this.http.get<AdminAssignment[]>(
      `${this.baseUrl}/assignments/participant/${participantId}/history`,
    );
  }

  cancelAssignment(id: string): Observable<AdminAssignment> {
    return this.http.patch<AdminAssignment>(
      `${this.baseUrl}/assignments/${id}/cancel`,
      {},
    );
  }

  // ---- Agenda ----
  listAgenda(query?: ScopedContentQuery): Observable<PaginatedResponse<AdminAgendaItem>> {
    return this.http.get<PaginatedResponse<AdminAgendaItem>>(`${this.baseUrl}/agenda`, {
      params: this.toParams(query),
    });
  }

  createAgenda(payload: CreateAgendaPayload): Observable<AdminAgendaItem> {
    return this.http.post<AdminAgendaItem>(`${this.baseUrl}/agenda`, payload);
  }

  updateAgenda(id: string, payload: UpdateAgendaPayload): Observable<AdminAgendaItem> {
    return this.http.patch<AdminAgendaItem>(`${this.baseUrl}/agenda/${id}`, payload);
  }

  updateAgendaStatus(id: string, status: PublishStatus): Observable<AdminAgendaItem> {
    return this.http.patch<AdminAgendaItem>(`${this.baseUrl}/agenda/${id}/status`, {
      status,
    });
  }

  deleteAgenda(id: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/agenda/${id}`);
  }

  // ---- Factory Routes ----
  listFactoryRoutes(
    query?: ScopedContentQuery,
  ): Observable<PaginatedResponse<AdminFactoryRoute>> {
    return this.http.get<PaginatedResponse<AdminFactoryRoute>>(
      `${this.baseUrl}/factory-routes`,
      { params: this.toParams(query) },
    );
  }

  getFactoryRoute(id: string): Observable<AdminFactoryRoute> {
    return this.http.get<AdminFactoryRoute>(`${this.baseUrl}/factory-routes/${id}`);
  }

  createFactoryRoute(payload: CreateFactoryRoutePayload): Observable<AdminFactoryRoute> {
    return this.http.post<AdminFactoryRoute>(`${this.baseUrl}/factory-routes`, payload);
  }

  updateFactoryRoute(
    id: string,
    payload: UpdateFactoryRoutePayload,
  ): Observable<AdminFactoryRoute> {
    return this.http.patch<AdminFactoryRoute>(
      `${this.baseUrl}/factory-routes/${id}`,
      payload,
    );
  }

  updateFactoryRouteStatus(
    id: string,
    status: PublishStatus,
  ): Observable<AdminFactoryRoute> {
    return this.http.patch<AdminFactoryRoute>(
      `${this.baseUrl}/factory-routes/${id}/status`,
      { status },
    );
  }

  deleteFactoryRoute(id: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/factory-routes/${id}`);
  }

  addFactoryRouteStop(
    routeId: string,
    payload: CreateFactoryRouteStopPayload,
  ): Observable<AdminFactoryRouteStop> {
    return this.http.post<AdminFactoryRouteStop>(
      `${this.baseUrl}/factory-routes/${routeId}/stops`,
      payload,
    );
  }

  updateFactoryRouteStop(
    routeId: string,
    stopId: string,
    payload: UpdateFactoryRouteStopPayload,
  ): Observable<AdminFactoryRouteStop> {
    return this.http.patch<AdminFactoryRouteStop>(
      `${this.baseUrl}/factory-routes/${routeId}/stops/${stopId}`,
      payload,
    );
  }

  deleteFactoryRouteStop(routeId: string, stopId: string): Observable<void> {
    return this.http.delete<void>(
      `${this.baseUrl}/factory-routes/${routeId}/stops/${stopId}`,
    );
  }

  reorderFactoryRouteStops(
    routeId: string,
    stopIds: string[],
  ): Observable<AdminFactoryRouteStop[]> {
    return this.http.patch<AdminFactoryRouteStop[]>(
      `${this.baseUrl}/factory-routes/${routeId}/stops/reorder`,
      { stopIds },
    );
  }

  // ---- Checklists ----
  listChecklists(
    query?: ScopedContentQuery,
  ): Observable<PaginatedResponse<AdminPreparationItem>> {
    return this.http.get<PaginatedResponse<AdminPreparationItem>>(
      `${this.baseUrl}/checklists`,
      { params: this.toParams(query) },
    );
  }

  createChecklist(payload: CreatePreparationPayload): Observable<AdminPreparationItem> {
    return this.http.post<AdminPreparationItem>(`${this.baseUrl}/checklists`, payload);
  }

  updateChecklist(
    id: string,
    payload: UpdatePreparationPayload,
  ): Observable<AdminPreparationItem> {
    return this.http.patch<AdminPreparationItem>(
      `${this.baseUrl}/checklists/${id}`,
      payload,
    );
  }

  updateChecklistStatus(
    id: string,
    status: PublishStatus,
  ): Observable<AdminPreparationItem> {
    return this.http.patch<AdminPreparationItem>(
      `${this.baseUrl}/checklists/${id}/status`,
      { status },
    );
  }

  deleteChecklist(id: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/checklists/${id}`);
  }

  // ---- Information Pages ----
  listInformationPages(
    query?: ScopedContentQuery,
  ): Observable<PaginatedResponse<AdminInformationPage>> {
    return this.http.get<PaginatedResponse<AdminInformationPage>>(
      `${this.baseUrl}/information-pages`,
      { params: this.toParams(query) },
    );
  }

  createInformationPage(
    payload: CreateInformationPagePayload,
  ): Observable<AdminInformationPage> {
    return this.http.post<AdminInformationPage>(
      `${this.baseUrl}/information-pages`,
      payload,
    );
  }

  updateInformationPage(
    id: string,
    payload: UpdateInformationPagePayload,
  ): Observable<AdminInformationPage> {
    return this.http.patch<AdminInformationPage>(
      `${this.baseUrl}/information-pages/${id}`,
      payload,
    );
  }

  updateInformationPageStatus(
    id: string,
    status: PublishStatus,
  ): Observable<AdminInformationPage> {
    return this.http.patch<AdminInformationPage>(
      `${this.baseUrl}/information-pages/${id}/status`,
      { status },
    );
  }

  deleteInformationPage(id: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/information-pages/${id}`);
  }

  // ---- Parking ----
  listParking(
    query?: ScopedContentQuery,
  ): Observable<PaginatedResponse<AdminParkingInfo>> {
    return this.http.get<PaginatedResponse<AdminParkingInfo>>(
      `${this.baseUrl}/parking`,
      { params: this.toParams(query) },
    );
  }

  createParking(payload: CreateParkingPayload): Observable<AdminParkingInfo> {
    return this.http.post<AdminParkingInfo>(`${this.baseUrl}/parking`, payload);
  }

  updateParking(
    id: string,
    payload: UpdateParkingPayload,
  ): Observable<AdminParkingInfo> {
    return this.http.patch<AdminParkingInfo>(`${this.baseUrl}/parking/${id}`, payload);
  }

  updateParkingStatus(id: string, status: PublishStatus): Observable<AdminParkingInfo> {
    return this.http.patch<AdminParkingInfo>(`${this.baseUrl}/parking/${id}/status`, {
      status,
    });
  }

  deleteParking(id: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/parking/${id}`);
  }

  // ---- Activities ----
  listActivities(
    query?: ScopedContentQuery,
  ): Observable<PaginatedResponse<AdminActivity>> {
    return this.http.get<PaginatedResponse<AdminActivity>>(
      `${this.baseUrl}/activities`,
      { params: this.toParams(query) },
    );
  }

  createActivity(payload: CreateActivityPayload): Observable<AdminActivity> {
    return this.http.post<AdminActivity>(`${this.baseUrl}/activities`, payload);
  }

  updateActivity(id: string, payload: UpdateActivityPayload): Observable<AdminActivity> {
    return this.http.patch<AdminActivity>(`${this.baseUrl}/activities/${id}`, payload);
  }

  updateActivityStatus(id: string, status: PublishStatus): Observable<AdminActivity> {
    return this.http.patch<AdminActivity>(`${this.baseUrl}/activities/${id}/status`, {
      status,
    });
  }

  deleteActivity(id: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/activities/${id}`);
  }

  // ---- Emergency Contacts ----
  listEmergencyContacts(
    query?: ScopedContentQuery,
  ): Observable<PaginatedResponse<AdminEmergencyContact>> {
    return this.http.get<PaginatedResponse<AdminEmergencyContact>>(
      `${this.baseUrl}/emergency-contacts`,
      { params: this.toParams(query) },
    );
  }

  createEmergencyContact(
    payload: CreateEmergencyContactPayload,
  ): Observable<AdminEmergencyContact> {
    return this.http.post<AdminEmergencyContact>(
      `${this.baseUrl}/emergency-contacts`,
      payload,
    );
  }

  updateEmergencyContact(
    id: string,
    payload: UpdateEmergencyContactPayload,
  ): Observable<AdminEmergencyContact> {
    return this.http.patch<AdminEmergencyContact>(
      `${this.baseUrl}/emergency-contacts/${id}`,
      payload,
    );
  }

  updateEmergencyContactStatus(
    id: string,
    status: PublishStatus,
  ): Observable<AdminEmergencyContact> {
    return this.http.patch<AdminEmergencyContact>(
      `${this.baseUrl}/emergency-contacts/${id}/status`,
      { status },
    );
  }

  deleteEmergencyContact(id: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/emergency-contacts/${id}`);
  }

  // ---- Announcements ----
  listAnnouncements(query?: {
    page?: number;
    limit?: number;
    scopeType?: AnnouncementScope;
    batchId?: string;
    subBatchId?: string;
    status?: PublishStatus;
  }): Observable<PaginatedResponse<AdminAnnouncement>> {
    return this.http.get<PaginatedResponse<AdminAnnouncement>>(
      `${this.baseUrl}/announcements`,
      { params: this.toParams(query) },
    );
  }

  createAnnouncement(payload: CreateAnnouncementPayload): Observable<AdminAnnouncement> {
    return this.http.post<AdminAnnouncement>(`${this.baseUrl}/announcements`, payload);
  }

  updateAnnouncement(
    id: string,
    payload: UpdateAnnouncementPayload,
  ): Observable<AdminAnnouncement> {
    return this.http.patch<AdminAnnouncement>(
      `${this.baseUrl}/announcements/${id}`,
      payload,
    );
  }

  updateAnnouncementStatus(
    id: string,
    status: PublishStatus,
  ): Observable<AdminAnnouncement> {
    return this.http.patch<AdminAnnouncement>(
      `${this.baseUrl}/announcements/${id}/status`,
      { status },
    );
  }

  deleteAnnouncement(id: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/announcements/${id}`);
  }

  // ---- Media ----
  listMedia(query?: {
    page?: number;
    limit?: number;
    scopeType?: ContentScope;
    batchId?: string;
    subBatchId?: string;
  }): Observable<PaginatedResponse<AdminMediaAsset>> {
    return this.http.get<PaginatedResponse<AdminMediaAsset>>(`${this.baseUrl}/media`, {
      params: this.toParams(query),
    });
  }

  uploadMedia(
    file: File,
    meta: {
      scopeType?: ContentScope;
      batchId?: string | null;
      subBatchId?: string | null;
      altText?: string | null;
      folder?: string;
    },
  ): Observable<AdminMediaAsset> {
    const formData = new FormData();
    formData.append('file', file);
    if (meta.scopeType) formData.append('scopeType', meta.scopeType);
    if (meta.batchId) formData.append('batchId', meta.batchId);
    if (meta.subBatchId) formData.append('subBatchId', meta.subBatchId);
    if (meta.altText?.trim()) formData.append('altText', meta.altText.trim());
    if (meta.folder?.trim()) formData.append('folder', meta.folder.trim());

    return this.http.post<AdminMediaAsset>(`${this.baseUrl}/media`, formData);
  }

  deleteMedia(id: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/media/${id}`);
  }

  // ---- Platform Settings & Audit Logs (Super Admin) ----
  listSettings(): Observable<PlatformSetting[]> {
    return this.http.get<PlatformSetting[]>(`${this.baseUrl}/settings`);
  }

  upsertSetting(
    key: string,
    valueJson: Record<string, unknown>,
  ): Observable<PlatformSetting> {
    return this.http.put<PlatformSetting>(`${this.baseUrl}/settings/${key}`, {
      valueJson,
    });
  }

  listAuditLogs(query?: {
    page?: number;
    limit?: number;
    entityType?: string;
    action?: string;
    actorUserId?: string;
  }): Observable<PaginatedResponse<AuditLogEntry>> {
    return this.http.get<PaginatedResponse<AuditLogEntry>>(
      `${this.baseUrl}/audit-logs`,
      { params: this.toParams(query) },
    );
  }

  private toParams(query?: object): HttpParams {
    let params = new HttpParams();
    if (!query) return params;
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== null && value !== '') {
        params = params.set(key, String(value));
      }
    }
    return params;
  }
}
