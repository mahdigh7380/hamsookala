import { BadRequestException } from '@nestjs/common';
import { UsersService } from './users.service';
import { PrismaService } from '../../common/prisma/prisma.service';
import { PriceLevel } from '@hamsookala/shared';

describe('UsersService', () => {
  it('should block profile completion without referrer when require_referrer is enabled', async () => {
    const prisma: any = {
      user: { findUnique: jest.fn().mockResolvedValue({ id: 'u1', referrerId: null }) },
      systemSetting: { findUnique: jest.fn().mockResolvedValue({ value: true }) },
    };
    const service = new UsersService(prisma as PrismaService);
    await expect(
      service.completeProfile('u1', {
        fullName: 'علی',
        shopName: 'موبایل علی',
        province: 'تهران',
        city: 'تهران',
        address: 'جمهوری',
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('should save a username and resolve a referrer by username first', async () => {
    const current = { id: 'u1', username: 'old_user', referrerId: null, status: 'PENDING' };
    const referrer = { id: 'ref-1', username: 'ref_user', status: 'APPROVED', referrerId: null };
    const prisma: any = {
      user: {
        findUnique: jest.fn(({ where }: any) => Promise.resolve(
          where.id === 'u1' ? current : where.id === 'ref-1' ? referrer : null,
        )),
        findFirst: jest.fn().mockResolvedValue(referrer),
        update: jest.fn().mockResolvedValue({ id: 'u1', username: 'new_user' }),
      },
      systemSetting: { findUnique: jest.fn().mockResolvedValue({ value: false }) },
    };
    const service = new UsersService(prisma as PrismaService);
    await service.completeProfile('u1', {
      username: 'new_user',
      fullName: 'علی',
      shopName: 'موبایل علی',
      province: 'تهران',
      city: 'تهران',
      address: 'جمهوری',
      referrerUsername: 'ref_user',
    });
    expect(prisma.user.findFirst).toHaveBeenCalledWith({ where: { username: 'ref_user' } });
    expect(prisma.user.update).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ username: 'new_user', referrerId: 'ref-1' }),
    }));
  });

  it('should log UserPriceLevelHistory and AuditLog when changing price level', async () => {
    const tx = {
      user: {
        update: jest.fn().mockResolvedValue({ id: 'u1', priceLevel: PriceLevel.LEVEL_1 }),
      },
      userPriceLevelHistory: { create: jest.fn().mockResolvedValue({}) },
      auditLog: { create: jest.fn().mockResolvedValue({}) },
    };
    const prisma: any = {
      user: {
        findUnique: jest.fn().mockResolvedValue({ id: 'u1', priceLevel: PriceLevel.LEVEL_3 }),
      },
      $transaction: jest.fn((cb: any) => cb(tx)),
    };
    const service = new UsersService(prisma as PrismaService);
    await service.updatePriceLevel('u1', PriceLevel.LEVEL_1, 'admin-1', 'مشتری ویژه');

    expect(tx.userPriceLevelHistory.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          oldLevel: PriceLevel.LEVEL_3,
          newLevel: PriceLevel.LEVEL_1,
          changedById: 'admin-1',
        }),
      }),
    );
    expect(tx.auditLog.create).toHaveBeenCalledTimes(1);
  });
});
