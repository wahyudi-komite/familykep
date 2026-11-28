import { Injectable } from '@nestjs/common';
import bcrypt from 'bcryptjs';

const BCRYPT_ROUNDS = 12;
// Pre-computed dummy bcrypt hash used to keep timing consistent when an account does not exist.
const DUMMY_BCRYPT_HASH =
  '$2b$12$C6UzMDM.H6dfI/f/IKxGhu6U3dN7F2h5Q0p6a0W1U4Z2x6B3V8y6W';

/**
 * Password and PIN hashing utility using bcryptjs.
 * Reused across Admin passwords (Stage 1) and Participant PINs (Stage 3).
 */
@Injectable()
export class PasswordHashService {
  async hash(plainText: string): Promise<string> {
    if (!plainText || plainText.length === 0) {
      throw new Error('Secret value must not be empty');
    }
    return bcrypt.hash(plainText, BCRYPT_ROUNDS);
  }

  async verify(
    plainText: string,
    storedHash?: string | null,
  ): Promise<boolean> {
    if (!plainText) {
      return false;
    }
    const targetHash = storedHash && storedHash.length > 0 ? storedHash : DUMMY_BCRYPT_HASH;
    const matches = await bcrypt.compare(plainText, targetHash);
    return Boolean(storedHash && matches);
  }
}
