import Decimal from 'decimal.js';
import { ExchangeRateService } from './exchange-rate.service';
import { ExchangeRateProvider } from './exchange-rate.provider';
import { PrismaService } from '../../common/prisma/prisma.service';

describe('ExchangeRateService', () => {
  it('should keep last valid rate and log FAILED record when TGJU is unavailable', async () => {
    const prisma: any = {
      exchangeRate: {
        findFirst: jest.fn().mockResolvedValue({
          rate: '78000',
          source: 'MANUAL',
          createdAt: new Date(),
        }),
        create: jest.fn().mockResolvedValue({}),
      },
    };
    const failingProvider: ExchangeRateProvider = {
      fetchAedToToman: jest.fn().mockResolvedValue({
        ok: false,
        source: 'TGJU',
        error: 'Network timeout',
      }),
    };

    const service = new ExchangeRateService(prisma as PrismaService, failingProvider);
    const res: any = await service.syncFromProvider('admin-1');

    expect(res.status).toBe('FAILED');
    expect(res.keptLastValidRate).toBe('78000.0000');
    expect(prisma.exchangeRate.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ status: 'FAILED', source: 'TGJU' }),
      }),
    );
  });

  it('should persist SUCCESS rate when provider returns a valid Decimal', async () => {
    const prisma: any = {
      exchangeRate: {
        create: jest.fn().mockImplementation(({ data }: any) => Promise.resolve(data)),
      },
    };
    const okProvider: ExchangeRateProvider = {
      fetchAedToToman: jest.fn().mockResolvedValue({
        ok: true,
        source: 'TGJU',
        rateToman: new Decimal('79500'),
      }),
    };

    const service = new ExchangeRateService(prisma as PrismaService, okProvider);
    const res: any = await service.syncFromProvider('admin-1');

    expect(res.status).toBe('SUCCESS');
    expect(res.rate).toBe('79500.0000');
  });
});
