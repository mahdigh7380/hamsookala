import { Module } from '@nestjs/common';
import { RoundingPolicyService } from './rounding-policy.service';
import { PricingEngineService } from './pricing-engine.service';

@Module({
  providers: [RoundingPolicyService, PricingEngineService],
  exports: [RoundingPolicyService, PricingEngineService],
})
export class PricingModule {}
