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

  it('should expose usernames in the real referral tree without exposing phone numbers', async () => {
    const users = [
      { id: 'root', username: 'root_user', fullName: 'ریشه', shopName: null, phone: '09100000001', status: 'APPROVED', referrerId: null },
      { id: 'child', username: null, fullName: 'زیرمجموعه', shopName: null, phone: '09100000002', status: 'APPROVED', referrerId: 'root' },
    ];
    const prisma: any = {
      user: { findMany: jest.fn().mockResolvedValue(users) },
      commission: { findMany: jest.fn().mockResolvedValue([]) },
    };
    const service = new ReferralService(prisma as PrismaService);
    const result = await service.getTree('root');
    expect(result.root.username).toBe('root_user');
    expect(result.root.children[0].username).toBe('user_child');
    expect(result.root.children[0].phone).toBeUndefined();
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
