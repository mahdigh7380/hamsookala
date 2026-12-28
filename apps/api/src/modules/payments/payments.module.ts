import { Module } from '@nestjs/common';
import { SettlementService } from './settlement.service';
import { PricingModule } from '../pricing/pricing.module';

@Module({
  imports: [PricingModule],
  providers: [SettlementService],
  exports: [SettlementService],
})
export class PaymentsModule {}
