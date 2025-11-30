// src/configs/configs.service.ts
import {
  Injectable,
  NotFoundException,
  OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { RedisService } from '../redis/redis.service';
import { ConfigEntity } from './config.entity';
import { UpdateConfigDto } from './dto/update-config.dto';

@Injectable()
export class ConfigsService implements OnModuleInit {
  // L1 cache: process memory
  private memoryCache = new Map<string, ConfigEntity>();

  // Fake DB (you can swap this with real DB later)
  private db = new Map<string, ConfigEntity>();

  private readonly redisChannel: string;
  private readonly redisPrefix = 'config:';
  private readonly redisTtlSeconds = 60 * 10; // 10 minutes

  constructor(
    private readonly redisService: RedisService,
    private readonly configService: ConfigService,
  ) {
    this.redisChannel =
      this.configService.get<string>('REDIS_CHANNEL') ?? 'config-updates';

    // seed some config values in "DB"
    const initial: ConfigEntity = {
      key: 'featureFlag.newDashboard',
      value: 'off',
      updatedAt: new Date(),
    };
    this.db.set(initial.key, initial);
  }

  async onModuleInit() {
    // Subscribe for invalidation events from other instances
    await this.redisService.subscribe(this.redisChannel, (key) => {
      // key is the config key to invalidate
      this.memoryCache.delete(key);
      // Redis for that key is already deleted by the publisher instance,
      // but calling del again is harmless if you want to be extra sure.
    });
  }

  private redisKey(key: string) {
    return `${this.redisPrefix}${key}`;
  }

  private async findInDb(key: string): Promise<ConfigEntity> {
    const existing = this.db.get(key);
    if (!existing) {
      throw new NotFoundException(`Config '${key}' not found`);
    }
    return existing;
  }

  async getConfig(key: string): Promise<ConfigEntity> {
    // 1) L1 in-memory cache
    const fromMemory = this.memoryCache.get(key);
    if (fromMemory) {
        console.log("[L1 HIT]", key);
      return fromMemory;
    }

    // 2) L2 Redis cache
    const fromRedis = await this.redisService.get<ConfigEntity>(
      this.redisKey(key),
    );
    if (fromRedis) {
        console.log("[L2 HIT]", key);
      this.memoryCache.set(key, fromRedis);
      return fromRedis;
    }

    // 3) Source of truth: DB
    console.log("[DB HIT]", key);

    const fromDb = await this.findInDb(key);

    // Write-through to Redis and memory
    this.memoryCache.set(key, fromDb);
    await this.redisService.set(
      this.redisKey(key),
      fromDb,
      this.redisTtlSeconds,
    );

    return fromDb;
  }

  async updateConfig(
    key: string,
    dto: UpdateConfigDto,
  ): Promise<ConfigEntity> {
    // 1) Update "DB"
    const now = new Date();
    const existing = this.db.get(key);
    const updated: ConfigEntity = {
      key,
      value: dto.value,
      updatedAt: now,
    };

    if (!existing) {
      // upsert behavior
      this.db.set(key, updated);
    } else {
      this.db.set(key, updated);
    }

    // 2) Local cache invalidation
    this.memoryCache.delete(key);
    await this.redisService.del(this.redisKey(key));

    // 3) Notify all instances via Redis Pub/Sub
    await this.redisService.publish(this.redisChannel, key);

    // This instance's next GET will re-populate caches from "DB"
    return updated;
  }
}
