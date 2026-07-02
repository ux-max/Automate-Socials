import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';
import { parse } from 'pg-connection-string';
import { encrypt, decrypt } from './encryption';
import { apiCache } from './api-cache';

// Prevent multiple instances of Prisma Client in development
// Next.js hot-reloading creates new module instances, causing connection pool exhaustion

// Fallback: manually load .env.local if database URL is missing in the environment
if (!process.env.DATABASE_URL) {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const fs = require('fs');
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const path = require('path');
    const envPath = path.resolve(process.cwd(), '.env.local');
    if (fs.existsSync(envPath)) {
      const envContent = fs.readFileSync(envPath, 'utf8');
      envContent.split('\n').forEach((line: string) => {
        const match = line.match(/^\s*([\w.-]+)\s*=\s*(.*)?\s*$/);
        if (match) {
          const key = match[1];
          let value = match[2] || '';
          if (value.startsWith('"') && value.endsWith('"')) {
            value = value.substring(1, value.length - 1);
          } else if (value.startsWith("'") && value.endsWith("'")) {
            value = value.substring(1, value.length - 1);
          }
          process.env[key] = value;
        }
      });
    }
  } catch (e) {
    console.error('Failed to load .env.local manually in prisma.ts:', e);
  }
}

const globalForPrisma = globalThis as unknown as {
  prisma: any;
};

const createPrismaClient = () => {
  const connectionString = process.env.DATABASE_URL || '';
  const isSupabase = connectionString.includes('supabase') || connectionString.includes('pooler');
  
  const poolConfig: any = parse(connectionString);
  console.log('[Prisma Client Init] Connection String Host:', poolConfig.host, 'Port:', poolConfig.port, 'IsSupabase:', isSupabase);
  if (isSupabase) {
    poolConfig.ssl = { rejectUnauthorized: false };
  } else if (poolConfig.ssl === null) {
    poolConfig.ssl = undefined;
  }
  if (poolConfig.database === null) {
    poolConfig.database = undefined;
  }
  
  const pool = new Pool({
    ...poolConfig,
    max: process.env.DB_POOL_MAX ? parseInt(process.env.DB_POOL_MAX) : 15,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 5000,
  });
  const adapter = new PrismaPg(pool);
  
  const client = new PrismaClient({
    adapter,
    log: ['error'],
  });

  return client.$extends({
    query: {
      socialChannel: {
        async create({ args, query }) {
          if (args.data && typeof args.data.accessToken === 'string') {
            args.data.accessToken = encrypt(args.data.accessToken);
          }
          const res = await query(args);
          apiCache.deletePrefix('channels-');
          return res;
        },
        async update({ args, query }) {
          if (args.data && typeof args.data.accessToken === 'string') {
            args.data.accessToken = encrypt(args.data.accessToken);
          }
          const res = await query(args);
          apiCache.deletePrefix('channels-');
          return res;
        },
        async upsert({ args, query }) {
          if (args.create && typeof args.create.accessToken === 'string') {
            args.create.accessToken = encrypt(args.create.accessToken);
          }
          if (args.update && typeof args.update.accessToken === 'string') {
            args.update.accessToken = encrypt(args.update.accessToken);
          }
          const res = await query(args);
          apiCache.deletePrefix('channels-');
          return res;
        },
        async updateMany({ args, query }) {
          if (args.data && typeof args.data.accessToken === 'string') {
            args.data.accessToken = encrypt(args.data.accessToken);
          }
          const res = await query(args);
          apiCache.deletePrefix('channels-');
          return res;
        },
        async delete({ args, query }) {
          const res = await query(args);
          apiCache.deletePrefix('channels-');
          return res;
        },
        async deleteMany({ args, query }) {
          const res = await query(args);
          apiCache.deletePrefix('channels-');
          return res;
        },
      },
      thirdPartyIntegration: {
        async create({ args, query }) {
          if (args.data && typeof args.data.accessToken === 'string') {
            args.data.accessToken = encrypt(args.data.accessToken);
          }
          if (args.data && typeof args.data.refreshToken === 'string') {
            args.data.refreshToken = encrypt(args.data.refreshToken);
          }
          return query(args);
        },
        async update({ args, query }) {
          if (args.data && typeof args.data.accessToken === 'string') {
            args.data.accessToken = encrypt(args.data.accessToken);
          }
          if (args.data && typeof args.data.refreshToken === 'string') {
            args.data.refreshToken = encrypt(args.data.refreshToken);
          }
          return query(args);
        },
        async upsert({ args, query }) {
          if (args.create && typeof args.create.accessToken === 'string') {
            args.create.accessToken = encrypt(args.create.accessToken);
          }
          if (args.create && typeof args.create.refreshToken === 'string') {
            args.create.refreshToken = encrypt(args.create.refreshToken);
          }
          if (args.update && typeof args.update.accessToken === 'string') {
            args.update.accessToken = encrypt(args.update.accessToken);
          }
          if (args.update && typeof args.update.refreshToken === 'string') {
            args.update.refreshToken = encrypt(args.update.refreshToken);
          }
          return query(args);
        },
        async updateMany({ args, query }) {
          if (args.data && typeof args.data.accessToken === 'string') {
            args.data.accessToken = encrypt(args.data.accessToken);
          }
          if (args.data && typeof args.data.refreshToken === 'string') {
            args.data.refreshToken = encrypt(args.data.refreshToken);
          }
          return query(args);
        },
      },
    },
    result: {
      socialChannel: {
        accessToken: {
          needs: { accessToken: true },
          compute(channel) {
            return decrypt(channel.accessToken);
          },
        },
      },
      thirdPartyIntegration: {
        accessToken: {
          needs: { accessToken: true },
          compute(integration) {
            return decrypt(integration.accessToken);
          },
        },
        refreshToken: {
          needs: { refreshToken: true },
          compute(integration) {
            return integration.refreshToken ? decrypt(integration.refreshToken) : null;
          },
        },
      },
    },
  });
};

export const prisma =
  globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma;
}


