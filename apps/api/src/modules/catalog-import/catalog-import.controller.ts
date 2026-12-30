import {
  BadRequestException,
  Body,
  Controller,
  Param,
  Post,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiBody, ApiConsumes, ApiOperation, ApiTags } from '@nestjs/swagger';
import { IsArray, IsIn, IsString } from 'class-validator';
import { CatalogImportService, ImportMode } from './catalog-import.service';
import { readWorkbookRows } from './excel-import.util';
import { storeEmbeddedImages } from './excel-images.util';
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
  rows: Array<Record<string, unknown> | unknown[]>;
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

  @Post('upload')
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 50 * 1024 * 1024 } }))
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['file'],
      properties: {
        file: { type: 'string', format: 'binary' },
        mode: { type: 'string', enum: ['PARTIAL', 'FULL_LIST'], default: 'PARTIAL' },
      },
    },
  })
  @ApiOperation({ summary: 'آپلود فایل Excel و ساخت پیش‌نمایش ایمپورت' })
  async upload(
    @UploadedFile() file: Express.Multer.File,
    @Body('mode') mode: ImportMode = 'PARTIAL',
    @CurrentUser() admin: AuthenticatedUser,
  ) {
    if (!file?.buffer) throw new BadRequestException('فایل Excel ارسال نشده است');
    if (!['PARTIAL', 'FULL_LIST'].includes(mode)) {
      throw new BadRequestException('حالت ایمپورت باید PARTIAL یا FULL_LIST باشد');
    }
    let rows: Array<Record<string, unknown> | unknown[]>;
    try {
      rows = readWorkbookRows(file.buffer);
    } catch (caught) {
      throw new BadRequestException(caught instanceof Error ? caught.message : 'خواندن فایل Excel انجام نشد');
    }
    let embeddedImages = new Map<number, string[]>();
    try {
      embeddedImages = storeEmbeddedImages(file.buffer, rows as unknown[][]);
    } catch (caught) {
      // Legacy .xls files do not contain an XLSX drawing container. Their rows
      // can still be imported; only embedded images are skipped.
      if (!/\.xls$/i.test(file.originalname || '')) {
        throw new BadRequestException(caught instanceof Error ? caught.message : 'استخراج تصاویر Excel انجام نشد');
      }
    }
    const rowsWithImages = rows.map((row, index) => {
      const urls = embeddedImages.get(index + 1);
      if (urls?.length && Array.isArray(row)) Object.assign(row, { embeddedImages: urls });
      return row;
    });
    return this.service.createPreview(file.originalname, mode, rowsWithImages, admin.id);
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
