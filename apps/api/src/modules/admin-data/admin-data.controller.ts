import { Controller, Delete, Get, Headers, Param } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { RoleCode } from '@hamsookala/shared';
import { AdminDataService } from './admin-data.service';
import { AuthenticatedUser, CurrentUser, RequirePermissions, Roles } from '../../common/decorators/auth.decorators';

@ApiTags('Admin data')
@ApiBearerAuth()
@Controller('admin/data')
@Roles(RoleCode.SUPER_ADMIN, RoleCode.ADMIN)
@RequirePermissions('settings.manage')
export class AdminDataController {
  constructor(private readonly service: AdminDataService) {}

  @Get('overview')
  @ApiOperation({ summary: 'شمارش رکوردهای جدول‌های مجاز برای پنل مدیریت داده' })
  overview() {
    return this.service.overview();
  }

  @Get(':table')
  @ApiOperation({ summary: 'مشاهده ۱۰۰ رکورد از یک جدول مجاز' })
  list(@Param('table') table: string) {
    return this.service.list(table);
  }

  @Delete(':table/:id')
  @ApiOperation({ summary: 'حذف فیزیکی فقط رکوردهای موقت غیرحساس با تایید مدیر' })
  remove(
    @Param('table') table: string,
    @Param('id') id: string,
    @CurrentUser() admin: AuthenticatedUser,
    @Headers('x-confirm-hard-delete') confirmation?: string,
  ) {
    return this.service.remove(table, id, admin.id, confirmation === 'DELETE');
  }
}
