import { handleApiError } from '../../api/errors';

describe('handleApiError', () => {
  it('throws with the response message', () => {
    const error = {
      response: { status: 400, data: { message: 'Bad request' } },
    };
    expect(() => handleApiError(error)).toThrow('Bad request');
  });

  it('extracts error field when message is absent', () => {
    const error = {
      response: { status: 422, data: { error: 'Validation failed' } },
    };
    expect(() => handleApiError(error)).toThrow('Validation failed');
  });

  it('extracts detail field as fallback', () => {
    const error = {
      response: { status: 500, data: { detail: 'Internal server detail' } },
    };
    expect(() => handleApiError(error)).toThrow('Internal server detail');
  });

  it('falls back to error.message when no response data', () => {
    const error = { message: 'Network Error' };
    expect(() => handleApiError(error)).toThrow('Network Error');
  });

  it('uses "Request failed" when nothing is available', () => {
    expect(() => handleApiError({})).toThrow('Request failed');
  });

  it('attaches status to the thrown error', () => {
    const error = {
      response: { status: 404, data: { message: 'Not found' } },
    };
    try {
      handleApiError(error);
    } catch (e) {
      expect(e.status).toBe(404);
    }
  });

  it('attaches data to the thrown error', () => {
    const errorData = { message: 'Gone', foo: 'bar' };
    const error = {
      response: { status: 410, data: errorData },
    };
    try {
      handleApiError(error);
    } catch (e) {
      expect(e.data).toEqual(errorData);
    }
  });

  it('mentions CORS when message contains Network/CORS error and no response', () => {
    const error = { message: 'Network/CORS error contacting API' };
    try {
      handleApiError(error);
    } catch (e) {
      expect(e.message).toMatch(/CORS/i);
    }
  });
});
