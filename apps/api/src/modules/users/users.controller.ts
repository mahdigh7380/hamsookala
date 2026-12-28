import { Body, Controller, Get, Param, Patch } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { UsersService } from './users.service';
import {
  CompleteProfileDto,
  UpdatePriceLevelDto,
  UpdateUserStatusDto,
} from './dto/user.dto';
import {
  AuthenticatedUser,
  CurrentUser,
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
  listAll() {
    return this.service.listAll();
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
    return this.service.updateStatus(id, dto.status, admin.id, dto.reason);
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
