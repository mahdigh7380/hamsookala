import { Controller, Get } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { Public } from '../../common/decorators/auth.decorators';

@ApiTags('Health')
@Controller('health')
export class HealthController {
  @Public()
  @Get()
  @ApiOperation({ summary: 'بررسی سلامت سرویس API' })
  check() {
    return {
      status: 'ok',
      service: 'hamsookala-api',
      timestamp: new Date().toISOString(),
    };
  }
}
