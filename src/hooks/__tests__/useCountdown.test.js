import { renderHook, act } from '@testing-library/react';
import { useCountdown } from '../../hooks/useCountdown';

describe('useCountdown', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('returns null parts when target is null', () => {
    const { result } = renderHook(() => useCountdown(null));
    expect(result.current.parts).toBeNull();
    expect(result.current.text).toBeNull();
    expect(result.current.done).toBe(false);
  });

  it('calculates remaining time from a future timestamp', () => {
    const future = Date.now() + 90_000; // 90 seconds from now
    const { result } = renderHook(() => useCountdown(future));

    expect(result.current.done).toBe(false);
    expect(result.current.remaining).toBeGreaterThan(0);
    expect(result.current.parts).toBeTruthy();
    expect(result.current.parts.minutes).toBeGreaterThanOrEqual(1);
  });

  it('calculates remaining time from an ISO date string', () => {
    const future = new Date(Date.now() + 3600_000).toISOString(); // 1 hour
    const { result } = renderHook(() => useCountdown(future));

    expect(result.current.done).toBe(false);
    expect(result.current.parts.hours).toBeGreaterThanOrEqual(0);
  });

  it('reports done=true when target is in the past', () => {
    const past = Date.now() - 1000;
    const { result } = renderHook(() => useCountdown(past));

    expect(result.current.done).toBe(true);
    expect(result.current.remaining).toBe(0);
  });

  it('uses remainingMs option as time-left from now', () => {
    const { result } = renderHook(() =>
      useCountdown(null, { remainingMs: 120_000 }) // 2 minutes
    );

    expect(result.current.done).toBe(false);
    expect(result.current.parts.minutes).toBeGreaterThanOrEqual(1);
  });

  it('ticks down after intervals', () => {
    const { result } = renderHook(() =>
      useCountdown(null, { remainingMs: 5000 }) // 5 seconds
    );

    const initialRemaining = result.current.remaining;

    act(() => {
      jest.advanceTimersByTime(2000);
    });

    expect(result.current.remaining).toBeLessThan(initialRemaining);
  });

  it('formats text with days when > 24h', () => {
    const future = Date.now() + 2 * 86400_000 + 3600_000; // 2d 1h
    const { result } = renderHook(() => useCountdown(future));

    expect(result.current.text).toMatch(/2d/);
  });

  it('formats text without days when < 24h', () => {
    const future = Date.now() + 3661_000; // ~1h 1m 1s
    const { result } = renderHook(() => useCountdown(future));

    expect(result.current.text).toMatch(/h/);
    expect(result.current.text).not.toMatch(/d/);
  });

  it('returns null for invalid date string', () => {
    const { result } = renderHook(() => useCountdown('not-a-date'));
    expect(result.current.parts).toBeNull();
  });
});
