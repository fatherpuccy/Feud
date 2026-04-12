import apiClient from '../../api/apiClient';
import {
  authenticationAuthLoginPOST,
  authenticationAuthMeGET,
  authenticationAuthSignupPOST,
  authenticationAuthGooglePOST,
  authenticationAuthForgotPasswordPOST,
  authenticationAuthResetPasswordPOST,
  authenticationUserUpdateProfilePATCH,
} from '../../api/authenticationService';

// Mock apiClient.request
jest.mock('../../api/apiClient', () => {
  const mockRequest = jest.fn();
  return {
    __esModule: true,
    default: { request: mockRequest },
    setAuthTokens: jest.fn(),
    clearAuthTokens: jest.fn(),
  };
});

describe('authenticationService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    localStorage.clear();
  });

  describe('authenticationAuthLoginPOST', () => {
    it('calls /auth/login with POST and returns payload with user', async () => {
      const loginPayload = { authToken: 'tok_abc', user_id: 1 };
      const mePayload = { id: 1, email: 'test@feud.ca' };

      apiClient.request
        .mockResolvedValueOnce({ data: loginPayload }) // login
        .mockResolvedValueOnce({ data: mePayload });   // /auth/me

      const result = await authenticationAuthLoginPOST({
        data: { email: 'test@feud.ca', password: 'pass123' },
      });

      expect(apiClient.request).toHaveBeenCalledWith(
        expect.objectContaining({
          url: '/auth/login',
          method: 'POST',
          data: { email: 'test@feud.ca', password: 'pass123' },
        })
      );
      expect(result).toMatchObject({ authToken: 'tok_abc', user: mePayload });
    });

    it('throws on API error', async () => {
      apiClient.request.mockRejectedValueOnce({
        response: { status: 401, data: { message: 'Invalid credentials' } },
      });

      await expect(
        authenticationAuthLoginPOST({ data: { email: 'bad@email.com', password: 'wrong' } })
      ).rejects.toThrow('Invalid credentials');
    });
  });

  describe('authenticationAuthMeGET', () => {
    it('calls /auth/me with GET', async () => {
      const mePayload = { id: 1, email: 'me@feud.ca' };
      apiClient.request.mockResolvedValueOnce({ data: mePayload });

      const result = await authenticationAuthMeGET();

      expect(apiClient.request).toHaveBeenCalledWith(
        expect.objectContaining({
          url: '/auth/me',
          method: 'GET',
        })
      );
      expect(result).toEqual(mePayload);
    });
  });

  describe('authenticationAuthSignupPOST', () => {
    it('calls /auth/signup with POST and copies referral to referral_code', async () => {
      const signupPayload = { authToken: 'tok_signup' };
      const mePayload = { id: 2, email: 'new@feud.ca' };

      apiClient.request
        .mockResolvedValueOnce({ data: signupPayload })
        .mockResolvedValueOnce({ data: mePayload });

      const result = await authenticationAuthSignupPOST({
        data: { email: 'new@feud.ca', password: 'pass', referral: 'REF123' },
      });

      // Verify referral was copied to referral_code
      const callData = apiClient.request.mock.calls[0][0].data;
      expect(callData.referral_code).toBe('REF123');
      expect(result.user).toEqual(mePayload);
    });
  });

  describe('authenticationAuthGooglePOST', () => {
    it('calls /auth/google with POST', async () => {
      const payload = { authToken: 'tok_google' };
      const mePayload = { id: 3, email: 'google@feud.ca' };

      apiClient.request
        .mockResolvedValueOnce({ data: payload })
        .mockResolvedValueOnce({ data: mePayload });

      const result = await authenticationAuthGooglePOST({
        data: { id_token: 'google_id_tok' },
      });

      expect(apiClient.request).toHaveBeenCalledWith(
        expect.objectContaining({
          url: '/auth/google',
          method: 'POST',
        })
      );
      expect(result.user).toEqual(mePayload);
    });
  });

  describe('authenticationAuthForgotPasswordPOST', () => {
    it('calls /auth/forgot_password with POST', async () => {
      apiClient.request.mockResolvedValueOnce({ data: { ok: true } });

      const result = await authenticationAuthForgotPasswordPOST({
        data: { email: 'forgot@feud.ca' },
      });

      expect(apiClient.request).toHaveBeenCalledWith(
        expect.objectContaining({
          url: '/auth/forgot_password',
          method: 'POST',
        })
      );
      expect(result).toEqual({ ok: true });
    });
  });

  describe('authenticationAuthResetPasswordPOST', () => {
    it('calls /auth/reset_password with POST', async () => {
      apiClient.request.mockResolvedValueOnce({ data: { ok: true } });

      const result = await authenticationAuthResetPasswordPOST({
        data: { token: 'reset_tok', password: 'newpass' },
      });

      expect(apiClient.request).toHaveBeenCalledWith(
        expect.objectContaining({
          url: '/auth/reset_password',
          method: 'POST',
        })
      );
      expect(result).toEqual({ ok: true });
    });
  });

  describe('authenticationUserUpdateProfilePATCH', () => {
    it('calls /user/update_profile with PATCH', async () => {
      apiClient.request.mockResolvedValueOnce({ data: { id: 1, username: 'updated' } });

      const result = await authenticationUserUpdateProfilePATCH({
        data: { username: 'updated' },
      });

      expect(apiClient.request).toHaveBeenCalledWith(
        expect.objectContaining({
          url: '/user/update_profile',
          method: 'PATCH',
        })
      );
      expect(result.username).toBe('updated');
    });
  });
});
