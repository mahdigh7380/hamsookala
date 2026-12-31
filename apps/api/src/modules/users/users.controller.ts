import { Body, Controller, Get, Param, Patch } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { UsersService } from './users.service';
import {
  CompleteProfileDto,
  UpdatePriceLevelDto,
  UpdateUserRoleDto,
  UpdateUserStatusDto,
} from './dto/user.dto';
import {
  AuthenticatedUser,
  CurrentUser,
  AllowMembershipStatuses,
  RequirePermissions,
  Roles,
} from '../../common/decorators/auth.decorators';
import { RoleCode } from '@hamsookala/shared';

@ApiTags('Users & Customers')
@ApiBearerAuth()
@Controller('users')
export class UsersController {
  constructor(private readonly service: UsersService) {}

  @Patch('me/profile')
  @AllowMembershipStatuses('PENDING', 'APPROVED', 'REJECTED')
  @ApiOperation({ summary: 'تکمیل اطلاعات ثبت‌نام مغازه‌دار / همکار' })
  completeProfile(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CompleteProfileDto,
  ) {
    return this.service.completeProfile(user.id, dto);
  }

  @Get('admin')
  @Roles(RoleCode.SUPER_ADMIN, RoleCode.ADMIN, RoleCode.ACCOUNTANT, RoleCode.SALES_MANAGER)
  @RequirePermissions('users.read')
  @ApiOperation({ summary: 'لیست تمام کاربران و مشتریان برای پنل مدیریت' })
  listAll(@CurrentUser() admin: AuthenticatedUser) {
    return this.service.listAll(admin);
  }

  @Get('admin/roles')
  @Roles(RoleCode.SUPER_ADMIN, RoleCode.ADMIN)
  @RequirePermissions('users.read')
  @ApiOperation({ summary: 'لیست نقش‌های قابل انتساب به کاربران برای مدیر' })
  listAssignableRoles() {
    return this.service.listRoles();
  }

  @Patch('admin/:id/status')
  @Roles(RoleCode.SUPER_ADMIN, RoleCode.ADMIN)
  @RequirePermissions('users.approve')
  @ApiOperation({ summary: 'تأیید، رد یا مسدود کردن کاربر توسط مدیر' })
  updateStatus(
    @Param('id') id: string,
    @Body() dto: UpdateUserStatusDto,
    @CurrentUser() admin: AuthenticatedUser,
  ) {
    return this.service.updateStatus(id, dto.status, admin, dto.reason);
  }

  @Patch('admin/:id/role')
  @Roles(RoleCode.SUPER_ADMIN, RoleCode.ADMIN)
  @RequirePermissions('users.approve')
  @ApiOperation({ summary: 'تغییر نقش کاربر با ثبت تاریخچه و محافظت از نقش مدیر ارشد' })
  updateRole(
    @Param('id') id: string,
    @Body() dto: UpdateUserRoleDto,
    @CurrentUser() admin: AuthenticatedUser,
  ) {
    return this.service.updateRole(id, dto.roleCode, admin);
  }

  @Patch('admin/:id/price-level')
  @Roles(RoleCode.SUPER_ADMIN, RoleCode.ADMIN)
  @RequirePermissions('users.price_level.update')
  @ApiOperation({ summary: 'تغییر سطح قیمت مشتری همراه با ثبت تاریخچه' })
  updatePriceLevel(
    @Param('id') id: string,
    @Body() dto: UpdatePriceLevelDto,
    @CurrentUser() admin: AuthenticatedUser,
  ) {
    return this.service.updatePriceLevel(id, dto.priceLevel, admin.id, dto.reason);
  }
}
