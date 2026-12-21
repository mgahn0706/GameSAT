import type { MetadataRoute } from 'next';
import { exams, pathFor } from '@/features/catalog';
import { site } from './site';

export default function sitemap(): MetadataRoute.Sitemap {
  return ['/', '/exams', '/problems', '/contact', ...exams.map(pathFor)].map(path => ({
    url: new URL(path, site).href,
  }));
}
