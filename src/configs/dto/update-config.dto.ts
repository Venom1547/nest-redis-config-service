// src/configs/dto/update-config.dto.ts
import { IsNotEmpty, IsString } from 'class-validator';

export class UpdateConfigDto {
  @IsString()
  @IsNotEmpty()
  value: string;
}
