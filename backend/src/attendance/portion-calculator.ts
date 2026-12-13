export interface PortionChildInput {
  ageRange: string;
}

export interface FamilyPortionBreakdown {
  employeeCount: number;
  spouseCount: number;
  adultChildrenCount: number;
  kidChildrenCount: number;
  totalAdults: number;
  totalChildren: number;
}

/**
 * Determines whether a child's age range counts as an adult portion (> 10 years).
 * Ranges <= 10 years ("1 - 5 Tahun", "6 - 10 Tahun") receive kids snack & kids lunch.
 */
export function isAdultAgeRange(ageRange: string): boolean {
  const normalized = ageRange.trim().toLowerCase();
  if (!normalized) return false;

  if (
    normalized.includes('lebih dari') ||
    normalized.includes('>') ||
    normalized.includes('11 - 15') ||
    normalized.includes('11-15')
  ) {
    return true;
  }

  if (
    normalized.includes('1 - 5') ||
    normalized.includes('1-5') ||
    normalized.includes('6 - 10') ||
    normalized.includes('6-10') ||
    normalized.includes('<= 10') ||
    normalized.includes('< 10')
  ) {
    return false;
  }

  const firstNumberMatch = normalized.match(/\d+/);
  if (firstNumberMatch) {
    const startAge = Number(firstNumberMatch[0]);
    if (Number.isFinite(startAge) && startAge > 10) {
      return true;
    }
  }

  return false;
}

/**
 * Spouse/wife is assumed to attend for married statuses (K*), even though
 * spouses are not stored as separate rows in the users table.
 * Single statuses (T*, e.g. "T01 - Single anak 1") count 0 spouse.
 */
export function hasSpouseByFamilyStatus(
  familyStatus: string | null | undefined,
): boolean {
  const trimmed = (familyStatus ?? '').trim().toUpperCase();
  if (!trimmed) return true;
  if (trimmed.startsWith('T')) {
    return false;
  }
  return true;
}

export function calculateFamilyPortions(
  familyStatus: string | null | undefined,
  children: PortionChildInput[],
): FamilyPortionBreakdown {
  const employeeCount = 1;
  const spouseCount = hasSpouseByFamilyStatus(familyStatus) ? 1 : 0;

  let adultChildrenCount = 0;
  let kidChildrenCount = 0;
  for (const child of children) {
    if (isAdultAgeRange(child.ageRange)) {
      adultChildrenCount += 1;
    } else {
      kidChildrenCount += 1;
    }
  }

  return {
    employeeCount,
    spouseCount,
    adultChildrenCount,
    kidChildrenCount,
    totalAdults: employeeCount + spouseCount + adultChildrenCount,
    totalChildren: kidChildrenCount,
  };
}
