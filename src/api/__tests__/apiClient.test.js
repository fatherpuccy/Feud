import { setAuthTokens, clearAuthTokens } from '../../api/apiClient';

// apiClient.js relies on axios which is auto-mocked from src/__mocks__/axios.js

describe('apiClient token helpers', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  describe('setAuthTokens', () => {
    it('stores accessToken in localStorage', () => {
      setAuthTokens({ accessToken: 'tok_123' });
      expect(localStorage.getItem('accessToken')).toBe('tok_123');
    });

    it('removes refreshToken from localStorage', () => {
      localStorage.setItem('refreshToken', 'old_rt');
      setAuthTokens({ accessToken: 'tok_456' });
      expect(localStorage.getItem('refreshToken')).toBeNull();
    });

    it('does nothing when called with empty object', () => {
      localStorage.setItem('accessToken', 'existing');
      setAuthTokens({});
      // accessToken should remain because we only set if accessToken is truthy
      expect(localStorage.getItem('accessToken')).toBe('existing');
    });
  });

  describe('clearAuthTokens', () => {
    it('removes accessToken from localStorage', () => {
      localStorage.setItem('accessToken', 'tok_789');
      clearAuthTokens();
      expect(localStorage.getItem('accessToken')).toBeNull();
    });

    it('removes refreshToken from localStorage', () => {
      localStorage.setItem('refreshToken', 'rt_123');
      clearAuthTokens();
      expect(localStorage.getItem('refreshToken')).toBeNull();
    });

    it('does not throw when localStorage is empty', () => {
      expect(() => clearAuthTokens()).not.toThrow();
    });
  });
});
