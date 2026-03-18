// src/config/redis.js
const Redis = require('ioredis');

let redis;

const getRedis = () => {
  if (!redis) {
    redis = new Redis(process.env.REDIS_URL || 'redis://localhost:6379', {
      retryStrategy: (times) => {
        if (times > 3) {
          console.warn('⚠️  Redis unavailable — cache disabled');
          return null;
        }
        return Math.min(times * 200, 1000);
      },
      lazyConnect: true,
    });

    redis.on('connect', () => console.log('✅ Redis connected'));
    redis.on('error', (err) => console.warn('⚠️  Redis error:', err.message));
  }
  return redis;
};

const cache = {
  // Get cached value
  async get(key) {
    try {
      const val = await getRedis().get(key);
      return val ? JSON.parse(val) : null;
    } catch {
      return null;
    }
  },

  // Set cached value with TTL (seconds)
  async set(key, value, ttl = parseInt(process.env.REDIS_CACHE_TTL) || 300) {
    try {
      await getRedis().setex(key, ttl, JSON.stringify(value));
    } catch {
      // fail silently — cache is optional
    }
  },

  // Invalidate a key
  async del(key) {
    try {
      await getRedis().del(key);
    } catch {}
  },

  // Invalidate by pattern (e.g. 'courses:*')
  async delPattern(pattern) {
    try {
      const keys = await getRedis().keys(pattern);
      if (keys.length) await getRedis().del(...keys);
    } catch {}
  },
};

module.exports = cache;
