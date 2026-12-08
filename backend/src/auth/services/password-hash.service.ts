import { Injectable } from '@nestjs/common';
import bcrypt from 'bcryptjs';

const BCRYPT_ROUNDS = 12;

// Pre-computed hash used to keep timing consistent when an account does not exist.
const DUMMY_BCRYPT_HASH =
  '$2b$12$C6UzMDM.H6dfI/f/IKxGhu6U3dN7F2h5Q0p6a0W1U4Z2x6B3V8y6W';

@Injectable()
export class PasswordHashService {
  async hashWithSalt(plainText: string, salt: string): Promise<string> {
    return bcrypt.hash(`${salt}${plainText}`, BCRYPT_ROUNDS);
  }

  async verify(
    plainText: string,
    salt: string | null | undefined,
    storedHash: string | null | undefined,
  ): Promise<boolean> {
    if (!plainText || !storedHash) {
      // Still run a comparison so a missing account does not short-circuit faster.
      await bcrypt.compare(plainText || 'invalid', DUMMY_BCRYPT_HASH);
      return false;
    }
    return bcrypt.compare(`${salt ?? ''}${plainText}`, storedHash);
  }
}
