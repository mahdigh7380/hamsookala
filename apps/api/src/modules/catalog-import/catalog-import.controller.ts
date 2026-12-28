import { Body, Controller, Param, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { IsArray, IsIn, IsString } from 'class-validator';
import { CatalogImportService, ImportMode } from './catalog-import.service';
import {
  AuthenticatedUser,
  CurrentUser,
  RequirePermissions,
  Roles,
} from '../../common/decorators/auth.decorators';
import { RoleCode } from '@hamsookala/shared';

class PreviewCatalogImportDto {
  @IsString()
  fileName: string;

  @IsIn(['PARTIAL', 'FULL_LIST'])
  mode: ImportMode;

  @IsArray()
  rows: Array<Record<string, unknown>>;
}

@ApiTags('Catalog Import')
@ApiBearerAuth()
@Roles(RoleCode.SUPER_ADMIN, RoleCode.ADMIN)
@RequirePermissions('catalog.import')
@Controller('admin/catalog-import')
export class CatalogImportController {
  constructor(private readonly service: CatalogImportService) {}

  @Post('preview')
  @ApiOperation({ summary: 'پیش‌نمایش تغییرات لیست قیمت Excel قبل از اعمال اتمیک' })
  preview(
    @Body() dto: PreviewCatalogImportDto,
    @CurrentUser() admin: AuthenticatedUser,
  ) {
    return this.service.createPreview(dto.fileName, dto.mode, dto.rows, admin.id);
  }

  @Post(':batchId/commit')
  @ApiOperation({ summary: 'اعمال اتمیک تغییرات لیست قیمت تأییدشده' })
  commit(
    @Param('batchId') batchId: string,
    @CurrentUser() admin: AuthenticatedUser,
  ) {
    return this.service.commitBatch(batchId, admin.id);
  }
}
