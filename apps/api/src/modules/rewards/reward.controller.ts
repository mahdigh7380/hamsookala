import { Body, Controller, ForbiddenException, Get, Post, Put } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { RoleCode } from '@hamsookala/shared';
import { RewardService } from './reward.service';
import { UpdateRewardSettingsDto } from './dto/reward-settings.dto';
import {
  AuthenticatedUser,
  CurrentUser,
  AllowMembershipStatuses,
  RequirePermissions,
  Roles,
} from '../../common/decorators/auth.decorators';

@ApiTags('30-day rewards')
@ApiBearerAuth()
@Controller('rewards')
export class RewardController {
  constructor(private readonly service: RewardService) {}

  @Get('me')
  @Roles(RoleCode.CUSTOMER)
  @AllowMembershipStatuses('PENDING', 'APPROVED')
  @ApiOperation({ summary: 'وضعیت جایزه و مبلغ خرید در ۳۰ روز گذشته' })
  myReward(@CurrentUser() user: AuthenticatedUser) {
    return this.service.getMyReward(user.id);
  }

  @Post('me/evaluate')
  @Roles(RoleCode.CUSTOMER)
  @ApiOperation({ summary: 'بررسی و در صورت واجد شرایط بودن، اعتبار جایزه ۳۰ روزه' })
  evaluate(@CurrentUser() user: AuthenticatedUser) {
    if (user.status !== 'APPROVED') {
      throw new ForbiddenException('دریافت جایزه فقط برای حساب تاییدشده عضویت فعال است');
    }
    return this.service.evaluateAndCredit(user.id);
  }

  @Get('admin/settings')
  @Roles(RoleCode.SUPER_ADMIN, RoleCode.ADMIN)
  @RequirePermissions('settings.manage')
  @ApiOperation({ summary: 'تنظیمات طرح پاداش ۳۰ روزه' })
  settings() {
    return this.service.getSettings();
  }

  @Put('admin/settings')
  @Roles(RoleCode.SUPER_ADMIN, RoleCode.ADMIN)
  @RequirePermissions('settings.manage')
  @ApiOperation({ summary: 'تغییر سقف خرید و مبلغ جایزه ۳۰ روزه' })
  updateSettings(@Body() dto: UpdateRewardSettingsDto, @CurrentUser() admin: AuthenticatedUser) {
    return this.service.updateSettings(dto, admin.id);
  }
}
