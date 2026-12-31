import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { RoleCode } from '@hamsookala/shared';
import { ReferralService } from './referral.service';
import {
  AuthenticatedUser,
  CurrentUser,
  AllowMembershipStatuses,
  RequirePermissions,
  Roles,
} from '../../common/decorators/auth.decorators';

@ApiTags('Referral network')
@ApiBearerAuth()
@Controller('referral')
export class ReferralController {
  constructor(private readonly service: ReferralService) {}

  @Get('me/tree')
  @AllowMembershipStatuses('PENDING', 'APPROVED')
  @ApiOperation({ summary: 'نمایش درخت معرفی‌کننده‌های کاربر؛ mode=sample برای نسخه آزمایشی' })
  myTree(@CurrentUser() user: AuthenticatedUser, @Query('mode') mode?: string) {
    return this.service.getTree(user.id, mode === 'sample' ? 'sample' : 'real', false);
  }

  @Get('admin/:userId/tree')
  @Roles(RoleCode.SUPER_ADMIN, RoleCode.ADMIN, RoleCode.SALES_MANAGER)
  @RequirePermissions('users.read')
  @ApiOperation({ summary: 'مشاهده درخت معرفی یک مشتری توسط تیم مجاز' })
  adminTree(@Param('userId') userId: string, @CurrentUser() admin: AuthenticatedUser) {
    const canViewPhone = [RoleCode.SUPER_ADMIN, RoleCode.ADMIN].includes(admin.role as RoleCode);
    return this.service.getTree(userId, 'real', canViewPhone);
  }
}
