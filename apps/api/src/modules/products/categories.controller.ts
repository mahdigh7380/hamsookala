import { Body, Controller, Get, Param, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { IsInt, IsOptional, IsString, Min } from 'class-validator';
import { Public, CurrentUser, AuthenticatedUser, RequirePermissions, Roles } from '../../common/decorators/auth.decorators';
import { RoleCode } from '@hamsookala/shared';
import { CategoryInput, ProductsService } from './products.service';

class CreateCategoryDto implements CategoryInput {
  @IsString()
  name: string;

  @IsOptional()
  @IsString()
  slug?: string;

  @IsOptional()
  @IsString()
  parentId?: string | null;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  imageUrl?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  sortOrder?: number;
}

class UpdateCategoryDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  slug?: string;

  @IsOptional()
  @IsString()
  parentId?: string | null;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  imageUrl?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  sortOrder?: number;
}

@ApiTags('Categories')
@Controller('categories')
export class CategoriesController {
  constructor(private readonly service: ProductsService) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'لیست دسته‌بندی‌ها و زیر دسته‌ها' })
  list() {
    return this.service.listCategories();
  }

  @Post()
  @Roles(RoleCode.SUPER_ADMIN, RoleCode.ADMIN)
  @RequirePermissions('products.write')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'ایجاد دسته یا زیر دسته جدید' })
  create(@Body() dto: CreateCategoryDto, @CurrentUser() admin: AuthenticatedUser) {
    return this.service.createCategory(dto, admin.id);
  }

  @Patch(':id')
  @Roles(RoleCode.SUPER_ADMIN, RoleCode.ADMIN)
  @RequirePermissions('products.write')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'ویرایش دسته‌بندی' })
  update(@Param('id') id: string, @Body() dto: UpdateCategoryDto) {
    return this.service.updateCategory(id, dto);
  }
}
