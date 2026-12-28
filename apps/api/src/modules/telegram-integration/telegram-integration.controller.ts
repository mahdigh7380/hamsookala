import { Body, Controller, Headers, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';
import { Public } from '../../common/decorators/auth.decorators';
import { TelegramIntegrationService } from './telegram-integration.service';

class LinkTelegramBodyDto {
  @IsString()
  phone: string;

  @IsString()
  telegramUserId: string;

  @IsOptional()
  @IsString()
  telegramUsername?: string;
}

@ApiTags('Telegram Integration')
@Controller('integrations/telegram')
export class TelegramIntegrationController {
  constructor(private readonly service: TelegramIntegrationService) {}

  @Public()
  @Post('link')
  @ApiOperation({ summary: 'اتصال امن حساب تلگرام به کاربر سایت (امضاشده با HMAC-SHA256)' })
  async link(
    @Body() dto: LinkTelegramBodyDto,
    @Headers('x-telegram-signature') signature: string,
  ) {
    this.service.assertValidSignature(JSON.stringify(dto), signature);
    return this.service.linkAccount(dto);
  }
}
