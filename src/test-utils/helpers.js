import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../hooks/useAuth';

/**
 * Renders a component wrapped with commonly needed providers.
 * Use this instead of plain render() for components that depend on routing or auth.
 */
export function renderWithProviders(ui, { route = '/', authOverrides = {}, ...renderOptions } = {}) {
  function Wrapper({ children }) {
    return (
      <MemoryRouter initialEntries={[route]}>
        <AuthProvider>
          {children}
        </AuthProvider>
      </MemoryRouter>
    );
  }

  return render(ui, { wrapper: Wrapper, ...renderOptions });
}

/**
 * Creates a mock user object matching the shape returned by useAuth.
 */
export function createMockUser(overrides = {}) {
  return {
    id: 1,
    username: 'testuser',
    email: 'test@example.com',
    first_name: 'Test',
    last_name: 'User',
    phone: '+1234567890',
    country_of_residence: 'Canada',
    address_line1: '123 Test St',
    city: 'Toronto',
    state_region: 'ON',
    postal_code: 'M5V 1A1',
    profile_picture: null,
    provider_consumer_id: '',
    provider_payout_destination_id: '',
    provider_payout_status: 'not_set',
    ...overrides,
  };
}

/**
 * Flushes promise microtasks. Use after state updates that happen via async flows.
 */
export function flushPromises() {
  return new Promise(resolve => setTimeout(resolve, 0));
}

/**
 * Silence console.error/warn during a test block. Returns a restore function.
 */
export function silenceConsole() {
  const originalError = console.error;
  const originalWarn = console.warn;
  console.error = jest.fn();
  console.warn = jest.fn();
  return () => {
    console.error = originalError;
    console.warn = originalWarn;
  };
}
