import { randomUUID } from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import { BatchEntity } from '../batches/entities/batch.entity.js';
import { UserChildEntity } from '../users/entities/user-child.entity.js';
import { UserEntity } from '../users/entities/user.entity.js';
import {
  AttendanceCheckpoint,
  AttendanceScanEntity,
} from './entities/attendance-scan.entity.js';
import {
  calculateFamilyPortions,
  FamilyPortionBreakdown,
} from './portion-calculator.js';

export interface ChildInfoDto {
  id: number;
  childOrder: number;
  name: string;
  ageRange: string;
  isAdultPortion: boolean;
}

export interface ScanRecordDto {
  id: number;
  checkpoint: AttendanceCheckpoint;
  adultCount: number;
  childCount: number;
  scannedAt: Date;
}

export interface FamilyAttendanceSnapshot {
  user: {
    id: number;
    username: string;
    name: string;
    wa: string | null;
    familyStatus: string | null;
    transportMode: string | null;
    qrToken: string;
  };
  batch: {
    id: number;
    code: string;
    name: string;
    visitDate: string;
    startTime: string;
    endTime: string;
    location: string;
  } | null;
  children: ChildInfoDto[];
  portions: FamilyPortionBreakdown;
  registrasiScan: ScanRecordDto | null;
  lunchScan: ScanRecordDto | null;
  canScanRegistrasi: boolean;
  canScanLunch: boolean;
  lunchBlockedReason: string | null;
}

@Injectable()
export class AttendanceService {
  constructor(
    @InjectRepository(UserEntity)
    private readonly usersRepository: Repository<UserEntity>,
    @InjectRepository(UserChildEntity)
    private readonly childrenRepository: Repository<UserChildEntity>,
    @InjectRepository(BatchEntity)
    private readonly batchesRepository: Repository<BatchEntity>,
    @InjectRepository(AttendanceScanEntity)
    private readonly scansRepository: Repository<AttendanceScanEntity>,
  ) {}

