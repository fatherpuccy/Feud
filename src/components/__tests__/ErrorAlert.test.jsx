import { render, screen } from '@testing-library/react';
import { ErrorAlert } from '../../components/ErrorAlert';

describe('ErrorAlert', () => {
  it('renders nothing when error is null', () => {
    const { container } = render(<ErrorAlert error={null} />);
    expect(container.firstChild).toBeNull();
  });

  it('renders nothing when error is undefined', () => {
    const { container } = render(<ErrorAlert error={undefined} />);
    expect(container.firstChild).toBeNull();
  });

  it('renders error message from error.message', () => {
    render(<ErrorAlert error={{ message: 'Something broke' }} />);
    expect(screen.getByText('Something broke')).toBeInTheDocument();
  });

  it('renders fallback message when error has no message', () => {
    render(<ErrorAlert error={{}} />);
    expect(screen.getByText('Something went wrong')).toBeInTheDocument();
  });

  it('renders "Error" heading', () => {
    render(<ErrorAlert error={{ message: 'Oops' }} />);
    expect(screen.getByText('Error')).toBeInTheDocument();
  });

  it('has the correct styling classes', () => {
    const { container } = render(<ErrorAlert error={{ message: 'Test' }} />);
    const alert = container.firstChild;
    expect(alert).toHaveClass('rounded-md', 'bg-red-50');
  });
});
