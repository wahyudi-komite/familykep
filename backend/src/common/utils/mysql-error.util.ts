import { QueryFailedError } from 'typeorm';

export function isDuplicateEntryError(error: unknown): boolean {
  if (!(error instanceof QueryFailedError)) {
    return false;
  }
  const driverErr = (
    error as QueryFailedError & { driverError?: { code?: string; errno?: number } }
  ).driverError;
  return driverErr?.code === 'ER_DUP_ENTRY' || driverErr?.errno === 1062;
}
