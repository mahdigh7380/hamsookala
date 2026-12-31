import { Module } from '@nestjs/common';
import { OrdersController } from './orders.controller';
import { OrderIntakeService } from './order-intake.service';
import { OrdersService } from './orders.service';
import { OrderWorkflowService } from './order-workflow.service';
import { PricingModule } from '../pricing/pricing.module';
import { ExchangeRateModule } from '../exchange-rate/exchange-rate.module';
import { LedgerModule } from '../ledger/ledger.module';
import { PaymentsModule } from '../payments/payments.module';
import { RewardModule } from '../rewards/reward.module';

@Module({
  imports: [PricingModule, ExchangeRateModule, LedgerModule, PaymentsModule, RewardModule],
  controllers: [OrdersController],
  providers: [OrdersService, OrderIntakeService, OrderWorkflowService],
  exports: [OrdersService, OrderWorkflowService],
})
export class OrdersModule {}
