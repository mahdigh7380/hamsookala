import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import Decimal from 'decimal.js';
import { usernameFor } from '@hamsookala/shared';
import { PrismaService } from '../../common/prisma/prisma.service';

export interface ReferralTreeNode {
  id: string;
  username?: string;
  fullName: string | null;
  shopName: string | null;
  phone?: string;
  status?: string;
  isSample?: boolean;
  children: ReferralTreeNode[];
}

export interface ReferralTreeResult {
  mode: 'real' | 'sample';
  isSample: boolean;
  root: ReferralTreeNode;
  stats: {
    directReferrals: number;
    totalReferrals: number;
    commissionToman: string;
  };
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
        select: { id: true, phone: true, username: true, referrerId: true },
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

  private sampleTree(): ReferralTreeResult {
    const node = (id: string, name: string, shop: string, children: ReferralTreeNode[] = []): ReferralTreeNode => ({
      id,
      username: `sample_${id}`,
      fullName: name,
      shopName: shop,
      status: 'APPROVED',
      isSample: true,
      children,
    });
    return {
      mode: 'sample',
      isSample: true,
      root: node('sample-root', 'مشتری نمونه', 'موبایل نمونه', [
        node('sample-1', 'علی رضایی', 'موبایل علی', [node('sample-1-1', 'سارا احمدی', 'لوازم موبایل سارا')]),
        node('sample-2', 'محمد کریمی', 'کریمی شاپ'),
      ]),
      stats: { directReferrals: 2, totalReferrals: 3, commissionToman: '125000' },
    };
  }

  async getTree(userId: string, mode: 'real' | 'sample' = 'real', includePhone = false): Promise<ReferralTreeResult> {
    if (mode === 'sample') return this.sampleTree();

    const users: any[] = await this.prisma.user.findMany({
      select: {
        id: true,
        username: true,
        fullName: true,
        shopName: true,
        phone: true,
        status: true,
        referrerId: true,
      },
    });
    const byId = new Map<string, any>(users.map((user) => [user.id, user]));
    const root = byId.get(userId);
    if (!root) throw new NotFoundException('کاربر یافت نشد');

    const visited = new Set<string>();
    const build = (node: any, depth: number): ReferralTreeNode => {
      if (visited.has(node.id)) {
        return {
          id: node.id,
          username: usernameFor(node),
          fullName: node.fullName,
          shopName: node.shopName,
          ...(includePhone ? { phone: node.phone } : {}),
          status: node.status,
          children: [],
        };
      }
      visited.add(node.id);
      const children = depth >= 3 ? [] : users
        .filter((candidate) => candidate.referrerId === node.id)
        .map((candidate) => build(candidate, depth + 1));
      return {
        id: node.id,
        username: usernameFor(node),
        fullName: node.fullName,
        shopName: node.shopName,
        ...(includePhone ? { phone: node.phone } : {}),
        status: node.status,
        children,
      };
    };

    const isDescendant = (candidateId: string, ancestorId: string) => {
      const seen = new Set<string>();
      let cursor = byId.get(candidateId)?.referrerId || null;
      while (cursor) {
        if (cursor === ancestorId) return true;
        if (seen.has(cursor)) return false;
        seen.add(cursor);
        cursor = byId.get(cursor)?.referrerId || null;
      }
      return false;
    };
    const commissions: any[] = await this.prisma.commission.findMany({
      where: { beneficiaryId: userId, type: 'EARNED' },
      select: { amount: true },
    });
    const commissionToman = commissions.reduce(
      (total, item) => total.plus(item.amount.toString()),
      new Decimal(0),
    ).toFixed(0);

    return {
      mode: 'real',
      isSample: false,
      root: build(root, 0),
      stats: {
        directReferrals: users.filter((user) => user.referrerId === userId).length,
        totalReferrals: users.filter((user) => user.id !== userId && isDescendant(user.id, userId)).length,
        commissionToman,
      },
    };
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
