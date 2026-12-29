import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public } from '../../common/decorators/auth.decorators';
import { CreateOrderIntakeDto } from './dto/order-intake.dto';
import { OrderIntakeService } from './order-intake.service';

@ApiTags('Orders')
@Controller('orders')
export class OrdersController {
  constructor(private readonly intake: OrderIntakeService) {}

  @Public()
  @Post('intake')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'ثبت درخواست سفارش مهمان / عمده',
    description: 'درخواست گلس یا مدل سفارشی را در بک‌اند ذخیره می‌کند؛ فاکتور نهایی پس از بررسی تیم فروش صادر می‌شود.',
  })
  createIntake(@Body() dto: CreateOrderIntakeDto) {
    return this.intake.create(dto);
  }
}
