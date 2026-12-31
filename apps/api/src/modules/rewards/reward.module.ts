import { Module } from '@nestjs/common';
import { LedgerModule } from '../ledger/ledger.module';
import { RewardController } from './reward.controller';
import { RewardService } from './reward.service';

@Module({
  imports: [LedgerModule],
  controllers: [RewardController],
  providers: [RewardService],
  exports: [RewardService],
})
export class RewardModule {}
