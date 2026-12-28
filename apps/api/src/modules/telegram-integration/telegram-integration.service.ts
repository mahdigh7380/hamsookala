import {
  Injectable,
  BadRequestException,
  ConflictException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHmac, timingSafeEqual } from 'crypto';
import { PrismaService } from '../../common/prisma/prisma.service';

export interface LinkTelegramDto {
  phone: string;
  telegramUserId: string;
  telegramUsername?: string;
}

@Injectable()
export class TelegramIntegrationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  verifySignature(payload: string, signatureHex: string): boolean {
    const secret = this.config.get<string>('TELEGRAM_SYNC_SECRET', '');
    if (!secret || !signatureHex) return false;

    const expected = createHmac('sha256', secret).update(payload).digest('hex');
    const a = Buffer.from(expected, 'hex');
    const b = Buffer.from(signatureHex, 'hex');
    if (a.length !== b.length) return false;
    return timingSafeEqual(a, b);
  }

  assertValidSignature(payload: string, signatureHex: string) {
    if (!this.verifySignature(payload, signatureHex)) {
      throw new UnauthorizedException('امضای دیجیتال درخواست ربات تلگرام نامعتبر است');
    }
  }

  async linkAccount(dto: LinkTelegramDto) {
    const phone = dto.phone.trim();
    const telegramUserId = String(dto.telegramUserId).trim();

    if (!/^09\d{9}$/.test(phone)) {
      throw new BadRequestException('شماره موبایل معتبر نیست');
    }

    return this.prisma.$transaction(async (tx: any) => {
      const existingByTg = await tx.user.findUnique({
        where: { telegramUserId },
      });
      if (existingByTg && existingByTg.phone !== phone) {
        throw new ConflictException(
          'این حساب تلگرام قبلاً به شماره موبایل دیگری متصل شده است',
        );
      }

      const user = await tx.user.findUnique({ where: { phone } });
      if (!user) {
        throw new BadRequestException(
          'کاربری با این شماره موبایل در سامانه مرکزی یافت نشد',
        );
      }

      const updated = await tx.user.update({
        where: { id: user.id },
        data: {
          telegramUserId,
          telegramUsername: dto.telegramUsername?.trim() ?? user.telegramUsername,
        },
        select: {
          id: true,
          phone: true,
          telegramUserId: true,
          telegramUsername: true,
          status: true,
        },
      });

      await tx.outboxEvent.create({
        data: {
          eventType: 'TELEGRAM_ACCOUNT_LINKED',
          aggregateId: user.id,
          payload: {
            userId: user.id,
            phone: user.phone,
            telegramUserId,
          },
        },
      });

      return updated;
    });
  }
}
