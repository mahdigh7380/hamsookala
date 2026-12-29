import {
  Body,
  Controller,
  Delete,
  Get,
  NotFoundException,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ProductsService } from './products.service';
import { CreateProductDto, UpdateProductDto } from './dto/product.dto';
import { CatalogQueryDto } from './dto/catalog-query.dto';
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
  @ApiOperation({ summary: 'لیست محصولات؛ قیمت فقط برای کاربر تاییدشده' })
  list(
    @CurrentUser() user: AuthenticatedUser | undefined,
    @Query('search') search?: string,
    @Query('categoryId') categoryId?: string,
  ) {
    return this.service.listForCustomer(user, search, categoryId);
  }

  @Public()
  @Get('catalog')
  @ApiOperation({ summary: 'کاتالوگ صفحه‌بندی‌شده با دسته‌بندی و فیلتر ویژگی‌ها' })
  catalog(@CurrentUser() user: AuthenticatedUser | undefined, @Query() query: CatalogQueryDto) {
    return this.service.listCatalog(user, query);
  }

  @Get('admin')
  @Roles(RoleCode.SUPER_ADMIN, RoleCode.ADMIN)
  @RequirePermissions('products.read')
  @ApiOperation({ summary: 'فهرست کامل محصولات برای مدیریت (شامل قیمت) فقط برای مدیر' })
  adminList() {
    return this.service.listAdmin();
  }

  @Public()
  @Get(':identifier')
  @ApiOperation({ summary: 'جزئیات محصول بر اساس slug، SKU یا ID' })
  async detail(@Param('identifier') identifier: string, @CurrentUser() user: AuthenticatedUser | undefined) {
    const product = await this.service.getProduct(identifier, user);
    if (!product) throw new NotFoundException('محصول مورد نظر یافت نشد');
    return product;
  }

  @Post()
  @Roles(RoleCode.SUPER_ADMIN, RoleCode.ADMIN)
  @RequirePermissions('products.write')
  @ApiOperation({ summary: 'افزودن دستی محصول جدید با ویژگی‌ها و تصاویر' })
  create(@Body() dto: CreateProductDto, @CurrentUser() user: AuthenticatedUser) {
    return this.service.create(dto, user.id);
  }

  @Patch(':id')
  @Roles(RoleCode.SUPER_ADMIN, RoleCode.ADMIN)
  @RequirePermissions('products.write')
  @ApiOperation({ summary: 'ویرایش محصول، ویژگی‌ها، تنوع و تصاویر' })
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
  @ApiOperation({ summary: 'حذف منطقی (غیرفعال‌سازی)' })
  remove(@Param('id') id: string) {
    return this.service.softDelete(id);
  }
}
