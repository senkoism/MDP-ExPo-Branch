import nodemailer, { type Transporter } from 'nodemailer';
import { env } from './env.js';

export function isSmtpConfigured(): boolean {
  return Boolean(env.smtpHost && env.smtpUser && env.smtpPass);
}

let cachedTransporter: Transporter | null = null;

export function getTransporter(): Transporter | null {
  if (!isSmtpConfigured()) {
    return null;
  }
  if (!cachedTransporter) {
    cachedTransporter = nodemailer.createTransport({
      host: env.smtpHost,
      port: env.smtpPort,
      secure: env.smtpPort === 465,
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 10000,
      auth: {
        user: env.smtpUser,
        pass: env.smtpPass,
      },
    });
  }
  return cachedTransporter;
}

