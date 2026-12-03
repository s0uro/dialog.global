import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Alert, type AlertTone } from './Alert.tsx';

describe('Alert', () => {
  it('uses role="alert" only for critical messages', () => {
    const { rerender } = render(<Alert tone="critical" title="Problem" />);
    expect(screen.getByRole('alert')).toHaveTextContent('Problem');
    rerender(<Alert tone="info" title="Note" />);
    expect(screen.getByRole('status')).toHaveTextContent('Note');
  });

  it('gives every tone a distinct icon so status is not conveyed by colour alone', () => {
    const tones: AlertTone[] = ['info', 'success', 'warning', 'critical'];
    const icons = tones.map((tone) => {
      const { container, unmount } = render(<Alert tone={tone} title={tone} />);
      const icon = container.querySelector('svg')?.getAttribute('data-icon');
      unmount();
      return icon;
    });
    expect(new Set(icons).size).toBe(tones.length);
  });
});
