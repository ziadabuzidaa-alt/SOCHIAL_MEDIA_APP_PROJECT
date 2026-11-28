import { resolve } from "node:path";
import { config } from "dotenv";

config({ path: resolve(`./.env.${process.env.NODE_ENV}`) });

export const port = process.env.port ?? 7000;
export const DB_URI = process.env.DB_URI as string;
export const REDIS_URI = process.env.REDIS_URI as string;
export const SALT_ROUND = parseInt((process.env.SALT_ROUND as string) ?? "10");
export const IV_LENGTH = parseInt((process.env.IV_LENGTH as string) ?? "16");
export const ENC_SECRET_KEY = Buffer.from(
  process.env.ENC_SECRET_KEY as string,
  "hex",
);
export const ACCESS_TOKEN_SECRET_KEY = process.env
  .ACCESS_TOKEN_SECRET_KEY as string;
export const REFRESH_TOKEN_SECRET_KEY = process.env
  .REFRESH_TOKEN_SECRET_KEY as string;
export const SYSTEM_ACCESS_TOKEN_SECRET_KEY = process.env
  .SYSTEM_ACCESS_TOKEN_SECRET_KEY as string;
export const SYSTEM_REFRESH_TOKEN_SECRET_KEY = process.env
  .SYSTEM_REFRESH_TOKEN_SECRET_KEY as string;
export const ACCESS_TOKEN_EXPIRES_IN = Number(
  process.env.ACCESS_TOKEN_EXPIRES_IN as string,
);
export const REFRESH_TOKEN_EXPIRES_IN = Number(
  process.env.REFRESH_TOKEN_EXPIRES_IN as string,
);

export const EMAIL_APP_PASSWORD = process.env.EMAIL_APP_PASSWORD as string;
export const EMAIL_APP = process.env.EMAIL_APP as string;
export const APPLICATION_NAME = process.env.APPLICATION_NAME as string;
export const facebookLink = process.env.facebookLink as string;
export const twitterLink = process.env.twitterLink as string;
export const instegramLink = process.env.instegramLink as string;
export const AUDIENCE_CLIENT = (process.env.AUDIENCE_CLIENT ?? "")
  .split(",")
  .map((id) => id.trim())
  .filter(Boolean);
// AWS
export const AWS_REGION = process.env.AWS_REGION as string;
export const AWS_BUCKET_NAME = process.env.AWS_BUCKET_NAME as string;
export const AWS_ACCESS_KEY_ID = process.env.AWS_ACCESS_KEY_ID as string;
export const AWS_SECRET_ACCESS_KEY = process.env
  .AWS_SECRET_ACCESS_KEY as string;
export const AWS_EXPIRES_IN = parseInt(
  (process.env.AWS_EXPIRES_IN as string) || "120",
);
export const ORIGINS = process.env.ORIGINS?.split(",") || [];
