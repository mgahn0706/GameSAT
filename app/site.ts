import type { Metadata } from 'next';

export const site = new URL('https://gamesat-dusky.vercel.app');

export function pageMetadata(path: string, title: string, description: string, image?: string): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: 'website',
      siteName: 'GameSAT',
      locale: 'ko_KR',
      url: path,
      title,
      description,
      images: image ? [{ url: image, alt: title }] : undefined,
    },
  };
}
