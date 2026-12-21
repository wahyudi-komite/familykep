import { BadRequestException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import writeXlsxFile from 'write-excel-file/node';
import {
  normalizeWhatsappNumber,
  parseParticipantExcelBuffer,
} from './excel-import.service.js';

describe('excel-import.service', () => {
  it('normalizes WA numbers cleanly', () => {
    expect(normalizeWhatsappNumber('8567817520')).toBe('08567817520');
    expect(normalizeWhatsappNumber('628123456789')).toBe('08123456789');
    expect(normalizeWhatsappNumber('08123456789')).toBe('08123456789');
  });

  it('rejects corrupt or non-xlsx buffers as bad requests', async () => {
    await expect(
      parseParticipantExcelBuffer(Buffer.from('not an xlsx file')),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      parseParticipantExcelBuffer(Buffer.alloc(0)),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects workbooks without data rows', async () => {
    const buffer = await writeXlsxFile([['NPK :', 'Nama Karyawan :']], {
      sheet: 'Kosong',
    }).toBuffer();

    await expect(parseParticipantExcelBuffer(buffer)).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('parses branching MS-Forms child name and age columns with fallback names', async () => {
    const headers = [
      'ID',
      'NPK :',
      'Nama Karyawan :',
      'No HP/WA Karyawan :',
      'Status Keluarga Karyawan :',
      'Berapa anak yang akan hadir bersama Anda pada saat family visit ?',
      '1. Nama Lengkap Anak :',
      '1. Nama Lengkap Anak :2',
      '2. Nama Lengkap Anak :',
      '1. Usia Anak Karyawan yang akan mengikuti Famili Visit ?',
      '1. Usia Anak Karyawan yang akan mengikuti Famili Visit ?2',
      '2. Usia Anak Karyawan yang akan mengikuti Famili Visit ?',
      'Moda transportasi yang digunakan untuk acara family visit ?',
    ];

    const rowWithNames = [
      1,
      '15528',
      'Hardi winoto',
      '81312121201',
      'K03 - Menikah anak 3',
      2,
      '',
      'Fahrie Nur Ardhie',
      'Azkiya Hasanah',
      '',
      'Lebih Dari 15 Tahun',
      '1 - 5 Tahun',
      'Mobil pribadi',
    ];

    const rowWithoutNames = [
      2,
      '44800',
      'RIJAL FAJRI',
      '87804351235',
      'K01 - Menikah anak 1',
      1,
      '',
      '',
      '',
      '1 - 5 Tahun',
      '',
      '',
      'Sepeda Motor',
    ];

    const buffer = await writeXlsxFile(
      [headers, rowWithNames, rowWithoutNames],
      { sheet: 'Fix Shift A' },
    ).toBuffer();

    const parsed = await parseParticipantExcelBuffer(buffer);
    expect(parsed).toHaveLength(2);

    expect(parsed[0].username).toBe('15528');
    expect(parsed[0].wa).toBe('081312121201');
    expect(parsed[0].children).toEqual([
      {
        childOrder: 1,
        name: 'Fahrie Nur Ardhie',
        ageRange: 'Lebih Dari 15 Tahun',
        isAdultPortion: true,
      },
      {
        childOrder: 2,
        name: 'Azkiya Hasanah',
        ageRange: '1 - 5 Tahun',
        isAdultPortion: false,
      },
    ]);

    expect(parsed[1].username).toBe('44800');
    expect(parsed[1].children).toEqual([
      {
        childOrder: 1,
        name: 'Anak 1',
        ageRange: '1 - 5 Tahun',
        isAdultPortion: false,
      },
    ]);
  });
});
