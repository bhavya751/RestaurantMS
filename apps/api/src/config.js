import dotenv from 'dotenv';
dotenv.config({ path: '../../.env' });

export const config = {
  env: process.env.NODE_ENV || 'development',
  isDev: (process.env.NODE_ENV || 'development') !== 'production',
  port: Number(process.env.PORT) || 4001,
  mongoUri: process.env.MONGODB_URI || 'mongodb://localhost:27017/restaurant_ms',
  jwtAccessSecret: process.env.JWT_ACCESS_SECRET || 'dev-access-secret',
  jwtRefreshSecret: process.env.JWT_REFRESH_SECRET || 'dev-refresh-secret',
  superAdminDemoMfa: process.env.SUPER_ADMIN_DEMO_MFA || '123456',
};
