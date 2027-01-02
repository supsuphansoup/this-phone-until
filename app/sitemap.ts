import type { MetadataRoute } from 'next';
import { getWeek } from '@/lib/genrank';
import { phones } from '@/lib/phones';
import { siteUrl } from '@/lib/site';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const week = await getWeek();
  return ['/', '/price', '/checkup', '/battery', '/my', '/check', '/ended', '/family', '/pick', ...week.questions.map((q) => `/pick/${q.slug}`), ...phones.filter((p) => p.kr).map((p) => `/phone/${p.slug}`)]
    .map((path) => ({ url: siteUrl + path, ...(/^\/(pick|ended|battery)/.test(path) && { lastModified: week.week }) }));
}
