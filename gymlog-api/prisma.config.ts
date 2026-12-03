import {
  defineConfig as ormConfig,
  postgres18,
  postgresDriver,
} from '@prisma/orm-postgres/config';
import { configDotenv } from 'dotenv';
import { definePrismaConfig } from 'prisma/config';

configDotenv({
  path: `config/.env.${process.env.NODE_ENV === 'test' ? 'test' : 'development'}`,
});

export default definePrismaConfig({
  orm: ormConfig({
    contract: {
      path: './src/prisma/contract.prisma',
      requiredCapabilities: [...postgres18, ...postgresDriver],
    },
    db: {
      connection: process.env['DATABASE_URL']!,
    },
  }),
});
