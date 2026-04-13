import { resolveImageUrl } from '../../lib/resolveImageUrl';

// Mock the SERVICE_BASE_URL import
jest.mock('../../api/feudgamingplatformService', () => ({
  SERVICE_BASE_URL: 'https://test.xano.io/api:test',
}));

describe('resolveImageUrl', () => {
  it('returns null for null/undefined/empty', () => {
    expect(resolveImageUrl(null)).toBeNull();
    expect(resolveImageUrl(undefined)).toBeNull();
    expect(resolveImageUrl('')).toBeNull();
  });

  it('returns absolute URL strings as-is', () => {
    expect(resolveImageUrl('https://example.com/img.jpg')).toBe('https://example.com/img.jpg');
    expect(resolveImageUrl('http://example.com/img.jpg')).toBe('http://example.com/img.jpg');
  });

  it('extracts url from object', () => {
    expect(resolveImageUrl({ url: 'https://cdn.example.com/photo.jpg' })).toBe(
      'https://cdn.example.com/photo.jpg'
    );
  });

  it('extracts href from object', () => {
    expect(resolveImageUrl({ href: 'https://cdn.example.com/photo.jpg' })).toBe(
      'https://cdn.example.com/photo.jpg'
    );
  });

  it('extracts src from object', () => {
    expect(resolveImageUrl({ src: 'https://cdn.example.com/photo.jpg' })).toBe(
      'https://cdn.example.com/photo.jpg'
    );
  });

  it('handles nested array with objects', () => {
    const input = [{ url: 'https://cdn.example.com/first.jpg' }];
    expect(resolveImageUrl(input)).toBe('https://cdn.example.com/first.jpg');
  });

  it('handles array of strings', () => {
    const input = ['https://cdn.example.com/pic1.jpg', 'https://cdn.example.com/pic2.jpg'];
    expect(resolveImageUrl(input)).toBe('https://cdn.example.com/pic1.jpg');
  });

  it('returns first valid URL from array', () => {
    const input = [null, '', 'https://cdn.example.com/valid.jpg'];
    expect(resolveImageUrl(input)).toBe('https://cdn.example.com/valid.jpg');
  });

  it('handles data: URLs', () => {
    const dataUrl = 'data:image/png;base64,iVBOR';
    expect(resolveImageUrl(dataUrl)).toBe(dataUrl);
  });

  it('handles blob: URLs', () => {
    const blobUrl = 'blob:http://localhost/abc-123';
    expect(resolveImageUrl(blobUrl)).toBe(blobUrl);
  });

  it('returns null for empty object', () => {
    expect(resolveImageUrl({})).toBeNull();
  });

  it('returns null for empty array', () => {
    expect(resolveImageUrl([])).toBeNull();
  });
});
