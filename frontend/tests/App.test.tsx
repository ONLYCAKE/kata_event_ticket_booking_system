import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import App from '../src/App';

describe('App landing page', () => {
  it('renders the application title, description, and status indicator', () => {
    render(<App />);

    expect(
      screen.getByRole('heading', { name: /event ticket booking system/i })
    ).toBeInTheDocument();
    expect(screen.getByText(/discover upcoming events/i)).toBeInTheDocument();
    expect(screen.getByText(/application status/i)).toBeInTheDocument();
  });
});
