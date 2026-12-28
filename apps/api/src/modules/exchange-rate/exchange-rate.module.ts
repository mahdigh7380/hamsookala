import { Module } from '@nestjs/common';
import { ExchangeRateController } from './exchange-rate.controller';
import { ExchangeRateService } from './exchange-rate.service';
import {
  ExchangeRateProvider,
  TgjuExchangeRateProvider,
} from './exchange-rate.provider';

@Module({
  controllers: [ExchangeRateController],
  providers: [
    ExchangeRateService,
    { provide: ExchangeRateProvider, useClass: TgjuExchangeRateProvider },
  ],
  exports: [ExchangeRateService],
})
export class ExchangeRateModule {}
