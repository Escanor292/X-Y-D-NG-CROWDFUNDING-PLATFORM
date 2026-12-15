import { describe, expect, it } from '@jest/globals';
import { SITE_NAME, buildSocialMetadata, normalizeGa4Id, pickImageUrl, toPlainDescription } from './seo';

describe('seo helpers', () => {
  it('normalizes GA4 measurement ids', () => {
    expect(normalizeGa4Id('g-abc12345')).toBe('G-ABC12345');
    expect(normalizeGa4Id('GT-XXXX9999')).toBe('GT-XXXX9999');
    expect(normalizeGa4Id('not-valid')).toBe(null);
    expect(normalizeGa4Id('')).toBe(null);
  });

  it('truncates descriptions and strips tags', () => {
    expect(toPlainDescription('<p>Scholarship fundraiser</p>', 160)).toBe('Scholarship fundraiser');
    const long = 'a'.repeat(200);
    const out = toPlainDescription(long, 160);
    expect(out.endsWith('…')).toBe(true);
    expect(out.length).toBe(160);
  });

  it('picks the first usable image', () => {
    expect(pickImageUrl('', null, 'https://cdn.example/cover.jpg')).toBe('https://cdn.example/cover.jpg');
  });

  it('uses custom brandName in buildSocialMetadata and falls back to SITE_NAME', () => {
    const custom = buildSocialMetadata({
      title: 'Explore campaigns',
      path: '/campaigns',
      brandName: 'Lạc Hồng Fund',
    });
    expect(custom.title).toBe('Explore campaigns');
    expect(custom.openGraph?.siteName).toBe('Lạc Hồng Fund');
    expect(custom.openGraph?.title).toBe('Explore campaigns | Lạc Hồng Fund');
    expect(custom.twitter?.title).toBe('Explore campaigns | Lạc Hồng Fund');

    const withBrandInTitle = buildSocialMetadata({
      title: 'Lạc Hồng Fund - Community',
      path: '/',
      brandName: 'Lạc Hồng Fund',
    });
    expect(withBrandInTitle.title).toEqual({ absolute: 'Lạc Hồng Fund - Community' });

    const fallback = buildSocialMetadata({
      title: 'About',
      path: '/gioi-thieu',
      brandName: '   ',
    });
    expect(fallback.openGraph?.siteName).toBe(SITE_NAME);
    expect(fallback.openGraph?.title).toBe(`About | ${SITE_NAME}`);
  });
});
