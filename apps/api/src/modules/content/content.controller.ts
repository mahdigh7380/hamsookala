import { Body, Controller, Get, Put } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ContentService } from './content.service';
import { AuthenticatedUser, CurrentUser, Public, RequirePermissions, Roles } from '../../common/decorators/auth.decorators';
import { RoleCode } from '@hamsookala/shared';

@ApiTags('Site content')
@Controller('content')
export class ContentController {
  constructor(private readonly service: ContentService) {}

  @Public()
  @Get('site')
  @ApiOperation({ summary: 'محتوای عمومی بنرها، متن‌ها و بخش‌های سایت' })
  getSite() {
    return this.service.getSite();
  }

  @Put('site')
  @Roles(RoleCode.SUPER_ADMIN, RoleCode.ADMIN)
  @RequirePermissions('content.write')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'ویرایش دستی محتوای عمومی سایت' })
  updateSite(@Body() data: unknown, @CurrentUser() admin: AuthenticatedUser) {
    return this.service.updateSite(data, admin.id);
  }
}
