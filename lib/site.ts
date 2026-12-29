const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;
export const siteUrl = process.env.SITE_URL ?? (host ? `https://${host}` : 'http://localhost:3000');
export const siteName = '이 폰, 언제까지';
