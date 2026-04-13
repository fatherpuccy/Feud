import { renderHook, act } from '@testing-library/react';
import { AuthProvider, useAuth } from '../../hooks/useAuth';

// Mock all API services that useAuth depends on
jest.mock('../../api/authenticationService', () => ({
  authenticationAuthMeGET: jest.fn(),
  authenticationAuthLoginPOST: jest.fn(),
  authenticationAuthSignupPOST: jest.fn(),
  authenticationAuthGooglePOST: jest.fn(),
}));

jest.mock('../../api/feudgamingplatformService', () => ({
  feudGamingPlatformGetLoggedInUserGET: jest.fn(),
  SERVICE_BASE_URL: 'https://test.xano.io/api:test',
}));

jest.mock('../../api/apiClient', () => ({
  __esModule: true,
  default: { request: jest.fn() },
  setAuthTokens: jest.fn(),
  clearAuthTokens: jest.fn(),
}));

const {
  authenticationAuthMeGET,
  authenticationAuthLoginPOST,
  authenticationAuthSignupPOST,
  authenticationAuthGooglePOST,
} = require('../../api/authenticationService');

const { feudGamingPlatformGetLoggedInUserGET } = require('../../api/feudgamingplatformService');
const { setAuthTokens, clearAuthTokens } = require('../../api/apiClient');

function wrapper({ children }) {
  return <AuthProvider>{children}</AuthProvider>;
}

describe('useAuth', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    localStorage.clear();
  });

  it('throws when used outside AuthProvider', () => {
    // Suppress console.error for this expected error
    const spy = jest.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => renderHook(() => useAuth())).toThrow(
      'useAuth must be used within an AuthProvider'
    );
    spy.mockRestore();
  });

  it('starts with null user and loading=true when no token', async () => {
    const { result } = renderHook(() => useAuth(), { wrapper });

    // After initial load (no token), loading should become false
    await act(async () => {});
    expect(result.current.user).toBeNull();
    expect(result.current.loading).toBe(false);
    expect(result.current.isAuthenticated).toBe(false);
  });

  it('fetches user on mount when accessToken exists in localStorage', async () => {
    localStorage.setItem('accessToken', 'tok_existing');

    const meData = { id: 1, email: 'me@feud.ca' };
    const userData = { id: 1, email: 'me@feud.ca', username: 'feuduser' };

    authenticationAuthMeGET.mockResolvedValueOnce(meData);
    feudGamingPlatformGetLoggedInUserGET.mockResolvedValueOnce(userData);

    const { result } = renderHook(() => useAuth(), { wrapper });

    await act(async () => {});

    expect(authenticationAuthMeGET).toHaveBeenCalled();
    expect(feudGamingPlatformGetLoggedInUserGET).toHaveBeenCalled();
    expect(result.current.user).toBeTruthy();
    expect(result.current.user.email).toBe('me@feud.ca');
    expect(result.current.isAuthenticated).toBe(true);
  });

  it('login sets token and refreshes user', async () => {
    const loginRes = { authToken: 'tok_login', user_id: 1 };
    const meData = { id: 1, email: 'logged@feud.ca' };
    const userData = { id: 1, email: 'logged@feud.ca', username: 'loggeduser' };

    authenticationAuthLoginPOST.mockResolvedValueOnce(loginRes);
    authenticationAuthMeGET.mockResolvedValueOnce(meData);
    feudGamingPlatformGetLoggedInUserGET.mockResolvedValueOnce(userData);

    const { result } = renderHook(() => useAuth(), { wrapper });
    await act(async () => {});

    await act(async () => {
      await result.current.login({ email: 'test@feud.ca', password: 'pass' });
    });

    expect(setAuthTokens).toHaveBeenCalledWith({ accessToken: 'tok_login' });
    expect(result.current.isAuthenticated).toBe(true);
  });

  it('login throws when no token in response', async () => {
    authenticationAuthLoginPOST.mockResolvedValueOnce({ ok: true }); // no token

    const { result } = renderHook(() => useAuth(), { wrapper });
    await act(async () => {});

    await expect(
      act(async () => {
        await result.current.login({ email: 'x', password: 'y' });
      })
    ).rejects.toThrow('Login did not return an authentication token');
  });

  it('signup sets token and refreshes user', async () => {
    const signupRes = { authToken: 'tok_signup' };
    const meData = { id: 2, email: 'new@feud.ca' };
    const userData = { id: 2, email: 'new@feud.ca', username: 'newuser' };

    authenticationAuthSignupPOST.mockResolvedValueOnce(signupRes);
    authenticationAuthMeGET.mockResolvedValueOnce(meData);
    feudGamingPlatformGetLoggedInUserGET.mockResolvedValueOnce(userData);

    const { result } = renderHook(() => useAuth(), { wrapper });
    await act(async () => {});

    await act(async () => {
      await result.current.signup({ email: 'new@feud.ca', password: 'pass' });
    });

    expect(setAuthTokens).toHaveBeenCalledWith({ accessToken: 'tok_signup' });
    expect(result.current.isAuthenticated).toBe(true);
  });

  it('loginWithGoogle sets token and refreshes user', async () => {
    const googleRes = { authToken: 'tok_google' };
    const meData = { id: 3, email: 'goog@feud.ca' };
    const userData = { id: 3, email: 'goog@feud.ca', username: 'googuser' };

    authenticationAuthGooglePOST.mockResolvedValueOnce(googleRes);
    authenticationAuthMeGET.mockResolvedValueOnce(meData);
    feudGamingPlatformGetLoggedInUserGET.mockResolvedValueOnce(userData);

    const { result } = renderHook(() => useAuth(), { wrapper });
    await act(async () => {});

    await act(async () => {
      await result.current.loginWithGoogle('google_id_token_xyz');
    });

    expect(setAuthTokens).toHaveBeenCalledWith({ accessToken: 'tok_google' });
    expect(result.current.isAuthenticated).toBe(true);
  });

  it('logout clears tokens and user', async () => {
    localStorage.setItem('accessToken', 'tok_temp');

    const meData = { id: 1, email: 'temp@feud.ca' };
    authenticationAuthMeGET.mockResolvedValueOnce(meData);
    feudGamingPlatformGetLoggedInUserGET.mockResolvedValueOnce(meData);

    const { result } = renderHook(() => useAuth(), { wrapper });
    await act(async () => {});

    expect(result.current.isAuthenticated).toBe(true);

    act(() => {
      result.current.logout();
    });

    expect(clearAuthTokens).toHaveBeenCalled();
    expect(result.current.user).toBeNull();
    expect(result.current.isAuthenticated).toBe(false);
  });
});
