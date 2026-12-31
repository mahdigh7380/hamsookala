import {
  Injectable,
  BadRequestException,
  UnauthorizedException,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { createHash, randomInt, randomBytes, timingSafeEqual } from 'crypto';
import { PrismaService } from '../../common/prisma/prisma.service';
import { RoleCode, usernameFor } from '@hamsookala/shared';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
  ) {}

  private hashWithPepper(value: string): string {
    const pepper = this.config.get<string>('OTP_PEPPER', 'dev_otp_pepper_change_me');
    return createHash('sha256').update(`${value}:${pepper}`).digest('hex');
  }

  private normalizePhone(phone: string): string {
    return String(phone ?? '')
      .replace(/[۰-۹]/g, (digit) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(digit)))
      .replace(/[٠-٩]/g, (digit) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit)));
  }

  private safeCompareHex(a: string, b: string): boolean {
    const bufA = Buffer.from(a, 'hex');
    const bufB = Buffer.from(b, 'hex');
    if (bufA.length !== bufB.length) return false;
    return timingSafeEqual(bufA, bufB);
  }

  async requestOtp(phone: string) {
    phone = this.normalizePhone(phone);
    const ttlSeconds = Number(this.config.get<number>('OTP_EXPIRES_SECONDS', 120));
    const code = randomInt(100000, 1000000).toString();
    const codeHash = this.hashWithPepper(`${phone}:${code}`);
    const expiresAt = new Date(Date.now() + ttlSeconds * 1000);

    await this.prisma.otpCode.updateMany({
      where: { phone, consumedAt: null },
      data: { consumedAt: new Date() },
    });

    await this.prisma.otpCode.create({
      data: { phone, codeHash, expiresAt },
    });

    const devEcho = this.config.get<string>('OTP_DEV_ECHO', 'false') === 'true';
    this.logger.log(`OTP issued for ${phone} (expires in ${ttlSeconds}s)`);

    return {
      message: 'کد تأیید ارسال شد',
      expiresInSeconds: ttlSeconds,
      ...(devEcho ? { devCode: code } : {}),
    };
  }

  async verifyOtp(phone: string, code: string, meta?: { ip?: string; userAgent?: string }) {
    phone = this.normalizePhone(phone);
    code = this.normalizePhone(code);
    const record = await this.prisma.otpCode.findFirst({
      where: { phone, consumedAt: null },
      orderBy: { createdAt: 'desc' },
    });

    if (!record) {
      throw new BadRequestException('کد تأیید معتبری یافت نشد. لطفاً مجدداً درخواست دهید');
    }

    if (record.expiresAt.getTime() < Date.now()) {
      throw new BadRequestException('کد تأیید منقضی شده است');
    }

    if (record.attempts >= record.maxAttempts) {
      throw new BadRequestException('تعداد تلاش‌های ناموفق بیش از حد مجاز است');
    }

    const providedHash = this.hashWithPepper(`${phone}:${code}`);
    if (!this.safeCompareHex(record.codeHash, providedHash)) {
      await this.prisma.otpCode.update({
        where: { id: record.id },
        data: { attempts: { increment: 1 } },
      });
      throw new UnauthorizedException('کد تأیید اشتباه است');
    }

    await this.prisma.otpCode.update({
      where: { id: record.id },
      data: { consumedAt: new Date() },
    });

    let user = await this.prisma.user.findUnique({
      where: { phone },
      include: { role: true },
    });
    let isNewUser = false;

    if (!user) {
      const customerRole = await this.prisma.role.findUnique({
        where: { code: RoleCode.CUSTOMER },
      });
      if (!customerRole) {
        throw new BadRequestException('نقش پیش‌فرض مشتری یافت نشد. لطفاً Seed را اجرا کنید');
      }
      isNewUser = true;
      user = await this.prisma.user.create({
        data: {
          phone,
          username: `user_${randomBytes(8).toString('hex')}`,
          roleId: customerRole.id,
          isPhoneVerified: true,
        },
        include: { role: true },
      });
    } else if (!user.isPhoneVerified) {
      user = await this.prisma.user.update({
        where: { id: user.id },
        data: { isPhoneVerified: true },
        include: { role: true },
      });
    }

    if (user.status === 'BLOCKED') {
      throw new UnauthorizedException('حساب کاربری شما مسدود شده است');
    }

    const tokens = await this.issueTokenPair(user.id, user.phone, user.role.code, meta);
    return {
      user: {
        id: user.id,
        phone: user.phone,
        username: usernameFor(user),
        fullName: user.fullName,
        shopName: user.shopName,
        role: user.role.code,
        status: user.status,
        priceLevel: user.priceLevel,
      },
      isNewUser,
      requiresProfile: isNewUser || (
        user.role.code === RoleCode.CUSTOMER && (!user.fullName || !user.shopName)
      ),
      ...tokens,
    };
  }

  async refreshTokens(refreshToken: string, meta?: { ip?: string; userAgent?: string }) {
    const tokenHash = this.hashWithPepper(refreshToken);
    const stored = await this.prisma.refreshToken.findUnique({
      where: { tokenHash },
      include: { user: { include: { role: true } } },
    });

    if (!stored || stored.revokedAt || stored.expiresAt.getTime() < Date.now()) {
      throw new UnauthorizedException('Refresh Token نامعتبر یا منقضی است');
    }

    if (stored.user.status === 'BLOCKED') {
      throw new UnauthorizedException('حساب کاربری مسدود است');
    }

    await this.prisma.refreshToken.update({
      where: { id: stored.id },
      data: { revokedAt: new Date() },
    });

    return this.issueTokenPair(stored.user.id, stored.user.phone, stored.user.role.code, meta);
  }

  async revokeRefreshToken(refreshToken: string) {
    const tokenHash = this.hashWithPepper(refreshToken);
    await this.prisma.refreshToken.updateMany({
      where: { tokenHash, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    return { message: 'خروج با موفقیت انجام شد' };
  }

  private async issueTokenPair(
    userId: string,
    phone: string,
    role: string,
    meta?: { ip?: string; userAgent?: string },
  ) {
    const accessToken = await this.jwtService.signAsync(
      { sub: userId, phone, role },
      {
        secret: this.config.get<string>('JWT_ACCESS_SECRET', 'dev_access_secret_change_me'),
        expiresIn: this.config.get<string>('JWT_ACCESS_EXPIRES_IN', '15m'),
      },
    );

    const rawRefresh = randomBytes(48).toString('hex');
    const tokenHash = this.hashWithPepper(rawRefresh);
    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

    await this.prisma.refreshToken.create({
      data: {
        userId,
        tokenHash,
        expiresAt,
        ipAddress: meta?.ip,
        userAgent: meta?.userAgent,
      },
    });

    return { accessToken, refreshToken: rawRefresh };
  }
}
