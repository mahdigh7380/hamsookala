import { Module } from '@nestjs/common';
import { WalletService } from './wallet.service';
import { LedgerModule } from '../ledger/ledger.module';
import { PricingModule } from '../pricing/pricing.module';

@Module({
  imports: [LedgerModule, PricingModule],
  providers: [WalletService],
  exports: [WalletService],
})
export class WalletModule {}
