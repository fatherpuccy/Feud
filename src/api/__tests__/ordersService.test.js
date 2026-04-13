import apiClient from '../../api/apiClient';
import {
  ordersSubmitTrackingPOST,
  ordersCreateFromFeudEndPOST,
  ordersConfirmReceiptGET,
  ordersConfirmReceiptPOST,
  ordersOpenDisputePOST,
} from '../../api/ordersService';

jest.mock('../../api/apiClient', () => {
  const mockRequest = jest.fn();
  return {
    __esModule: true,
    default: { request: mockRequest },
    setAuthTokens: jest.fn(),
    clearAuthTokens: jest.fn(),
  };
});

jest.mock('../../api/feudgamingplatformService', () => ({
  SERVICE_BASE_URL: 'https://test.xano.io/api:test',
}));

describe('ordersService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('ordersSubmitTrackingPOST', () => {
    it('calls /orders/:id/submit_tracking with POST', async () => {
      apiClient.request.mockResolvedValueOnce({ data: { ok: true } });

      const result = await ordersSubmitTrackingPOST(42, {
        carrier: 'UPS',
        tracking_number: '1Z999AA',
      });

      expect(apiClient.request).toHaveBeenCalledWith(
        expect.objectContaining({
          url: '/orders/42/submit_tracking',
          method: 'POST',
          data: { carrier: 'UPS', tracking_number: '1Z999AA' },
        })
      );
      expect(result).toEqual({ ok: true });
    });
  });

  describe('ordersCreateFromFeudEndPOST', () => {
    it('calls /orders/create_from_feud_end with POST', async () => {
      apiClient.request.mockResolvedValueOnce({ data: { order_id: 99 } });

      const result = await ordersCreateFromFeudEndPOST({ feud_id: 10 });

      expect(apiClient.request).toHaveBeenCalledWith(
        expect.objectContaining({
          url: '/orders/create_from_feud_end',
          method: 'POST',
        })
      );
      expect(result.order_id).toBe(99);
    });
  });

  describe('ordersConfirmReceiptGET', () => {
    it('calls /confirm-receipt with GET and passes token as query', async () => {
      apiClient.request.mockResolvedValueOnce({ data: { confirmed: true } });

      const result = await ordersConfirmReceiptGET({
        query: { token: 'tok_confirm' },
      });

      expect(apiClient.request).toHaveBeenCalledWith(
        expect.objectContaining({
          url: '/confirm-receipt',
          method: 'GET',
          params: { token: 'tok_confirm' },
        })
      );
      expect(result.confirmed).toBe(true);
    });
  });

  describe('ordersConfirmReceiptPOST', () => {
    it('calls /confirm-receipt with POST', async () => {
      apiClient.request.mockResolvedValueOnce({ data: { ok: true } });

      const result = await ordersConfirmReceiptPOST({ token: 'tok_confirm' });

      expect(apiClient.request).toHaveBeenCalledWith(
        expect.objectContaining({
          url: '/confirm-receipt',
          method: 'POST',
          data: { token: 'tok_confirm' },
        })
      );
      expect(result.ok).toBe(true);
    });
  });

  describe('ordersOpenDisputePOST', () => {
    it('sends JSON when no File/Blob is provided', async () => {
      apiClient.request.mockResolvedValueOnce({ data: { dispute_id: 5 } });

      const result = await ordersOpenDisputePOST({
        token: 'tok_d',
        description: 'Item damaged',
        dispute_nature: 'damaged',
      });

      expect(apiClient.request).toHaveBeenCalledWith(
        expect.objectContaining({
          url: '/open-dispute',
          method: 'POST',
        })
      );
      expect(result.dispute_id).toBe(5);
    });

    it('sends FormData when a File is provided', async () => {
      apiClient.request.mockResolvedValueOnce({ data: { dispute_id: 6 } });

      const file = new File(['image'], 'photo.jpg', { type: 'image/jpeg' });
      const result = await ordersOpenDisputePOST({
        token: 'tok_d2',
        description: 'Not as described',
        item_picture: file,
      });

      const sentData = apiClient.request.mock.calls[0][0].data;
      expect(sentData).toBeInstanceOf(FormData);
      expect(result.dispute_id).toBe(6);
    });
  });
});
