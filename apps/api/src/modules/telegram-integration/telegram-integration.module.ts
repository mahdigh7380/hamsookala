import { Module } from '@nestjs/common';
import { TelegramIntegrationController } from './telegram-integration.controller';
import { TelegramIntegrationService } from './telegram-integration.service';

@Module({
  controllers: [TelegramIntegrationController],
  providers: [TelegramIntegrationService],
  exports: [TelegramIntegrationService],
})
export class TelegramIntegrationModule {}
