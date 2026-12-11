import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { EmptyState } from '../src/components/common/EmptyState';
import { ErrorState } from '../src/components/common/ErrorState';
import { LoadingState } from '../src/components/common/LoadingState';
import { Button } from '../src/components/ui/Button';
import { Dialog } from '../src/components/ui/Dialog';
import { Input } from '../src/components/ui/Input';
import { ToastProvider } from '../src/context/ToastContext';
import { useToast } from '../src/context/toast-context';

function ToastTrigger() {
  const { showToast } = useToast();
  return (
    <Button onClick={() => showToast({ title: 'Saved!', variant: 'success' })}>
      Trigger Toast
    </Button>
  );
}

describe('Design System & Common State Tests (UI-001..UI-007)', () => {
  it('UI-001: Button renders and handles click', () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Book Now</Button>);
    const btn = screen.getByRole('button', { name: 'Book Now' });
    fireEvent.click(btn);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('UI-002: Input associates accessible label and error message', () => {
    render(<Input label="Email address" error="Invalid email" />);
    const input = screen.getByLabelText('Email address');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByRole('alert')).toHaveTextContent('Invalid email');
  });

  it('UI-003: Dialog opens and closes', () => {
    const onClose = vi.fn();
    render(
      <Dialog open={true} onClose={onClose} title="Confirm Action">
        <p>Dialog body</p>
      </Dialog>
    );
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Close dialog' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('UI-004: Toast notifications display', () => {
    render(
      <ToastProvider>
        <ToastTrigger />
      </ToastProvider>
    );
    fireEvent.click(screen.getByRole('button', { name: 'Trigger Toast' }));
    expect(screen.getByRole('status')).toHaveTextContent('Saved!');
  });

  it('UI-005..UI-007: LoadingState, EmptyState, and ErrorState render properly', () => {
    const onRetry = vi.fn();
    render(
      <div>
        <LoadingState count={2} />
        <EmptyState title="Nothing here" description="No items found" />
        <ErrorState message="Server unreachable" onRetry={onRetry} />
      </div>
    );

    expect(screen.getByLabelText('Loading content')).toBeInTheDocument();
    expect(screen.getByText('Nothing here')).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('Server unreachable');
    fireEvent.click(screen.getByRole('button', { name: 'Try Again' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});
