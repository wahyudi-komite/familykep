import { describe, expect, it } from 'vitest';
import { PasswordHashService } from './password-hash.service.js';

describe('PasswordHashService', () => {
  const service = new PasswordHashService();

  it('hashes and verifies matching secrets', async () => {
    const hash = await service.hash('StrongSecret!123');
    expect(hash).not.toBe('StrongSecret!123');
    expect(hash.startsWith('$2')).toBe(true);
    await expect(service.verify('StrongSecret!123', hash)).resolves.toBe(true);
  });

  it('rejects wrong secrets and missing stored hashes', async () => {
    const hash = await service.hash('CorrectPassword!1');
    await expect(service.verify('WrongPassword!1', hash)).resolves.toBe(false);
    await expect(service.verify('CorrectPassword!1', null)).resolves.toBe(false);
    await expect(service.verify('', hash)).resolves.toBe(false);
  });

  it('throws when hashing empty secret', async () => {
    await expect(service.hash('')).rejects.toThrow('Secret value must not be empty');
  });
});
