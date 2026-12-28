import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { IsNumberString } from 'class-validator';
import { ExchangeRateService } from './exchange-rate.service';
import {
  AuthenticatedUser,
  CurrentUser,
  RequirePermissions,
  Roles,
} from '../../common/decorators/auth.decorators';
import { RoleCode } from '@hamsookala/shared';

class SetManualRateDto {
  @IsNumberString({}, { message: 'نرخ درهم باید عدد معتبر باشد' })
  rate: string;
}

@ApiTags('Exchange Rate')
@ApiBearerAuth()
@Roles(RoleCode.SUPER_ADMIN, RoleCode.ADMIN)
@RequirePermissions('exchange_rate.manage')
@Controller('admin/exchange-rate')
export class ExchangeRateController {
  constructor(private readonly service: ExchangeRateService) {}

  @Get('current')
  @ApiOperation({ summary: 'دریافت آخرین نرخ معتبر درهم (تومان)' })
  async getCurrent() {
    const current = await this.service.getCurrentRate();
    return current
      ? {
          rate: current.rate.toFixed(4),
          source: current.source,
          updatedAt: current.updatedAt,
          currency: 'TOMAN',
        }
      : { rate: null, currency: 'TOMAN' };
  }

  @Get('history')
  @ApiOperation({ summary: 'تاریخچه نرخ‌های درهم و وضعیت دریافت' })
  history(@Query('limit') limit?: string) {
    return this.service.getHistory(limit ? Number(limit) : 50);
  }

  @Post('manual')
  @ApiOperation({ summary: 'ثبت دستی نرخ درهم توسط مدیر' })
  setManual(@Body() dto: SetManualRateDto, @CurrentUser() user: AuthenticatedUser) {
    return this.service.setManualRate(dto.rate, user.id);
  }

  @Post('sync')
  @ApiOperation({ summary: 'دریافت دستی نرخ روز از TGJU' })
  sync(@CurrentUser() user: AuthenticatedUser) {
    return this.service.syncFromProvider(user.id);
  }
}
