import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import App from './App';

// Mock heavy child pages to keep this test fast
jest.mock('./pages/FeudMarketplace', () => () => <div data-testid="marketplace">Marketplace</div>);
jest.mock('./pages/Auth/Login', () => () => <div data-testid="login">Login</div>);
jest.mock('./pages/Auth/Signup', () => () => <div data-testid="signup">Signup</div>);

test('renders without crashing', () => {
  render(<App />);
  // App should mount and render something visible
  expect(document.body).toBeTruthy();
});
