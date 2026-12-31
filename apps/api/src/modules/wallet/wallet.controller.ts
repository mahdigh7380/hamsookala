import { Body, Controller, Get, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { IsNumberString, IsString } from 'class-validator';
import { WalletService } from './wallet.service';
import {
  AuthenticatedUser,
  CurrentUser,
  AllowMembershipStatuses,
  RequirePermissions,
  Roles,
} from '../../common/decorators/auth.decorators';
import { RoleCode } from '@hamsookala/shared';
import { PrismaService } from '../../common/prisma/prisma.service';

class ChargeCashDto {
  @IsString()
  userId: string;

  @IsNumberString()
  amountToman: string;

  @IsString()
  idempotencyKey: string;
}

@ApiTags('Wallet')
@ApiBearerAuth()
@Controller('wallet')
export class WalletController {
  constructor(
    private readonly walletService: WalletService,
    private readonly prisma: PrismaService,
  ) {}

  @Get('me')
  @AllowMembershipStatuses('PENDING', 'APPROVED')
  @ApiOperation({ summary: 'مشاهده موجودی و سقف اعتبار منفی کیف پول کاربر جاری' })
  async getMyWallet(@CurrentUser() user: AuthenticatedUser) {
    const wallet = await this.walletService.getOrCreateWallet(this.prisma, user.id);
    return {
      id: wallet.id,
      balanceToman: wallet.cachedBalance.toString(),
      creditLimitToman: wallet.creditLimit.toString(),
      currency: 'TOMAN',
    };
  }

  @Post('admin/charge-cash')
  @Roles(RoleCode.SUPER_ADMIN, RoleCode.ADMIN, RoleCode.ACCOUNTANT)
  @RequirePermissions('wallet.adjust')
  @ApiOperation({ summary: 'شارژ نقدی کیف پول مشتری توسط مدیر یا حسابدار' })
  chargeCash(
    @Body() dto: ChargeCashDto,
    @CurrentUser() admin: AuthenticatedUser,
  ) {
    return this.walletService.chargeCash(
      dto.userId,
      dto.amountToman,
      dto.idempotencyKey,
      admin.id,
    );
  }
}
