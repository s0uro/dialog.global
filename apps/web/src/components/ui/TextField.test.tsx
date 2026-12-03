import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { TextField } from './TextField.tsx';

describe('TextField', () => {
  it('associates the label with the input', () => {
    render(<TextField label="Glucose" />);
    expect(screen.getByLabelText('Glucose')).toBeInstanceOf(HTMLInputElement);
  });

  it('links hint and error messages and marks the field invalid', () => {
    render(<TextField label="Glucose" hint="From your meter" error="Enter a valid number." />);
    const input = screen.getByLabelText('Glucose');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAccessibleDescription('From your meter Enter a valid number.');
  });

  it('is valid when there is no error', () => {
    render(<TextField label="Glucose" />);
    expect(screen.getByLabelText('Glucose')).not.toHaveAttribute('aria-invalid');
  });
});