  async getMeFamily(userId: number): Promise<FamilyAttendanceSnapshot> {
    const user = await this.usersRepository.findOne({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException('User tidak ditemukan.');
    }
    return this.buildSnapshot(user);
  }

  async previewByCode(
    code: string,
    batchId?: number,
  ): Promise<FamilyAttendanceSnapshot> {
    const user = await this.resolveUserByCode(code);
    await this.assertMatchesActiveBatch(user, batchId);
    return this.buildSnapshot(user);
  }

  async recordScan(
    code: string,
    checkpoint: AttendanceCheckpoint,
    scannedByUserId: number,
    batchId?: number,
  ): Promise<{ scan: ScanRecordDto; snapshot: FamilyAttendanceSnapshot }> {
    const user = await this.resolveUserByCode(code);
    await this.assertMatchesActiveBatch(user, batchId);
    const snapshot = await this.buildSnapshot(user);

    if (checkpoint === 'registrasi' && snapshot.registrasiScan) {
      throw new ConflictException(
        `Peserta ${user.name} (${user.username}) sudah melakukan scan registrasi & snack.`,
      );
    }

    if (checkpoint === 'lunch') {
      if (!snapshot.registrasiScan) {
        throw new BadRequestException(
          `Peserta ${user.name} (${user.username}) belum melakukan scan registrasi. Harus registrasi dulu sebelum makan siang.`,
        );
      }
      if (snapshot.lunchScan) {
        throw new ConflictException(
          `Peserta ${user.name} (${user.username}) sudah mengambil makan siang.`,
        );
      }
    }

    const scan = this.scansRepository.create({
      userId: user.id,
      batchId: user.batchId ?? null,
      checkpoint,
      adultCount: snapshot.portions.totalAdults,
      childCount: snapshot.portions.totalChildren,
      scannedByUserId,
      scannedAt: new Date(),
    });
    const saved = await this.scansRepository.save(scan);
    const updatedSnapshot = await this.buildSnapshot(user);

    return {
      scan: {
        id: saved.id,
        checkpoint: saved.checkpoint,
        adultCount: saved.adultCount,
        childCount: saved.childCount,
        scannedAt: saved.scannedAt,
      },
      snapshot: updatedSnapshot,
    };
  }

  async getSummary(batchId?: number) {
    const whereClause = batchId ? { batchId } : {};
    const [scans, participants] = await Promise.all([
      this.scansRepository.find({
        where: whereClause,
        relations: { user: true, batch: true },
        order: { scannedAt: 'DESC' },
      }),
      this.usersRepository.find({
        where: {
          isActive: true,
          ...(batchId ? { batchId } : {}),
          role: { name: 'participant' },
        },
        relations: { role: true, batch: true },
        order: { username: 'ASC' },
      }),
    ]);

    let registrasiCount = 0;
    let registrasiAdults = 0;
    let registrasiChildren = 0;
    let lunchCount = 0;
    let lunchAdults = 0;
    let lunchChildren = 0;
    const registeredUserIds = new Set<number>();
    const lunchUserIds = new Set<number>();

    for (const scan of scans) {
      if (scan.checkpoint === 'registrasi') {
        registrasiCount += 1;
        registrasiAdults += scan.adultCount;
        registrasiChildren += scan.childCount;
        registeredUserIds.add(scan.userId);
      } else if (scan.checkpoint === 'lunch') {
        lunchCount += 1;
        lunchAdults += scan.adultCount;
        lunchChildren += scan.childCount;
        lunchUserIds.add(scan.userId);
      }
    }

    const mapParticipantSummary = (u: UserEntity) => ({
      id: u.id,
      username: u.username,
      name: u.name,
      wa: u.wa ?? null,
      batchId: u.batchId ?? null,
      batchCode: u.batch?.code ?? null,
      hasRegistrasi: registeredUserIds.has(u.id),
    });

    const unregisteredParticipants = participants
      .filter((u) => !registeredUserIds.has(u.id))
      .map(mapParticipantSummary);

    const unclaimedLunchParticipants = participants
      .filter((u) => !lunchUserIds.has(u.id))
      .map(mapParticipantSummary);

    const mapSummaryScan = (s: AttendanceScanEntity) => ({
      id: s.id,
      checkpoint: s.checkpoint,
      adultCount: s.adultCount,
      childCount: s.childCount,
      scannedAt: s.scannedAt,
      username: s.user?.username ?? '-',
      name: s.user?.name ?? '-',
      batchId: s.batchId ?? null,
      batchCode: s.batch?.code ?? null,
    });

    return {
      registrasiCount,
      registrasiAdults,
      registrasiChildren,
      lunchCount,
      lunchAdults,
      lunchChildren,
      recentScans: scans.slice(0, 25).map(mapSummaryScan),
      registrasiScans: scans
        .filter((s) => s.checkpoint === 'registrasi')
        .map(mapSummaryScan),
      lunchScans: scans
        .filter((s) => s.checkpoint === 'lunch')
        .map(mapSummaryScan),
      unregisteredParticipants,
      unclaimedLunchParticipants,
    };
  }

  async getBatchReport() {
    const [batches, participants, allChildren, scans] = await Promise.all([
      this.batchesRepository.find({
        order: { visitDate: 'ASC', startTime: 'ASC', id: 'ASC' },
      }),
      this.usersRepository.find({
        where: { isActive: true, role: { name: 'participant' } },
        relations: { role: true },
      }),
      this.childrenRepository.find(),
      this.scansRepository.find(),
    ]);

    const childrenByUser = new Map<number, UserChildEntity[]>();
    for (const child of allChildren) {
      const list = childrenByUser.get(child.userId) ?? [];
      list.push(child);
      childrenByUser.set(child.userId, list);
    }

    const participantsByBatch = new Map<number, UserEntity[]>();
    for (const participant of participants) {
      if (!participant.batchId) continue;
      const list = participantsByBatch.get(participant.batchId) ?? [];
      list.push(participant);
      participantsByBatch.set(participant.batchId, list);
    }

    const scansByBatch = new Map<number, AttendanceScanEntity[]>();
    for (const scan of scans) {
      if (!scan.batchId) continue;
      const list = scansByBatch.get(scan.batchId) ?? [];
      list.push(scan);
      scansByBatch.set(scan.batchId, list);
    }

    let totalParticipants = 0;
    let totalQuota = 0;
    let totalExpectedAdults = 0;
    let totalExpectedChildren = 0;
    let totalRegistrasiCount = 0;
    let totalRegistrasiAdults = 0;
    let totalRegistrasiChildren = 0;
    let totalLunchCount = 0;
    let totalLunchAdults = 0;
    let totalLunchChildren = 0;

    const rows = batches.map((batch) => {
      const batchParticipants = participantsByBatch.get(batch.id) ?? [];
      const batchScans = scansByBatch.get(batch.id) ?? [];

      let expectedAdults = 0;
      let expectedChildren = 0;
      for (const p of batchParticipants) {
        const portions = calculateFamilyPortions(
          p.familyStatus,
          childrenByUser.get(p.id) ?? [],
        );
        expectedAdults += portions.totalAdults;
        expectedChildren += portions.totalChildren;
      }

      let registrasiCount = 0;
      let registrasiAdults = 0;
      let registrasiChildren = 0;
      let lunchCount = 0;
      let lunchAdults = 0;
      let lunchChildren = 0;
      const registeredUserIds = new Set<number>();

      for (const scan of batchScans) {
        if (scan.checkpoint === 'registrasi') {
          registrasiCount += 1;
          registrasiAdults += scan.adultCount;
          registrasiChildren += scan.childCount;
          registeredUserIds.add(scan.userId);
        } else if (scan.checkpoint === 'lunch') {
          lunchCount += 1;
          lunchAdults += scan.adultCount;
          lunchChildren += scan.childCount;
        }
      }

      const unregisteredParticipants = batchParticipants
        .filter((p) => !registeredUserIds.has(p.id))
        .map((p) => ({
          id: p.id,
          username: p.username,
          name: p.name,
          wa: p.wa ?? null,
        }));

      const registeredUsersCount = batchParticipants.length;
      const unregisteredCount = Math.max(
        0,
        registeredUsersCount - registrasiCount,
      );
      const registrasiRate =
        registeredUsersCount > 0
          ? Math.round((registrasiCount / registeredUsersCount) * 100)
          : 0;
      const lunchRate =
        registeredUsersCount > 0
          ? Math.round((lunchCount / registeredUsersCount) * 100)
          : 0;

      totalParticipants += registeredUsersCount;
      totalQuota += batch.quota;
      totalExpectedAdults += expectedAdults;
      totalExpectedChildren += expectedChildren;
      totalRegistrasiCount += registrasiCount;
      totalRegistrasiAdults += registrasiAdults;
      totalRegistrasiChildren += registrasiChildren;
      totalLunchCount += lunchCount;
      totalLunchAdults += lunchAdults;
      totalLunchChildren += lunchChildren;

      return {
        batchId: batch.id,
        code: batch.code,
        name: batch.name,
        visitDate: batch.visitDate,
        startTime: batch.startTime,
        endTime: batch.endTime,
        location: batch.location,
        status: batch.status,
        quota: batch.quota,
        registeredUsersCount,
        expectedAdults,
        expectedChildren,
        registrasiCount,
        unregisteredCount,
        registrasiRate,
        registrasiAdults,
        registrasiChildren,
        lunchCount,
        lunchRate,
        lunchAdults,
        lunchChildren,
        unregisteredParticipants,
      };
    });

    return {
      totals: {
        totalBatches: batches.length,
        totalQuota,
        totalParticipants,
        totalExpectedAdults,
        totalExpectedChildren,
        totalRegistrasiCount,
        totalUnregisteredCount: Math.max(
          0,
          totalParticipants - totalRegistrasiCount,
        ),
        totalRegistrasiAdults,
        totalRegistrasiChildren,
        totalLunchCount,
        totalLunchAdults,
        totalLunchChildren,
      },
      batches: rows,
    };
  }

  private async resolveUserByCode(code: string): Promise<UserEntity> {
    const trimmed = code.trim();
    if (!trimmed) {
      throw new BadRequestException('Kode QR atau NPK tidak boleh kosong.');
    }

    const user = await this.usersRepository.findOne({
      where: [{ qrToken: trimmed }, { username: trimmed }],
    });

    if (!user) {
      throw new NotFoundException(
        'Peserta tidak ditemukan dari kode QR atau NPK tersebut.',
      );
    }

    if (!user.isActive) {
      throw new BadRequestException('Akun peserta berstatus nonaktif.');
    }

    return user;
  }

  private async assertMatchesActiveBatch(
    user: UserEntity,
    batchId?: number,
  ): Promise<void> {
    if (!batchId) return;

    const activeBatch = await this.batchesRepository.findOne({
      where: { id: batchId },
    });
    if (!activeBatch) {
      throw new BadRequestException('Batch sesi yang dipilih tidak ditemukan.');
    }
    if (activeBatch.status !== 'open') {
      throw new BadRequestException(
        `Batch ${activeBatch.code} tidak berstatus aktif.`,
      );
    }
    if (user.batchId === batchId) return;

    let userBatchLabel = 'belum terdaftar di batch mana pun';
    if (user.batchId) {
      const userBatch = await this.batchesRepository.findOne({
        where: { id: user.batchId },
      });
      userBatchLabel = userBatch
        ? `batch ${userBatch.code}`
        : `batch #${user.batchId}`;
    }

    throw new BadRequestException(
      `Peserta ${user.name} (${user.username}) terdaftar di ${userBatchLabel}, bukan di batch sesi aktif (${activeBatch.code}).`,
    );
  }

  private async ensureQrToken(user: UserEntity): Promise<string> {
    if (user.qrToken) {
      return user.qrToken;
    }
    user.qrToken = randomUUID();
    await this.usersRepository.update({ id: user.id }, { qrToken: user.qrToken });
    return user.qrToken;
  }

  private async buildSnapshot(
    user: UserEntity,
  ): Promise<FamilyAttendanceSnapshot> {
    const qrToken = await this.ensureQrToken(user);

    const [children, batch, scans] = await Promise.all([
      this.childrenRepository.find({
        where: { userId: user.id },
        order: { childOrder: 'ASC', id: 'ASC' },
      }),
      user.batchId
        ? this.batchesRepository.findOne({ where: { id: user.batchId } })
        : Promise.resolve(null),
      this.scansRepository.find({
        where: {
          userId: user.id,
          batchId: user.batchId ? user.batchId : IsNull(),
        },
      }),
    ]);

    const portions = calculateFamilyPortions(user.familyStatus, children);
    const registrasi = scans.find((s) => s.checkpoint === 'registrasi') ?? null;
    const lunch = scans.find((s) => s.checkpoint === 'lunch') ?? null;

    let lunchBlockedReason: string | null = null;
    if (!registrasi) {
      lunchBlockedReason = 'Peserta belum melakukan scan registrasi.';
    } else if (lunch) {
      lunchBlockedReason = 'Makan siang sudah diklaim sebelumnya.';
    }

    return {
      user: {
        id: user.id,
        username: user.username,
        name: user.name,
        wa: user.wa,
        familyStatus: user.familyStatus,
        transportMode: user.transportMode,
        qrToken,
      },
      batch: batch
        ? {
            id: batch.id,
            code: batch.code,
            name: batch.name,
            visitDate: batch.visitDate,
            startTime: batch.startTime,
            endTime: batch.endTime,
            location: batch.location,
          }
        : null,
      children: children.map((c) => ({
        id: c.id,
        childOrder: c.childOrder,
        name: c.name,
        ageRange: c.ageRange,
        isAdultPortion: c.isAdultPortion,
      })),
      portions,
      registrasiScan: registrasi
        ? {
            id: registrasi.id,
            checkpoint: registrasi.checkpoint,
            adultCount: registrasi.adultCount,
            childCount: registrasi.childCount,
            scannedAt: registrasi.scannedAt,
          }
        : null,
      lunchScan: lunch
        ? {
            id: lunch.id,
            checkpoint: lunch.checkpoint,
            adultCount: lunch.adultCount,
            childCount: lunch.childCount,
            scannedAt: lunch.scannedAt,
          }
        : null,
      canScanRegistrasi: !registrasi,
      canScanLunch: Boolean(registrasi) && !lunch,
      lunchBlockedReason,
    };
  }
}
