import { BadRequestException, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { AuthService } from './auth.service';
import { PrismaService } from '../../common/prisma/prisma.service';
import { usernameFor } from '@hamsookala/shared';

describe('AuthService', () => {
  let service: AuthService;
  let prisma: any;
  let jwtService: any;
  let config: any;

  beforeEach(() => {
    prisma = {
      otpCode: {
        updateMany: jest.fn().mockResolvedValue({ count: 0 }),
        create: jest.fn().mockResolvedValue({ id: 'otp-1' }),
        findFirst: jest.fn(),
        update: jest.fn().mockResolvedValue({}),
      },
      user: {
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
      },
      role: {
        findUnique: jest.fn(),
      },
      refreshToken: {
        create: jest.fn().mockResolvedValue({}),
        findUnique: jest.fn(),
        update: jest.fn().mockResolvedValue({}),
        updateMany: jest.fn().mockResolvedValue({ count: 1 }),
      },
    };
    jwtService = {
      signAsync: jest.fn().mockResolvedValue('mock-access-token'),
    };
    config = {
      get: jest.fn((key: string, defaultValue?: any) => {
        if (key === 'OTP_PEPPER') return 'test-pepper';
        if (key === 'OTP_DEV_ECHO') return 'true';
        if (key === 'OTP_EXPIRES_SECONDS') return 120;
        return defaultValue;
      }),
    };
    service = new AuthService(
      prisma as PrismaService,
      jwtService as JwtService,
      config as ConfigService,
    );
  });

  it('should keep stored usernames authoritative and use a phone-independent fallback', () => {
    const id = 'cmy91188s001395nz4axzwlud';
    expect(usernameFor({ id, username: 'customer_test' })).toBe('customer_test');
    expect(usernameFor({ id, username: null })).toBe(`user_${id.slice(-12)}`);
  });

  it('should issue an OTP and hash it before storing', async () => {
    const res = await service.requestOtp('09123456789');
    expect(res.devCode).toMatch(/^\d{6}$/);
    expect(prisma.otpCode.create).toHaveBeenCalledTimes(1);
    const storedHash = prisma.otpCode.create.mock.calls[0][0].data.codeHash;
    expect(storedHash).not.toBe(res.devCode);
    expect(storedHash).toHaveLength(64);
  });

  it('should reject OTP verification when no active OTP exists', async () => {
    prisma.otpCode.findFirst.mockResolvedValue(null);
    await expect(service.verifyOtp('09123456789', '123456')).rejects.toThrow(
      BadRequestException,
    );
  });

  it('should reject wrong OTP and increment attempts', async () => {
    prisma.otpCode.findFirst.mockResolvedValue({
      id: 'otp-1',
      phone: '09123456789',
      codeHash: 'a'.repeat(64),
      attempts: 0,
      maxAttempts: 5,
      expiresAt: new Date(Date.now() + 60000),
    });
    await expect(service.verifyOtp('09123456789', '000000')).rejects.toThrow(
      UnauthorizedException,
    );
    expect(prisma.otpCode.update).toHaveBeenCalledWith({
      where: { id: 'otp-1' },
      data: { attempts: { increment: 1 } },
    });
  });

  it('should verify valid OTP and create a new PENDING CUSTOMER user', async () => {
    const otpRes = await service.requestOtp('09123456789');
    const createdHash = prisma.otpCode.create.mock.calls[0][0].data.codeHash;

    prisma.otpCode.findFirst.mockResolvedValue({
      id: 'otp-1',
      phone: '09123456789',
      codeHash: createdHash,
      attempts: 0,
      maxAttempts: 5,
      expiresAt: new Date(Date.now() + 60000),
    });
    prisma.user.findUnique.mockResolvedValue(null);
    prisma.role.findUnique.mockResolvedValue({ id: 'role-cust', code: 'CUSTOMER' });
    prisma.user.create.mockResolvedValue({
      id: 'user-1',
      phone: '09123456789',
      username: 'generated_username',
      fullName: null,
      shopName: null,
      status: 'PENDING',
      priceLevel: 'LEVEL_3',
      role: { code: 'CUSTOMER' },
    });

    const result = await service.verifyOtp('09123456789', otpRes.devCode!);
    expect(result.accessToken).toBe('mock-access-token');
    expect(result.refreshToken).toBeDefined();
    expect(result.user.status).toBe('PENDING');
    expect(result.user.username).toBe('generated_username');
    expect(prisma.user.create.mock.calls[0][0].data.username).toMatch(/^user_[a-f0-9]{16}$/);
    expect(prisma.user.create.mock.calls[0][0].data.username).not.toBe('09123456789');
    expect(result.isNewUser).toBe(true);
    expect(result.requiresProfile).toBe(true);
  });
});
