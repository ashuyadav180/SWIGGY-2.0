import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { FoodServiceMode } from '@nutrilens/shared';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootEnvPath = path.resolve(__dirname, '../../../.env');

dotenv.config({ path: rootEnvPath });
dotenv.config();

export interface AppConfig {
  port: number;
  nodeEnv: string;
  clientUrl: string;
  foodServiceMode: FoodServiceMode;
  swiggy: {
    mcpUrl: string;
    oauthIssuer: string;
    redirectUri: string;
    clientId: string;
    clientSecret: string;
    defaultLat: number;
    defaultLng: number;
  };
  dataDir: string;
}

const rawMode = process.env.FOOD_SERVICE_MODE?.toLowerCase();
const foodServiceMode: FoodServiceMode = rawMode === 'swiggy' ? 'swiggy' : 'mock';

export const config: AppConfig = {
  port: Number(process.env.PORT || 3001),
  nodeEnv: process.env.NODE_ENV || 'development',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  foodServiceMode,
  swiggy: {
    mcpUrl: process.env.SWIGGY_MCP_URL || 'https://mcp.swiggy.com/food',
    oauthIssuer: process.env.SWIGGY_OAUTH_ISSUER || 'https://mcp.swiggy.com/auth',
    redirectUri:
      process.env.SWIGGY_REDIRECT_URI ||
      `http://localhost:${Number(process.env.PORT || 3001)}/api/swiggy/auth/callback`,
    clientId: process.env.SWIGGY_CLIENT_ID || '',
    clientSecret: process.env.SWIGGY_CLIENT_SECRET || '',
    defaultLat: Number(process.env.SWIGGY_DEFAULT_LAT || 12.9716),
    defaultLng: Number(process.env.SWIGGY_DEFAULT_LNG || 77.5946),
  },
  dataDir: path.resolve(__dirname, '../data'),
};
