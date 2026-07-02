const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { PrismaClient } = require('@prisma/client');
const { PrismaPg } = require('@prisma/adapter-pg');
const { Pool } = require('pg');
const { parse } = require('pg-connection-string');

// Load .env.local manually
function loadEnv() {
  const envPath = path.resolve(process.cwd(), '.env.local');
  if (fs.existsSync(envPath)) {
    const envContent = fs.readFileSync(envPath, 'utf8');
    envContent.split('\n').forEach((line) => {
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
}

loadEnv();

const ENCRYPTION_KEY = process.env.ENCRYPTION_KEY || 'default-dev-fallback-encryption-key-must-be-changed-in-prod-32';
const KEY = crypto.createHash('sha256').update(ENCRYPTION_KEY).digest();
const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 12;

function encrypt(text) {
  if (!text) return text;
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGORITHM, KEY, iv);
  let encrypted = cipher.update(text, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  const authTag = cipher.getAuthTag().toString('hex');
  return `${iv.toString('hex')}:${authTag}:${encrypted}`;
}

function isAlreadyEncrypted(text) {
  if (!text) return false;
  const parts = text.split(':');
  return parts.length === 3 && parts[0].length === 24 && parts[1].length === 32;
}

async function main() {
  const connectionString = process.env.DATABASE_URL || '';
  if (!connectionString) {
    console.error('DATABASE_URL is not set.');
    process.exit(1);
  }

  const poolConfig = parse(connectionString);
  poolConfig.ssl = { rejectUnauthorized: false };
  const pool = new Pool(poolConfig);
  const adapter = new PrismaPg(pool);
  const prisma = new PrismaClient({ adapter });

  try {
    console.log('Fetching all social channels from database...');
    const channels = await prisma.socialChannel.findMany();
    console.log(`Found ${channels.length} channels.`);

    let encryptedCount = 0;

    for (const channel of channels) {
      if (channel.accessToken && !isAlreadyEncrypted(channel.accessToken)) {
        console.log(`Encrypting token for channel: ${channel.username} (${channel.platform})`);
        const encryptedToken = encrypt(channel.accessToken);
        
        await prisma.socialChannel.update({
          where: { id: channel.id },
          data: { accessToken: encryptedToken }
        });
        encryptedCount++;
      } else {
        console.log(`Token for channel ${channel.username} is already encrypted or empty. Skipping.`);
      }
    }

    console.log(`Migration completed. Encrypted ${encryptedCount} tokens.`);
  } catch (error) {
    console.error('Migration failed:', error);
  } finally {
    await prisma.$disconnect();
  }
}

main();
