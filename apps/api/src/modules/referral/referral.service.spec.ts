import { BadRequestException } from '@nestjs/common';
import { ReferralService } from './referral.service';
import { PrismaService } from '../../common/prisma/prisma.service';

describe('ReferralService', () => {
  it('should prevent self-referral cycle', async () => {
    const prisma: any = {
      user: { findUnique: jest.fn().mockResolvedValue({ id: 'u1', referrerId: null }) },
    };
    const service = new ReferralService(prisma as PrismaService);
    await expect(service.changeReferrer('u1', 'u1', 'admin-1')).rejects.toThrow(
      BadRequestException,
    );
  });

  it('should prevent indirect cycle (A -> B -> C, trying to set A.referrer = C)', async () => {
    const users: Record<string, any> = {
      A: { id: 'A', referrerId: null },
      B: { id: 'B', referrerId: 'A' },
      C: { id: 'C', referrerId: 'B' },
    };
    const prisma: any = {
      user: {
        findUnique: jest.fn(({ where }: any) => Promise.resolve(users[where.id] ?? null)),
      },
    };
    const service = new ReferralService(prisma as PrismaService);
    await expect(service.changeReferrer('A', 'C', 'admin-1')).rejects.toThrow(
      BadRequestException,
    );
  });

  it('should return two-level upline accurately', async () => {
    const users: Record<string, any> = {
      C: { referrerId: 'B' },
      B: { referrerId: 'A' },
      A: { referrerId: null },
    };
    const prisma: any = {
      user: {
        findUnique: jest.fn(({ where }: any) => Promise.resolve(users[where.id] ?? null)),
      },
    };
    const service = new ReferralService(prisma as PrismaService);
    const upline = await service.getTwoLevelUpline('C');
    expect(upline).toEqual({ level1ReferrerId: 'B', level2ReferrerId: 'A' });
  });
});
