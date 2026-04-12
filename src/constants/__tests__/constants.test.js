import { ITEM_CATEGORIES } from '../../constants/itemCategories';
import { ITEM_CONDITIONS } from '../../constants/itemConditions';
import { SHIPS_FROM_COUNTRIES } from '../../constants/shipsFromCountries';

describe('itemCategories', () => {
  it('has 8 categories', () => {
    expect(ITEM_CATEGORIES).toHaveLength(8);
  });

  it('contains expected categories', () => {
    expect(ITEM_CATEGORIES).toContain('Electronics');
    expect(ITEM_CATEGORIES).toContain('Gaming');
    expect(ITEM_CATEGORIES).toContain('Luxury');
    expect(ITEM_CATEGORIES).toContain('Collectibles');
  });

  it('all entries are non-empty strings', () => {
    ITEM_CATEGORIES.forEach((cat) => {
      expect(typeof cat).toBe('string');
      expect(cat.length).toBeGreaterThan(0);
    });
  });
});

describe('itemConditions', () => {
  it('has 3 conditions', () => {
    expect(ITEM_CONDITIONS).toHaveLength(3);
  });

  it('contains New, Like New, Used', () => {
    expect(ITEM_CONDITIONS).toEqual(['New', 'Like New', 'Used']);
  });
});

describe('shipsFromCountries', () => {
  it('contains Canada', () => {
    expect(SHIPS_FROM_COUNTRIES).toContain('Canada');
  });

  it('contains United States', () => {
    expect(SHIPS_FROM_COUNTRIES).toContain('United States');
  });

  it('contains Japan', () => {
    expect(SHIPS_FROM_COUNTRIES).toContain('Japan');
  });

  it('all entries are non-empty strings', () => {
    SHIPS_FROM_COUNTRIES.forEach((country) => {
      expect(typeof country).toBe('string');
      expect(country.trim().length).toBeGreaterThan(0);
    });
  });

  it('has no duplicates', () => {
    const unique = new Set(SHIPS_FROM_COUNTRIES.map((c) => c.toLowerCase()));
    expect(unique.size).toBe(SHIPS_FROM_COUNTRIES.length);
  });
});
