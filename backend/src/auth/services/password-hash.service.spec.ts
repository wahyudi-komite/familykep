import { PasswordHashService } from './password-hash.service.js';

describe('PasswordHashService', () => {
  const service = new PasswordHashService();

  it('verifies a password using the stored application salt', async () => {
    const salt = '0123456789abcdef';
    const hash = await service.hashWithSalt('correct horse battery', salt);

    await expect(
      service.verify('correct horse battery', salt, hash),
    ).resolves.toBe(true);
    await expect(service.verify('wrong password', salt, hash)).resolves.toBe(
      false,
    );
  });

  it('produces a different hash for the same password on each call', async () => {
    const first = await service.hashWithSalt('same-password', 'salt');
    const second = await service.hashWithSalt('same-password', 'salt');

    expect(first).not.toBe(second);
    await expect(service.verify('same-password', 'salt', first)).resolves.toBe(
      true,
    );
    await expect(service.verify('same-password', 'salt', second)).resolves.toBe(
      true,
    );
  });

  it('fails closed when the stored hash is missing', async () => {
    await expect(service.verify('anything', 'salt', null)).resolves.toBe(false);
  });
});
