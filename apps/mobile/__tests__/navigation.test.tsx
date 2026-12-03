import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import { NetworkError } from '@glucotrack/api-client';
import { api } from '../src/lib/api';

describe('mobile navigation', () => {
  beforeEach(() => {
    jest.spyOn(api.system, 'getInfo').mockRejectedValue(new NetworkError('offline'));
  });

  afterEach(() => jest.restoreAllMocks());

  it('shows the five main tabs and starts on Home', async () => {
    await renderRouter('./app', { initialUrl: '/' });

    for (const label of ['Home', 'Glucose', 'Add', 'Nutrition', 'Profile']) {
      expect(await screen.findAllByText(label)).not.toHaveLength(0);
    }
    expect(screen).toHavePathname('/');
    expect(await screen.findByText('In early development')).toBeOnTheScreen();
  });

  it('shows an honest not-available message on unimplemented tabs', async () => {
    await renderRouter('./app', { initialUrl: '/glucose' });

    expect(await screen.findByText('Not available yet')).toBeOnTheScreen();
  });

  it('switches the interface to Greek from the profile tab', async () => {
    await renderRouter('./app', { initialUrl: '/profile' });

    await fireEvent.press(await screen.findByRole('button', { name: 'Ελληνικά' }));

    await waitFor(() => expect(screen.getAllByText('Προφίλ').length).toBeGreaterThan(0));
    expect(screen.getByText('Γλώσσα')).toBeOnTheScreen();
  });
});
