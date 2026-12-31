import { Body, Controller, Get, Param, Put } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { IsArray, IsString } from 'class-validator';
import { RbacService } from './rbac.service';
import {
  AuthenticatedUser,
  CurrentUser,
  RequirePermissions,
  Roles,
} from '../../common/decorators/auth.decorators';
import { RoleCode } from '@hamsookala/shared';

class UpdateRolePermissionsDto {
  @IsArray()
  @IsString({ each: true })
  permissionCodes: string[];
}

@ApiTags('RBAC')
@ApiBearerAuth()
// Both administrator roles can inspect the read-only role overview shown in
// the admin dashboard. Only SUPER_ADMIN may change role permissions below.
@Roles(RoleCode.SUPER_ADMIN, RoleCode.ADMIN)
@Controller('admin/rbac')
export class RbacController {
  constructor(private readonly rbacService: RbacService) {}

  @Get('roles')
  @ApiOperation({ summary: 'لیست تمام نقش‌ها و مجوزهای تخصیص‌یافته' })
  listRoles() {
    return this.rbacService.listRoles();
  }

  @Get('permissions')
  @ApiOperation({ summary: 'لیست تمام مجوزهای سیستم' })
  listPermissions() {
    return this.rbacService.listPermissions();
  }

  @Put('roles/:roleId/permissions')
  @Roles(RoleCode.SUPER_ADMIN)
  @RequirePermissions('rbac.manage')
  @ApiOperation({ summary: 'به‌روزرسانی مجوزهای یک نقش' })
  updateRolePermissions(
    @Param('roleId') roleId: string,
    @Body() dto: UpdateRolePermissionsDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.rbacService.updateRolePermissions(roleId, dto.permissionCodes, user.id);
  }
}
