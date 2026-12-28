import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';

export interface ReferralTreeNode {
  id: string;
  fullName: string | null;
  shopName: string | null;
  phone: string;
  children: ReferralTreeNode[];
}

@Injectable()
export class ReferralService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Walks up the ancestor chain of `candidateReferrerId` to ensure
   * assigning it as referrer of `userId` will NOT create a cycle.
   */
  private async assertNoCycle(userId: string, candidateReferrerId: string) {
    if (userId === candidateReferrerId) {
      throw new BadRequestException('کاربر نمی‌تواند معرف خودش باشد');
    }

    const visited = new Set<string>([userId]);
    let cursor: string | null = candidateReferrerId;

    while (cursor) {
      if (visited.has(cursor)) {
        throw new BadRequestException(
          'امکان ثبت این معرف وجود ندارد زیرا در شبکه فروش چرخه ایجاد می‌کند',
        );
      }
      visited.add(cursor);

      const node: { referrerId: string | null } | null =
        await this.prisma.user.findUnique({
          where: { id: cursor },
          select: { referrerId: true },
        });
      cursor = node?.referrerId ?? null;
    }
  }

  async changeReferrer(
    userId: string,
    newReferrerId: string | null,
    adminId: string,
    reason?: string,
  ) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('کاربر یافت نشد');

    if (newReferrerId) {
      const target = await this.prisma.user.findUnique({ where: { id: newReferrerId } });
      if (!target) throw new NotFoundException('معرف جدید یافت نشد');
      await this.assertNoCycle(userId, newReferrerId);
    }

    return this.prisma.$transaction(async (tx: any) => {
      const updated = await tx.user.update({
        where: { id: userId },
        data: { referrerId: newReferrerId },
        select: { id: true, phone: true, referrerId: true },
      });

      await tx.referralHistory.create({
        data: {
          userId,
          oldReferrerId: user.referrerId,
          newReferrerId,
          changedById: adminId,
          reason,
        },
      });

      await tx.auditLog.create({
        data: {
          actorId: adminId,
          action: 'REFERRAL_CHANGED',
          entityType: 'User',
          entityId: userId,
          beforeData: { referrerId: user.referrerId },
          afterData: { referrerId: newReferrerId, reason },
        },
      });

      return updated;
    });
  }

  async getTwoLevelUpline(userId: string): Promise<{
    level1ReferrerId: string | null;
    level2ReferrerId: string | null;
  }> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { referrerId: true },
    });
    const level1ReferrerId = user?.referrerId ?? null;
    if (!level1ReferrerId) {
      return { level1ReferrerId: null, level2ReferrerId: null };
    }

    const level1 = await this.prisma.user.findUnique({
      where: { id: level1ReferrerId },
      select: { referrerId: true },
    });
    return {
      level1ReferrerId,
      level2ReferrerId: level1?.referrerId ?? null,
    };
  }
}
