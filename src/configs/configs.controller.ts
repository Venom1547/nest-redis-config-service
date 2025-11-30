// src/configs/configs.controller.ts
import {
  Body,
  Controller,
  Get,
  Param,
  Put,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { ConfigsService } from './configs.service';
import { UpdateConfigDto } from './dto/update-config.dto';

@Controller('configs')
export class ConfigsController {
  constructor(private readonly configsService: ConfigsService) {}

  @Get(':key')
  getConfig(@Param('key') key: string) {
    return this.configsService.getConfig(key);
  }

  @Put(':key')
  @UsePipes(new ValidationPipe({ whitelist: true, transform: true }))
  updateConfig(
    @Param('key') key: string,
    @Body() body: UpdateConfigDto,
  ) {
    return this.configsService.updateConfig(key, body);
  }
}
