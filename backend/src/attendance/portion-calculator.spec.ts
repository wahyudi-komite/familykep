import { describe, expect, it } from 'vitest';
import {
  calculateFamilyPortions,
  hasSpouseByFamilyStatus,
  isAdultAgeRange,
} from './portion-calculator.js';

describe('portion-calculator', () => {
  it('classifies <= 10 years as kid and > 10 years as adult', () => {
    expect(isAdultAgeRange('1 - 5 Tahun')).toBe(false);
    expect(isAdultAgeRange('6 - 10 Tahun')).toBe(false);
    expect(isAdultAgeRange('11 - 15 Tahun')).toBe(true);
    expect(isAdultAgeRange('Lebih Dari 15 Tahun')).toBe(true);
  });

  it('adds spouse for married K* status and omits for single T* status', () => {
    expect(hasSpouseByFamilyStatus('K01 - Menikah anak 1')).toBe(true);
    expect(hasSpouseByFamilyStatus('K03 - Menikah anak 3')).toBe(true);
    expect(hasSpouseByFamilyStatus('T01 - Single anak 1')).toBe(false);
    expect(hasSpouseByFamilyStatus(null)).toBe(true);
  });

  it('calculates totalAdults and totalChildren accurately for mixed ages', () => {
    // Married employee (+1) + wife (+1) + 2 kids > 10 yrs (+2) = 4 adults; 1 kid <= 10 yrs = 1 child
    const result = calculateFamilyPortions('K03 - Menikah anak 3', [
      { ageRange: 'Lebih Dari 15 Tahun' },
      { ageRange: '11 - 15 Tahun' },
      { ageRange: '1 - 5 Tahun' },
    ]);

    expect(result).toEqual({
      employeeCount: 1,
      spouseCount: 1,
      adultChildrenCount: 2,
      kidChildrenCount: 1,
      totalAdults: 4,
      totalChildren: 1,
    });
  });

  it('calculates single T01 with 1 adult child correctly', () => {
    // Single employee (+1) + no wife (0) + 1 child > 10 yrs (+1) = 2 adults; 0 children
    const result = calculateFamilyPortions('T01 - Single anak 1', [
      { ageRange: 'Lebih Dari 15 Tahun' },
    ]);

    expect(result.totalAdults).toBe(2);
    expect(result.totalChildren).toBe(0);
  });
});
