import { cn } from '../../lib/utils';

describe('cn (classNames utility)', () => {
  it('joins class names with space', () => {
    expect(cn('a', 'b', 'c')).toBe('a b c');
  });

  it('filters out falsy values', () => {
    expect(cn('a', null, undefined, false, 0, '', 'b')).toBe('a b');
  });

  it('returns empty string when no truthy classes', () => {
    expect(cn(null, false, undefined)).toBe('');
  });

  it('handles single class', () => {
    expect(cn('active')).toBe('active');
  });

  it('handles no arguments', () => {
    expect(cn()).toBe('');
  });
});
