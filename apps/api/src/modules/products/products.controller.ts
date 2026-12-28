import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ProductsService } from './products.service';
import { CreateProductDto, UpdateProductDto } from './dto/product.dto';
import {
  AuthenticatedUser,
  CurrentUser,
  Public,
  RequirePermissions,
  Roles,
} from '../../common/decorators/auth.decorators';
import { RoleCode } from '@hamsookala/shared';

@ApiTags('Products')
@ApiBearerAuth()
@Controller('products')
export class ProductsController {
  constructor(private readonly service: ProductsService) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'لیست محصولات (مهمان بدون قیمت؛ مشتری تأییدشده با قیمت سطح خود)' })
  list(
    @CurrentUser() user: AuthenticatedUser | undefined,
    @Query('search') search?: string,
    @Query('categoryId') categoryId?: string,
  ) {
    return this.service.listForCustomer(user, search, categoryId);
  }

  @Post()
  @Roles(RoleCode.SUPER_ADMIN, RoleCode.ADMIN)
  @RequirePermissions('products.write')
  @ApiOperation({ summary: 'افزودن دستی محصول جدید' })
  create(@Body() dto: CreateProductDto, @CurrentUser() user: AuthenticatedUser) {
    return this.service.create(dto, user.id);
  }

  @Patch(':id')
  @Roles(RoleCode.SUPER_ADMIN, RoleCode.ADMIN)
  @RequirePermissions('products.write')
  @ApiOperation({ summary: 'ویرایش محصول و ثبت تاریخچه تغییر قیمت' })
  update(
    @Param('id') id: string,
    @Body() dto: UpdateProductDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.service.update(id, dto, user.id);
  }

  @Delete(':id')
  @Roles(RoleCode.SUPER_ADMIN, RoleCode.ADMIN)
  @RequirePermissions('products.write')
  @ApiOperation({ summary: 'حذف منطقی (غیرفعال‌سازی) محصول' })
  remove(@Param('id') id: string) {
    return this.service.softDelete(id);
  }
}
