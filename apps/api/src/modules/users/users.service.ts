import {
  Injectable,
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';
import { PriceLevel, RoleCode, UserStatus, usernameFor } from '@hamsookala/shared';
import { CompleteProfileDto } from './dto/user.dto';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async listAll(admin: { role: string }) {
    const canViewContact = [RoleCode.SUPER_ADMIN, RoleCode.ADMIN].includes(admin.role as RoleCode);
    const select: any = {
      id: true,
      username: true,
      fullName: true,
      shopName: true,
      province: true,
      city: true,
      status: true,
      priceLevel: true,
      isPhoneVerified: true,
      approvedAt: true,
      role: { select: { code: true, nameFa: true } },
      referrer: {
        select: canViewContact
          ? { id: true, username: true, fullName: true, shopName: true, phone: true }
          : { id: true, username: true, fullName: true, shopName: true },
      },
      createdAt: true,
      updatedAt: true,
    };
    if (canViewContact) {
      Object.assign(select, { phone: true, address: true, postalCode: true, guildInfo: true });
    }
    return this.prisma.user.findMany({
      select,
      orderBy: { createdAt: 'desc' },
    });
  }

  private async assertValidReferrer(userId: string, referrerId: string | null) {
    if (!referrerId) return;
    const visited = new Set<string>([userId]);
    let cursor: string | null = referrerId;
    while (cursor) {
      if (visited.has(cursor)) {
        throw new BadRequestException('امکان ثبت این معرف وجود ندارد زیرا شبکه فروش چرخه ایجاد می‌کند');
      }
      visited.add(cursor);
      const node: { id: string; referrerId: string | null } | null = await this.prisma.user.findUnique({
        where: { id: cursor },
        select: { id: true, referrerId: true },
      });
      if (!node) throw new BadRequestException('معرف انتخاب‌شده در سامانه یافت نشد');
      cursor = node.referrerId;
    }
  }

  async completeProfile(userId: string, dto: CompleteProfileDto) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('کاربر یافت نشد');

    const requireReferrerSetting = await this.prisma.systemSetting.findUnique({
      where: { key: 'registration.require_referrer' },
    });
    const isReferrerRequired = Boolean(requireReferrerSetting?.value === true);

    const currentUsername = user.username as string | null | undefined;
    const requestedUsername = dto.username?.trim();
    const username = requestedUsername || usernameFor(user);
    if (requestedUsername && requestedUsername !== currentUsername) {
      const existingUsername = await this.prisma.user.findUnique({ where: { username: requestedUsername } });
      if (existingUsername && existingUsername.id !== userId) {
        throw new ConflictException('این نام کاربری قبلاً استفاده شده است؛ نام دیگری انتخاب کنید');
      }
    }

    let referrerId = user.referrerId;
    const usernameIdentifier = dto.referrerUsername?.trim();
    const phoneIdentifier = dto.referrerPhone?.trim();
    const referrerIdentifier = (usernameIdentifier || phoneIdentifier || '').trim();
    if (referrerIdentifier && !referrerId) {
      // Prefer the new username identifier. The phone lookup remains only as
      // a compatibility path for older registration forms; it is never used
      // as the user's public username.
      let refUser = usernameIdentifier
        ? await this.prisma.user.findFirst({ where: { username: usernameIdentifier } })
        : null;
      if (!refUser) {
        const normalizedPhone = (phoneIdentifier || referrerIdentifier)
          .replace(/[۰-۹]/g, (digit) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(digit)))
          .replace(/[٠-٩]/g, (digit) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit)));
        refUser = await this.prisma.user.findFirst({ where: { phone: normalizedPhone } });
      }
      if (!refUser || refUser.id === userId || refUser.status !== UserStatus.APPROVED) {
        throw new BadRequestException('نام کاربری یا شماره موبایل معرف معتبر یا تاییدشده نیست');
      }
      referrerId = refUser.id;
    }

    if (isReferrerRequired && !referrerId) {
      throw new BadRequestException('ثبت‌نام بدون معرف مجاز نیست');
    }
    await this.assertValidReferrer(userId, referrerId);

    return this.prisma.user.update({
      where: { id: userId },
      data: {
        username,
        fullName: dto.fullName.trim(),
        shopName: dto.shopName.trim(),
        province: dto.province.trim(),
        city: dto.city.trim(),
        address: dto.address.trim(),
        postalCode: dto.postalCode?.trim(),
        guildInfo: dto.guildInfo?.trim(),
        referrerId,
        // A rejected applicant can correct the profile and send it for review
        // again. Approved profiles keep their current approval status.
        status: user.status === UserStatus.REJECTED ? UserStatus.PENDING : user.status,
      },
      select: {
        id: true,
        phone: true,
        username: true,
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
    admin: { id: string; role: string },
    reason?: string,
  ) {
    const user = await this.prisma.user.findUnique({
      where: { id: targetUserId },
      include: { role: true },
    });
    if (!user) throw new NotFoundException('کاربر یافت نشد');
    if (targetUserId === admin.id && status !== UserStatus.APPROVED) {
      throw new BadRequestException('نمی‌توانید حساب خودتان را رد یا مسدود کنید');
    }
    if (user.role.code === RoleCode.SUPER_ADMIN && admin.role !== RoleCode.SUPER_ADMIN) {
      throw new ForbiddenException('فقط مدیر ارشد می‌تواند وضعیت مدیر ارشد را تغییر دهد');
    }

    return this.prisma.$transaction(async (tx: any) => {
      const updated = await tx.user.update({
        where: { id: targetUserId },
        data: {
          status,
          approvedAt: status === UserStatus.APPROVED ? new Date() : null,
          approvedById: status === UserStatus.APPROVED ? admin.id : null,
        },
        select: { id: true, phone: true, username: true, fullName: true, status: true, priceLevel: true },
      });

      await tx.auditLog.create({
        data: {
          actorId: admin.id,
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

  async listRoles() {
    return this.prisma.role.findMany({
      select: { id: true, code: true, nameFa: true },
      orderBy: { createdAt: 'asc' },
    });
  }

  async updateRole(
    targetUserId: string,
    roleCode: RoleCode,
    admin: { id: string; role: string },
  ) {
    const target = await this.prisma.user.findUnique({
      where: { id: targetUserId },
      include: { role: true },
    });
    if (!target) throw new NotFoundException('کاربر یافت نشد');
    if (targetUserId === admin.id && roleCode !== target.role.code) {
      throw new BadRequestException('نمی‌توانید نقش حساب خودتان را کاهش یا تغییر دهید');
    }
    if (target.role.code === RoleCode.SUPER_ADMIN && admin.role !== RoleCode.SUPER_ADMIN) {
      throw new ForbiddenException('فقط مدیر ارشد می‌تواند نقش مدیر ارشد را تغییر دهد');
    }
    if (roleCode === RoleCode.SUPER_ADMIN && admin.role !== RoleCode.SUPER_ADMIN) {
      throw new ForbiddenException('فقط مدیر ارشد می‌تواند نقش مدیر ارشد را به کاربر بدهد');
    }

    const role = await this.prisma.role.findUnique({ where: { code: roleCode } });
    if (!role) throw new NotFoundException('نقش درخواستی یافت نشد');
    if (target.roleId === role.id) return { id: target.id, role: target.role, unchanged: true };

    return this.prisma.$transaction(async (tx: any) => {
      const updated = await tx.user.update({
        where: { id: targetUserId },
        data: { roleId: role.id },
        select: {
          id: true,
          phone: true,
          username: true,
          fullName: true,
          shopName: true,
          status: true,
          role: { select: { code: true, nameFa: true } },
        },
      });
      await tx.auditLog.create({
        data: {
          actorId: admin.id,
          action: 'USER_ROLE_UPDATED',
          entityType: 'User',
          entityId: targetUserId,
          beforeData: { role: target.role.code },
          afterData: { role: role.code },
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
        select: { id: true, phone: true, username: true, fullName: true, priceLevel: true },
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
