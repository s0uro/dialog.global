import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react-native';
import { I18nextProvider } from 'react-i18next';
import { initI18n } from '../src/i18n/i18n';
import { api } from '../src/lib/api';
import { ServiceStatus } from '../src/features/system/ServiceStatus';

async function renderStatus() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <I18nextProvider i18n={initI18n()}>
      <QueryClientProvider client={client}>
        <ServiceStatus />
      </QueryClientProvider>
    </I18nextProvider>,
  );
}

describe('ServiceStatus (mobile)', () => {
  afterEach(() => jest.restoreAllMocks());

  it('renders details returned by the API', async () => {
    jest.spyOn(api.system, 'getInfo').mockResolvedValue({
      service: 'GlucoTrack API',
      version: '1.2.3',
      apiVersion: '1.0',
      serverTimeUtc: '2026-12-03T10:00:00Z',
      supportedLanguages: ['en', 'el'],
    });
    await renderStatus();

    expect(await screen.findByText('Connected to the GlucoTrack service')).toBeOnTheScreen();
    expect(screen.getByText('API version 1.0 · build 1.2.3')).toBeOnTheScreen();
  });

  it('renders a retry action when the API is unreachable', async () => {
    jest.spyOn(api.system, 'getInfo').mockRejectedValue(new Error('offline'));
    await renderStatus();

    expect(
      await screen.findByText('The GlucoTrack service cannot be reached right now.'),
    ).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Try again' })).toBeOnTheScreen();
  });
});
