import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NetworkError } from '@glucotrack/api-client';
import { describe, expect, it, vi } from 'vitest';
import { api } from '../../lib/api.ts';
import { renderWithProviders } from '../../test/render.tsx';
import { ServiceStatus } from './ServiceStatus.tsx';

const info = {
  service: 'GlucoTrack API',
  version: '1.2.3',
  apiVersion: '1.0',
  serverTimeUtc: '2026-12-03T10:00:00Z',
  supportedLanguages: ['en', 'el'],
};

describe('ServiceStatus', () => {
  it('shows real connection details returned by the API', async () => {
    vi.spyOn(api.system, 'getInfo').mockResolvedValue(info);
    renderWithProviders(<ServiceStatus />);

    expect(await screen.findByText('Connected to the GlucoTrack service')).toBeInTheDocument();
    expect(screen.getByText('API version 1.0 · build 1.2.3')).toBeInTheDocument();
  });

  it('shows an offline message and lets the user retry', async () => {
    const getInfo = vi
      .spyOn(api.system, 'getInfo')
      .mockRejectedValueOnce(new NetworkError('down'))
      .mockResolvedValueOnce(info);
    renderWithProviders(<ServiceStatus />);

    expect(
      await screen.findByText('The GlucoTrack service cannot be reached right now.'),
    ).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('Connected to the GlucoTrack service')).toBeInTheDocument();
    expect(getInfo).toHaveBeenCalledTimes(2);
  });

  it('is localized in Greek', async () => {
    vi.spyOn(api.system, 'getInfo').mockResolvedValue(info);
    renderWithProviders(<ServiceStatus />, { language: 'el' });

    expect(await screen.findByText('Συνδέθηκε με την υπηρεσία GlucoTrack')).toBeInTheDocument();
  });
});
