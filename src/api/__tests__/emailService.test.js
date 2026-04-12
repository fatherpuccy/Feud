import apiClient from '../../api/apiClient';
import {
  emailContactFeedbackPOST,
  emailMessageFeudHostPOST,
} from '../../api/emailService';

jest.mock('../../api/apiClient', () => {
  const mockRequest = jest.fn();
  return {
    __esModule: true,
    default: { request: mockRequest },
    setAuthTokens: jest.fn(),
    clearAuthTokens: jest.fn(),
  };
});

describe('emailService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('emailContactFeedbackPOST', () => {
    it('calls /contact/feedback with POST', async () => {
      apiClient.request.mockResolvedValueOnce({ data: { ok: true } });

      const result = await emailContactFeedbackPOST({
        data: { name: 'Test', email: 'test@test.com', message: 'Hello' },
      });

      expect(apiClient.request).toHaveBeenCalledWith(
        expect.objectContaining({
          url: '/contact/feedback',
          method: 'POST',
        })
      );
      expect(result).toEqual({ ok: true });
    });

    it('throws on API error', async () => {
      apiClient.request.mockRejectedValueOnce({
        response: { status: 500, data: { message: 'Email service down' } },
      });

      await expect(
        emailContactFeedbackPOST({ data: { message: 'test' } })
      ).rejects.toThrow('Email service down');
    });
  });

  describe('emailMessageFeudHostPOST', () => {
    it('calls /message/feud_host with POST', async () => {
      apiClient.request.mockResolvedValueOnce({ data: { sent: true } });

      const result = await emailMessageFeudHostPOST({
        data: { feud_id: 1, message: 'Question about the feud' },
      });

      expect(apiClient.request).toHaveBeenCalledWith(
        expect.objectContaining({
          url: '/message/feud_host',
          method: 'POST',
        })
      );
      expect(result.sent).toBe(true);
    });
  });
});
