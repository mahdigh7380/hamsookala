import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';
import { PriceLevel, UserStatus } from '@hamsookala/shared';
import { CompleteProfileDto } from './dto/user.dto';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async listAll() {
    return this.prisma.user.findMany({
      select: {
        id: true,
        phone: true,
        fullName: true,
        shopName: true,
        status: true,
        priceLevel: true,
        role: { select: { code: true, nameFa: true } },
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async completeProfile(userId: string, dto: CompleteProfileDto) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('کاربر یافت نشد');

    const requireReferrerSetting = await this.prisma.systemSetting.findUnique({
      where: { key: 'registration.require_referrer' },
    });
    const isReferrerRequired = Boolean(requireReferrerSetting?.value === true);

    let referrerId = user.referrerId;
    if (dto.referrerPhone && !referrerId) {
      const refUser = await this.prisma.user.findUnique({
        where: { phone: dto.referrerPhone.trim() },
      });
      if (!refUser || refUser.id === userId) {
        throw new BadRequestException('شماره موبایل معرف نامعتبر است');
      }
      referrerId = refUser.id;
    }

    if (isReferrerRequired && !referrerId) {
      throw new BadRequestException('ثبت‌نام بدون معرف مجاز نیست');
    }

    return this.prisma.user.update({
      where: { id: userId },
      data: {
        fullName: dto.fullName.trim(),
        shopName: dto.shopName.trim(),
        province: dto.province.trim(),
        city: dto.city.trim(),
        address: dto.address.trim(),
        postalCode: dto.postalCode?.trim(),
        guildInfo: dto.guildInfo?.trim(),
        referrerId,
      },
      select: {
        id: true,
        phone: true,
        fullName: true,
        shopName: true,
        province: true,
        city: true,
        status: true,
        priceLevel: true,
        referrerId: true,
      },
    });
  }

  async updateStatus(
    targetUserId: string,
    status: UserStatus,
    adminId: string,
    reason?: string,
  ) {
    const user = await this.prisma.user.findUnique({ where: { id: targetUserId } });
    if (!user) throw new NotFoundException('کاربر یافت نشد');

    return this.prisma.$transaction(async (tx: any) => {
      const updated = await tx.user.update({
        where: { id: targetUserId },
        data: {
          status,
          ...(status === UserStatus.APPROVED
            ? { approvedAt: new Date(), approvedById: adminId }
            : {}),
        },
        select: { id: true, phone: true, fullName: true, status: true, priceLevel: true },
      });

      await tx.auditLog.create({
        data: {
          actorId: adminId,
          action: 'USER_STATUS_UPDATED',
          entityType: 'User',
          entityId: targetUserId,
          beforeData: { status: user.status },
          afterData: { status, reason },
        },
      });
      return updated;
    });
  }

  async updatePriceLevel(
    targetUserId: string,
    newLevel: PriceLevel,
    adminId: string,
    reason?: string,
  ) {
    const user = await this.prisma.user.findUnique({ where: { id: targetUserId } });
    if (!user) throw new NotFoundException('کاربر یافت نشد');

    if (user.priceLevel === newLevel) {
      return { id: user.id, priceLevel: user.priceLevel, unchanged: true };
    }

    return this.prisma.$transaction(async (tx: any) => {
      const updated = await tx.user.update({
        where: { id: targetUserId },
        data: { priceLevel: newLevel },
        select: { id: true, phone: true, fullName: true, priceLevel: true },
      });

      await tx.userPriceLevelHistory.create({
        data: {
          userId: targetUserId,
          oldLevel: user.priceLevel,
          newLevel,
          changedById: adminId,
          reason,
        },
      });

      await tx.auditLog.create({
        data: {
          actorId: adminId,
          action: 'USER_PRICE_LEVEL_UPDATED',
          entityType: 'User',
          entityId: targetUserId,
          beforeData: { priceLevel: user.priceLevel },
          afterData: { priceLevel: newLevel, reason },
        },
      });

      return updated;
    });
  }
}
