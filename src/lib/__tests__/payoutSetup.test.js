import {
  getSellerPayoutStatus,
  isSellerPayoutReady,
  isProviderPayoutReady,
  getMissingPayoutSetupFieldsFromUser,
  getMissingPayoutSetupCountFromUser,
  getSellerPayoutStatusDetails,
  formatPayoutStatusTimestamp,
  PAYOUT_STATUS_LABELS,
  PAYOUT_STATUS_STYLES,
  setLocalPayoutStatusMeta,
  LOCAL_PAYOUT_STATUS_META_KEY,
} from '../../lib/payoutSetup';

describe('payoutSetup', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  describe('getSellerPayoutStatus', () => {
    it('returns "not_set" for null/empty user', () => {
      expect(getSellerPayoutStatus(null)).toBe('not_set');
      expect(getSellerPayoutStatus({})).toBe('not_set');
    });

    it('returns "ready" when provider status is ready and IDs are set', () => {
      const user = {
        provider_consumer_id: 'con_123',
        provider_payout_destination_id: 'dest_456',
        provider_payout_status: 'ready',
      };
      expect(getSellerPayoutStatus(user)).toBe('ready');
    });

    it('returns "not_set" when status is ready but IDs are missing', () => {
      const user = {
        provider_consumer_id: '',
        provider_payout_destination_id: '',
        provider_payout_status: 'ready',
      };
      expect(getSellerPayoutStatus(user)).toBe('not_set');
    });

    it('returns "pending" when provider status is pending', () => {
      const user = {
        provider_payout_status: 'pending',
      };
      expect(getSellerPayoutStatus(user)).toBe('pending');
    });

    it('returns "error" when provider status is error', () => {
      const user = {
        provider_payout_status: 'error',
      };
      expect(getSellerPayoutStatus(user)).toBe('error');
    });

    it('reads from localStorage when provider status is not_set', () => {
      setLocalPayoutStatusMeta({ status: 'pending' });
      const user = { provider_payout_status: 'not_set' };
      expect(getSellerPayoutStatus(user)).toBe('pending');
    });
  });

  describe('isSellerPayoutReady', () => {
    it('returns true when status is ready', () => {
      const user = {
        provider_consumer_id: 'c',
        provider_payout_destination_id: 'd',
        provider_payout_status: 'ready',
      };
      expect(isSellerPayoutReady(user)).toBe(true);
    });

    it('returns false for not_set', () => {
      expect(isSellerPayoutReady({})).toBe(false);
    });
  });

  describe('isProviderPayoutReady', () => {
    it('returns true only when status is ready AND both IDs set', () => {
      expect(
        isProviderPayoutReady({
          provider_consumer_id: 'c',
          provider_payout_destination_id: 'd',
          provider_payout_status: 'ready',
        })
      ).toBe(true);

      expect(
        isProviderPayoutReady({
          provider_consumer_id: '',
          provider_payout_destination_id: 'd',
          provider_payout_status: 'ready',
        })
      ).toBe(false);
    });
  });

  describe('getMissingPayoutSetupFieldsFromUser', () => {
    it('returns empty array when payout is ready', () => {
      const user = {
        provider_consumer_id: 'c',
        provider_payout_destination_id: 'd',
        provider_payout_status: 'ready',
      };
      expect(getMissingPayoutSetupFieldsFromUser(user)).toEqual([]);
    });

    it('returns missing fields when not set', () => {
      const missing = getMissingPayoutSetupFieldsFromUser({});
      expect(missing.length).toBeGreaterThan(0);
      expect(missing).toContain('consumer_id');
      expect(missing).toContain('payment_account_id');
    });
  });

  describe('getMissingPayoutSetupCountFromUser', () => {
    it('returns 0 when ready', () => {
      const user = {
        provider_consumer_id: 'c',
        provider_payout_destination_id: 'd',
        provider_payout_status: 'ready',
      };
      expect(getMissingPayoutSetupCountFromUser(user)).toBe(0);
    });

    it('returns count > 0 when not ready', () => {
      expect(getMissingPayoutSetupCountFromUser({})).toBeGreaterThan(0);
    });
  });

  describe('getSellerPayoutStatusDetails', () => {
    it('returns status, label, and style', () => {
      const details = getSellerPayoutStatusDetails({});
      expect(details.status).toBe('not_set');
      expect(details.label).toBe('Not set');
      expect(details.styleClass).toBeTruthy();
    });
  });

  describe('formatPayoutStatusTimestamp', () => {
    it('returns empty string for null/empty', () => {
      expect(formatPayoutStatusTimestamp(null)).toBe('');
      expect(formatPayoutStatusTimestamp('')).toBe('');
    });

    it('formats a valid date', () => {
      const result = formatPayoutStatusTimestamp('2024-01-15T10:30:00Z');
      expect(result).toBeTruthy();
      expect(result).not.toBe('');
    });

    it('returns raw string for invalid date', () => {
      expect(formatPayoutStatusTimestamp('not-a-date')).toBe('not-a-date');
    });
  });

  describe('setLocalPayoutStatusMeta', () => {
    it('writes to localStorage', () => {
      setLocalPayoutStatusMeta({ status: 'pending', lastError: 'oops' });
      const stored = JSON.parse(localStorage.getItem(LOCAL_PAYOUT_STATUS_META_KEY));
      expect(stored.status).toBe('pending');
      expect(stored.lastError).toBe('oops');
    });
  });

  describe('constants', () => {
    it('PAYOUT_STATUS_LABELS has all statuses', () => {
      expect(PAYOUT_STATUS_LABELS.ready).toBe('Ready');
      expect(PAYOUT_STATUS_LABELS.not_set).toBe('Not set');
    });

    it('PAYOUT_STATUS_STYLES has all statuses', () => {
      expect(PAYOUT_STATUS_STYLES.ready).toMatch(/emerald/);
      expect(PAYOUT_STATUS_STYLES.error).toMatch(/red/);
    });
  });
});
