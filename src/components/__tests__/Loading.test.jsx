import { render, screen } from '@testing-library/react';
import { Loading } from '../../components/Loading';

describe('Loading', () => {
  it('renders with default text', () => {
    render(<Loading />);
    expect(screen.getByText('Loading...')).toBeInTheDocument();
  });

  it('renders with custom text', () => {
    render(<Loading text="Please wait..." />);
    expect(screen.getByText('Please wait...')).toBeInTheDocument();
  });

  it('renders the logo animation image', () => {
    render(<Loading />);
    const img = screen.getByRole('img');
    expect(img).toHaveAttribute('src', '/images/feud-logo-animation.gif');
  });

  it('has sr-only text for accessibility', () => {
    render(<Loading text="Fetching data..." />);
    const srText = screen.getByText('Fetching data...');
    expect(srText).toHaveClass('sr-only');
  });
});
