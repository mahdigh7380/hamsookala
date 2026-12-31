import { Body, Controller, Get, Post, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Request } from 'express';
import { AuthService } from './auth.service';
import { RefreshTokenDto, RequestOtpDto, VerifyOtpDto } from './dto/auth.dto';
import {
  AuthenticatedUser,
  CurrentUser,
  AllowMembershipStatuses,
  Public,
} from '../../common/decorators/auth.decorators';

@ApiTags('Authentication')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @Post('otp/request')
  @ApiOperation({ summary: 'درخواست کد OTP برای ورود یا ثبت‌نام با شماره موبایل' })
  requestOtp(@Body() dto: RequestOtpDto) {
    return this.authService.requestOtp(dto.phone);
  }

  @Public()
  @Post('otp/verify')
  @ApiOperation({ summary: 'تأیید کد OTP و دریافت توکن‌های JWT' })
  verifyOtp(@Body() dto: VerifyOtpDto, @Req() req: Request) {
    return this.authService.verifyOtp(dto.phone, dto.code, {
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    });
  }

  @Public()
  @Post('refresh')
  @ApiOperation({ summary: 'تمدید Access Token با استفاده از Refresh Token' })
  refresh(@Body() dto: RefreshTokenDto, @Req() req: Request) {
    return this.authService.refreshTokens(dto.refreshToken, {
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    });
  }

  @Post('logout')
  @AllowMembershipStatuses('PENDING', 'APPROVED', 'REJECTED')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'خروج و ابطال Refresh Token' })
  logout(@Body() dto: RefreshTokenDto) {
    return this.authService.revokeRefreshToken(dto.refreshToken);
  }

  @Get('me')
  @AllowMembershipStatuses('PENDING', 'APPROVED', 'REJECTED')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'دریافت اطلاعات کاربر جاری و مجوزهای او' })
  me(@CurrentUser() user: AuthenticatedUser) {
    return user;
  }
}
