import { randomBytes, randomUUID } from 'node:crypto';
import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as XLSX from 'xlsx';
import { isAdultAgeRange } from '../attendance/portion-calculator.js';
import { PasswordHashService } from '../auth/services/password-hash.service.js';
import { BatchEntity } from '../batches/entities/batch.entity.js';
import { RoleEntity } from '../roles/entities/role.entity.js';
import { UserChildEntity } from './entities/user-child.entity.js';
import { UserEntity } from './entities/user.entity.js';

export interface ParsedExcelChild {
  childOrder: number;
  name: string;
  ageRange: string;
  isAdultPortion: boolean;
}

export interface ParsedExcelParticipant {
  username: string;
  name: string;
  wa: string | null;
  familyStatus: string | null;
  declaredChildrenCount: number;
  transportMode: string | null;
  children: ParsedExcelChild[];
}

export interface ExcelImportResult {
  importedCount: number;
  createdCount: number;
  updatedCount: number;
  childrenCount: number;
  batchId: number | null;
}

export function normalizeWhatsappNumber(raw: unknown): string | null {
  const digits = String(raw ?? '')
    .trim()
    .replace(/[^0-9]/g, '');
  if (!digits) return null;
  if (digits.startsWith('62')) {
    return `0${digits.slice(2)}`;
  }
  if (!digits.startsWith('0')) {
    return `0${digits}`;
  }
  return digits;
}

export function parseParticipantExcelBuffer(
  buffer: Buffer,
): ParsedExcelParticipant[] {
  const workbook = XLSX.read(buffer, { type: 'buffer' });
  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) {
    throw new BadRequestException('File Excel tidak memiliki sheet.');
  }

  const sheet = workbook.Sheets[firstSheetName];
  const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
    header: 1,
    defval: '',
  });

  if (rows.length < 2) {
    throw new BadRequestException('File Excel kosong atau tidak memiliki data.');
  }

  const headerRow = rows[0].map((cell) => String(cell ?? '').trim());
  const npkIdx = headerRow.findIndex((h) => h.toLowerCase().includes('npk'));
  const nameIdx = headerRow.findIndex((h) =>
    h.toLowerCase().includes('nama karyawan'),
  );
  const waIdx = headerRow.findIndex((h) => {
    const lower = h.toLowerCase();
    return (
      /\bwa\b/.test(lower) ||
      lower.includes('whatsapp') ||
      lower.includes('no hp') ||
      lower.includes('hp/wa')
    );
  });
  const statusIdx = headerRow.findIndex((h) =>
    h.toLowerCase().includes('status keluarga'),
  );
  const countIdx = headerRow.findIndex((h) =>
    h.toLowerCase().includes('berapa anak'),
  );
  const transportIdx = headerRow.findIndex((h) =>
    h.toLowerCase().includes('transportasi'),
  );

  if (npkIdx === -1 || nameIdx === -1) {
    throw new BadRequestException(
      'Format kolom Excel tidak sesuai (kolom NPK / Nama Karyawan tidak ditemukan).',
    );
  }

  const childNameCols: number[] = [];
  const childAgeCols: number[] = [];
  headerRow.forEach((header, idx) => {
    const lower = header.toLowerCase();
    if (lower.includes('nama lengkap anak')) {
      childNameCols.push(idx);
    } else if (lower.includes('usia anak')) {
      childAgeCols.push(idx);
    }
  });

  const parsed: ParsedExcelParticipant[] = [];

  for (let r = 1; r < rows.length; r++) {
    const row = rows[r];
    if (!row) continue;

    const username = String(row[npkIdx] ?? '').trim();
    const name = String(row[nameIdx] ?? '').trim();
    if (!username || !name) continue;

    const wa = waIdx >= 0 ? normalizeWhatsappNumber(row[waIdx]) : null;
    const familyStatusRaw =
      statusIdx >= 0 ? String(row[statusIdx] ?? '').trim() : '';
    const familyStatus = familyStatusRaw || null;
    const transportRaw =
      transportIdx >= 0 ? String(row[transportIdx] ?? '').trim() : '';
    const transportMode = transportRaw || null;

    const declaredRaw =
      countIdx >= 0 ? Number(String(row[countIdx] ?? '').trim()) : NaN;

    const rawNames = childNameCols
      .map((colIdx) => String(row[colIdx] ?? '').trim())
      .filter((val) => val.length > 0);
    const rawAges = childAgeCols
      .map((colIdx) => String(row[colIdx] ?? '').trim())
      .filter((val) => val.length > 0);

    const totalChildren = Math.max(
      Number.isFinite(declaredRaw) && declaredRaw > 0 ? declaredRaw : 0,
      rawAges.length,
      rawNames.length,
    );

    const children: ParsedExcelChild[] = [];
    for (let i = 0; i < totalChildren; i++) {
      const childName = rawNames[i] || `Anak ${i + 1}`;
      const ageRange = rawAges[i] || '6 - 10 Tahun';
      children.push({
        childOrder: i + 1,
        name: childName,
        ageRange,
        isAdultPortion: isAdultAgeRange(ageRange),
      });
    }

    parsed.push({
      username,
      name,
      wa,
      familyStatus,
      declaredChildrenCount: Number.isFinite(declaredRaw)
        ? declaredRaw
        : children.length,
      transportMode,
      children,
    });
  }

  return parsed;
}

