import {
  REQUIRED_SETTINGS_FIELDS,
  getMissingRequiredSettingsFieldsFromUser,
  getMissingRequiredSettingsFieldsFromForm,
} from '../../lib/profileCompleteness';

describe('profileCompleteness', () => {
  describe('REQUIRED_SETTINGS_FIELDS', () => {
    it('contains expected field IDs', () => {
      const ids = REQUIRED_SETTINGS_FIELDS.map((f) => f.id);
      expect(ids).toContain('email');
      expect(ids).toContain('username');
      expect(ids).toContain('firstName');
      expect(ids).toContain('lastName');
      expect(ids).toContain('phone');
      expect(ids).toContain('country');
      expect(ids).toContain('addressLine1');
      expect(ids).toContain('city');
      expect(ids).toContain('stateRegion');
      expect(ids).toContain('postalCode');
    });
  });

  describe('getMissingRequiredSettingsFieldsFromUser', () => {
    it('returns all fields for empty user', () => {
      const missing = getMissingRequiredSettingsFieldsFromUser({});
      expect(missing.length).toBe(REQUIRED_SETTINGS_FIELDS.length);
    });

    it('returns all fields for null', () => {
      const missing = getMissingRequiredSettingsFieldsFromUser(null);
      expect(missing.length).toBe(REQUIRED_SETTINGS_FIELDS.length);
    });

    it('returns empty array for fully filled user', () => {
      const user = {
        email: 'test@feud.ca',
        username: 'feuduser',
        first_name: 'Test',
        last_name: 'User',
        phone: '+1234567890',
        country_of_residence: 'Canada',
        address_line1: '123 Main St',
        city: 'Toronto',
        state_region: 'ON',
        postal_code: 'M5V 1A1',
      };
      const missing = getMissingRequiredSettingsFieldsFromUser(user);
      expect(missing).toEqual([]);
    });

    it('detects missing email', () => {
      const user = {
        username: 'feuduser',
        first_name: 'Test',
        last_name: 'User',
        phone: '+1234567890',
        country_of_residence: 'Canada',
        address_line1: '123 Main St',
        city: 'Toronto',
        state_region: 'ON',
        postal_code: 'M5V 1A1',
      };
      const missing = getMissingRequiredSettingsFieldsFromUser(user);
      expect(missing.map((f) => f.id)).toContain('email');
      expect(missing.length).toBe(1);
    });

    it('rejects invalid country', () => {
      const user = {
        email: 'test@feud.ca',
        username: 'feuduser',
        first_name: 'Test',
        last_name: 'User',
        phone: '+1234567890',
        country_of_residence: 'Narnia', // invalid
        address_line1: '123 Main St',
        city: 'Toronto',
        state_region: 'ON',
        postal_code: 'M5V 1A1',
      };
      const missing = getMissingRequiredSettingsFieldsFromUser(user);
      expect(missing.map((f) => f.id)).toContain('country');
    });

    it('trims whitespace-only values as missing', () => {
      const user = {
        email: '   ',
        username: 'feuduser',
        first_name: 'Test',
        last_name: 'User',
        phone: '+1234567890',
        country_of_residence: 'Canada',
        address_line1: '123 Main St',
        city: 'Toronto',
        state_region: 'ON',
        postal_code: 'M5V 1A1',
      };
      const missing = getMissingRequiredSettingsFieldsFromUser(user);
      expect(missing.map((f) => f.id)).toContain('email');
    });
  });

  describe('getMissingRequiredSettingsFieldsFromForm', () => {
    it('returns all fields for empty form', () => {
      const missing = getMissingRequiredSettingsFieldsFromForm({});
      expect(missing.length).toBe(REQUIRED_SETTINGS_FIELDS.length);
    });

    it('returns empty array for filled form using formKey names', () => {
      const form = {
        email: 'test@feud.ca',
        username: 'feuduser',
        firstName: 'Test',
        lastName: 'User',
        phone: '+1234567890',
        country: 'Canada',
        addressLine1: '123 Main St',
        city: 'Toronto',
        stateRegion: 'ON',
        postalCode: 'M5V 1A1',
      };
      const missing = getMissingRequiredSettingsFieldsFromForm(form);
      expect(missing).toEqual([]);
    });
  });
});
