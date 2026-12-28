import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHmac } from 'crypto';
import { TelegramIntegrationService } from './telegram-integration.service';
import { PrismaService } from '../../common/prisma/prisma.service';

describe('TelegramIntegrationService', () => {
  const secret = 'test-telegram-secret';
  const config: any = {
    get: jest.fn((k: string) => (k === 'TELEGRAM_SYNC_SECRET' ? secret : '')),
  };

  it('should verify valid HMAC-SHA256 signature and reject invalid one', () => {
    const service = new TelegramIntegrationService({} as PrismaService, config as ConfigService);
    const payload = JSON.stringify({ phone: '09123456789', telegramUserId: '12345' });
    const sig = createHmac('sha256', secret).update(payload).digest('hex');

    expect(() => service.assertValidSignature(payload, sig)).not.toThrow();
    expect(() => service.assertValidSignature(payload, 'deadbeef')).toThrow(
      UnauthorizedException,
    );
  });

  it('should reject linking a telegramUserId already bound to another phone', async () => {
    const tx = {
      user: {
        findUnique: jest.fn().mockResolvedValue({
          id: 'u-other',
          phone: '09120000000',
          telegramUserId: '12345',
        }),
      },
    };
    const prisma: any = { $transaction: jest.fn((cb: any) => cb(tx)) };
    const service = new TelegramIntegrationService(prisma as PrismaService, config as ConfigService);

    await expect(
      service.linkAccount({ phone: '09123456789', telegramUserId: '12345' }),
    ).rejects.toThrow(ConflictException);
  });
});
