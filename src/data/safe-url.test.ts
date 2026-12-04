import { describe, expect, it } from 'vitest';
import { resolveImageUrl, safeLinkUrl } from './safe-url';

describe('safeLinkUrl', () => {
  it.each([
    ['https://trysoup.dev/docs', 'https://trysoup.dev/docs'],
    ['http://example.com', 'http://example.com/'],
    ['mailto:team@trysoup.dev', 'mailto:team@trysoup.dev'],
    ['  HTTPS://Example.com  ', 'https://example.com/'],
  ])('keeps %s', (input, expected) => {
    expect(safeLinkUrl(input)).toBe(expected);
  });

  it.each([
    "javascript:document.title='XSS'",
    ' JavaScript:alert(1)',
    'java\tscript:alert(1)',
    'data:text/html,<script>alert(1)</script>',
    'vbscript:msgbox',
    'ftp://example.com',
    '/relative/path',
    'not a url',
    '',
  ])('rejects %j', (input) => {
    expect(safeLinkUrl(input)).toBeUndefined();
  });
});

describe('resolveImageUrl', () => {
  const base = 'http://127.0.0.1:8000/site.json';

  it('resolves paths relative to site.json', () => {
    expect(resolveImageUrl('images/a.svg', base)?.href).toBe('http://127.0.0.1:8000/images/a.svg');
  });

  it('keeps absolute http(s) URLs', () => {
    expect(resolveImageUrl('https://cdn.example.com/a.png', base)?.origin).toBe('https://cdn.example.com');
  });

  it('drops javascript: and data: images', () => {
    expect(resolveImageUrl('javascript:alert(1)', base)).toBeUndefined();
    expect(resolveImageUrl('data:image/png;base64,AAAA', base)).toBeUndefined();
  });
});
