import { Module } from '@nestjs/common';
import { OrdersController } from './orders.controller';
import { OrderIntakeService } from './order-intake.service';
import { OrdersService } from './orders.service';

@Module({
  controllers: [OrdersController],
  providers: [OrdersService, OrderIntakeService],
  exports: [OrdersService],
})
export class OrdersModule {}
