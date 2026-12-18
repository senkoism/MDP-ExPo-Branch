import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.string().default('development'),
  PORT: z.preprocess(
    (v) => (v === '' ? undefined : v),
    z.coerce.number().int().positive().default(5000)
  ),
  MONGODB_URI: z.string().default(''),
  JWT_SECRET: z.string().default(''),
  JWT_EXPIRES_IN: z.string().default('7d'),
  CLIENT_URL: z.string().default('http://localhost:5173'),
  SMTP_HOST: z.string().default(''),
  SMTP_PORT: z.preprocess(
    (v) => (v === '' ? undefined : v),
    z.coerce.number().int().positive().default(587)
  ),
  SMTP_USER: z.string().default(''),
  SMTP_PASS: z.string().default(''),
  MAIL_FROM: z.string().default(''),
  GAS_MAIL_URL: z
    .string()
    .trim()
    .refine(
      (val) => val === '' || /^https?:\/\/.+/.test(val),
      'GAS_MAIL_URL must be a valid http(s) URL'
    )
    .default(''),
  GAS_MAIL_SECRET: z.string().default(''),
  BREVO_API_KEY: z.string().default(''),
  CLOUDINARY_CLOUD_NAME: z.string().default(''),
  CLOUDINARY_API_KEY: z.string().default(''),
  CLOUDINARY_API_SECRET: z.string().default(''),
  GEMINI_API_KEY: z.string().default(''),
  GITHUB_TOKEN: z.string().default(''),
  INTERNAL_EMAIL_DOMAINS: z.string().default('mhs.mdp.ac.id'),
  NPM_LOOKUP_URL: z
    .string()
    .trim()
    .refine(
      (val) => val === '' || /^https?:\/\/.+/.test(val),
      'NPM_LOOKUP_URL must be a valid http(s) URL'
    )
    .default(''),
});

const parsed = envSchema.parse(process.env);

export const env = {
  nodeEnv: parsed.NODE_ENV,
  port: parsed.PORT,
  mongoUri: parsed.MONGODB_URI,
  jwtSecret: parsed.JWT_SECRET,
  jwtExpiresIn: parsed.JWT_EXPIRES_IN,
  clientUrl: parsed.CLIENT_URL,
  smtpHost: parsed.SMTP_HOST,
  smtpPort: parsed.SMTP_PORT,
  smtpUser: parsed.SMTP_USER,
  smtpPass: parsed.SMTP_PASS,
  mailFrom: parsed.MAIL_FROM,
  gasMailUrl: parsed.GAS_MAIL_URL,
  gasMailSecret: parsed.GAS_MAIL_SECRET,
  brevoApiKey: parsed.BREVO_API_KEY,
  cloudinaryCloudName: parsed.CLOUDINARY_CLOUD_NAME,
  cloudinaryApiKey: parsed.CLOUDINARY_API_KEY,
  cloudinaryApiSecret: parsed.CLOUDINARY_API_SECRET,
  geminiApiKey: parsed.GEMINI_API_KEY,
  githubToken: parsed.GITHUB_TOKEN,
  npmLookupUrl: parsed.NPM_LOOKUP_URL,
  internalEmailDomains: parsed.INTERNAL_EMAIL_DOMAINS.split(',')
    .map((d) => d.trim().toLowerCase().replace(/^@/, ''))
    .filter(Boolean),
};

