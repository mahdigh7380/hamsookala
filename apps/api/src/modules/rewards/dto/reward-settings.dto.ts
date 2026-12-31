import { IsBoolean, Matches } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class UpdateRewardSettingsDto {
  @ApiProperty({ description: 'فعال بودن طرح پاداش ۳۰ روزه' })
  @IsBoolean()
  enabled: boolean;

  @ApiProperty({ example: '10000000', description: 'سقف مبلغ خرید در ۳۰ روز گذشته به تومان' })
  @Matches(/^\d+$/, { message: 'سقف خرید باید عددی صحیح و غیرمنفی باشد' })
  thresholdToman: string;

  @ApiProperty({ example: '500000', description: 'مبلغ اعتبار کیف پول جایزه به تومان' })
  @Matches(/^\d+$/, { message: 'مبلغ جایزه باید عددی صحیح و غیرمنفی باشد' })
  rewardToman: string;
}