@Injectable()
export class ExcelImportService {
  constructor(
    @InjectRepository(UserEntity)
    private readonly usersRepository: Repository<UserEntity>,
    @InjectRepository(UserChildEntity)
    private readonly childrenRepository: Repository<UserChildEntity>,
    @InjectRepository(RoleEntity)
    private readonly rolesRepository: Repository<RoleEntity>,
    @InjectRepository(BatchEntity)
    private readonly batchesRepository: Repository<BatchEntity>,
    private readonly passwordHashService: PasswordHashService,
  ) {}

  async importBuffer(
    buffer: Buffer,
    batchId?: number,
  ): Promise<ExcelImportResult> {
    const participants = parseParticipantExcelBuffer(buffer);
    if (participants.length === 0) {
      throw new BadRequestException('Tidak ada baris peserta yang valid.');
    }

    let resolvedBatchId: number | null = null;
    if (batchId !== undefined && batchId !== null) {
      const batch = await this.batchesRepository.findOne({
        where: { id: batchId },
      });
      if (!batch) {
        throw new BadRequestException('Batch target tidak ditemukan.');
      }
      resolvedBatchId = batch.id;
    }

    const participantRole = await this.rolesRepository.findOne({
      where: { name: 'participant' },
    });
    if (!participantRole) {
      throw new BadRequestException('Role participant tidak ditemukan.');
    }

    let createdCount = 0;
    let updatedCount = 0;
    let childrenCount = 0;

    for (const item of participants) {
      let user = await this.usersRepository.findOne({
        where: { username: item.username },
      });

      if (!user) {
        const salt = randomBytes(16).toString('hex');
        const hash = await this.passwordHashService.hashWithSalt(
          'FamilyKEP',
          salt,
        );
        user = this.usersRepository.create({
          username: item.username,
          name: item.name,
          wa: item.wa,
          familyStatus: item.familyStatus,
          qrToken: randomUUID(),
          transportMode: item.transportMode,
          declaredChildrenCount: item.declaredChildrenCount,
          password: hash,
          salt,
          role: participantRole,
          batchId: resolvedBatchId,
          isActive: true,
          cpasswd: 0,
        });
        user = await this.usersRepository.save(user);
        createdCount += 1;
      } else {
        user.name = item.name;
        if (item.wa) user.wa = item.wa;
        if (item.familyStatus) user.familyStatus = item.familyStatus;
        if (!user.qrToken) user.qrToken = randomUUID();
        if (item.transportMode) user.transportMode = item.transportMode;
        user.declaredChildrenCount = item.declaredChildrenCount;
        if (resolvedBatchId !== null) {
          user.batchId = resolvedBatchId;
        }
        user = await this.usersRepository.save(user);
        updatedCount += 1;
      }

      await this.childrenRepository.delete({ userId: user.id });
      if (item.children.length > 0) {
        const entities = item.children.map((child) =>
          this.childrenRepository.create({
            userId: user.id,
            childOrder: child.childOrder,
            name: child.name,
            ageRange: child.ageRange,
            isAdultPortion: child.isAdultPortion,
          }),
        );
        await this.childrenRepository.save(entities);
        childrenCount += entities.length;
      }
    }

    return {
      importedCount: participants.length,
      createdCount,
      updatedCount,
      childrenCount,
      batchId: resolvedBatchId,
    };
  }
}
