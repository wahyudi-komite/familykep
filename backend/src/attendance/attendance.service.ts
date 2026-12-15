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

  async previewByCode(code: string): Promise<FamilyAttendanceSnapshot> {
    const user = await this.resolveUserByCode(code);
    return this.buildSnapshot(user);
  }

  async recordScan(
    code: string,
    checkpoint: AttendanceCheckpoint,
    scannedByUserId: number,
  ): Promise<{ scan: ScanRecordDto; snapshot: FamilyAttendanceSnapshot }> {
    const user = await this.resolveUserByCode(code);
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
      }
    }

    const unregisteredParticipants = participants
      .filter((u) => !registeredUserIds.has(u.id))
      .map((u) => ({
        id: u.id,
        username: u.username,
        name: u.name,
        wa: u.wa ?? null,
        batchId: u.batchId ?? null,
        batchCode: u.batch?.code ?? null,
      }));

    return {
      registrasiCount,
      registrasiAdults,
      registrasiChildren,
      lunchCount,
      lunchAdults,
      lunchChildren,
      recentScans: scans.slice(0, 25).map((s) => ({
        id: s.id,
        checkpoint: s.checkpoint,
        adultCount: s.adultCount,
        childCount: s.childCount,
        scannedAt: s.scannedAt,
        username: s.user?.username ?? '-',
        name: s.user?.name ?? '-',
        batchCode: s.batch?.code ?? null,
      })),
      unregisteredParticipants,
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
