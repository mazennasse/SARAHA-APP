import { config } from "dotenv";
import { resolve } from "node:path";

export const NODE_ENV = process.env.NODE_ENV ?? "development";
config({ path: resolve(`.env.${NODE_ENV}`) });

const parseInteger = (value, fallback) => {
    const parsed = Number.parseInt(value ?? String(fallback), 10);
    return Number.isFinite(parsed) ? parsed : fallback;
};
const parseList = (value) => (value ?? "").split(",").map((item) => item.trim()).filter(Boolean);

export const PORT = parseInteger(process.env.PORT, 9000);
export const DB_URI = process.env.DB_URI;
export const REDIS_URI = process.env.REDIS_URI;
export const ENC_KEY = process.env.ENC_KEY ? Buffer.from(process.env.ENC_KEY, "hex") : undefined;
export const IV_LENGTH = parseInteger(process.env.IV_LENGTH, 16);
export const ACCESS_USER_TOKEN_SIGNTURE = process.env.ACCESS_USER_TOKEN_SIGNTURE;
export const ACCESS_ADMIN_TOKEN_SIGNTURE = process.env.ACCESS_ADMIN_TOKEN_SIGNTURE;
export const REFRESH_ADMIN_TOKEN_SIGNTURE = process.env.REFRESH_ADMIN_TOKEN_SIGNTURE;
export const REFRESH_USER_TOKEN_SIGNTURE = process.env.REFRESH_USER_TOKEN_SIGNTURE;
export const ACCESS_TOKEN_EXPIRES_IN = parseInteger(process.env.ACCESS_TOKEN_EXPIRES_IN, 1800);
export const REFRESH_TOKEN_EXPIRES_IN = parseInteger(process.env.REFRESH_TOKEN_EXPIRES_IN, 31536000);
export const WEB_CLIENT_IDS = parseList(process.env.WEB_CLIENT_IDS);
export const APP_PASSWORD = process.env.APP_PASSWORD;
export const APP_EMAIL = process.env.APP_EMAIL;
export const INSTGRAM_LINK = process.env.INSTGRAM_LINK;
export const TWITTER_LINK = process.env.TWITTER_LINK;
export const FACEBOOK_LINK = process.env.FACEBOOK_LINK;
export const ORIGINS = parseList(process.env.ORIGINS);
