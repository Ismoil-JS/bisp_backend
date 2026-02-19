import { IsEnum, IsOptional, IsString } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { PaymentMethod } from '@prisma/client';

export class CompletePaymentDto {
  @ApiProperty({ enum: PaymentMethod, example: PaymentMethod.payme, description: 'Payment method' })
  @IsEnum(PaymentMethod)
  paymentMethod: PaymentMethod;

  @ApiPropertyOptional({ example: 'tx-123456789', description: 'External transaction ID from payment gateway' })
  @IsOptional()
  @IsString()
  externalTxId?: string;
}
