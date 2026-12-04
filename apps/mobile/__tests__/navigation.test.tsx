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
    expect(await screen.findByText('Welcome to DIALOG')).toBeOnTheScreen();
    expect(screen.getByText('Nothing recorded yet')).toBeOnTheScreen();
    expect(screen.getByText('Mobile sign-in arrives in Phase 2')).toBeOnTheScreen();
  });

  it('shows an honest not-available message on unimplemented tabs', async () => {
    await renderRouter('./app', { initialUrl: '/glucose' });

    expect(await screen.findByText('Not available yet')).toBeOnTheScreen();
    expect(screen.getByText('Planned · Phase 3')).toBeOnTheScreen();
    expect(screen.getByText('What this module will include')).toBeOnTheScreen();
    // No inputs or buttons beyond the five tabs: nothing pretends to record data.
    expect(screen.getAllByRole('button')).toHaveLength(5);
  });

  it('lists every quick action with its phase, none of them pretending to work', async () => {
    await renderRouter('./app', { initialUrl: '/add' });

    for (const [label, phase] of [
      ['Glucose reading', 3],
      ['Meal', 3],
      ['Insulin', 4],
      ['Medication', 4],
      ['Activity', 4],
    ] as const) {
      expect(await screen.findByText(label)).toBeOnTheScreen();
      expect(screen.getAllByText(`Planned · Phase ${phase}`).length).toBeGreaterThan(0);
    }
    // Only the tab bar is interactive on this screen: no action row is a button.
    expect(screen.getAllByRole('button')).toHaveLength(5);
  });

  it('groups profile settings and marks unbuilt ones as planned', async () => {
    await renderRouter('./app', { initialUrl: '/profile' });

    expect(await screen.findByText('Glucose units')).toBeOnTheScreen();
    expect(screen.getByText('Sign in')).toBeOnTheScreen();
    expect(screen.getAllByText('Planned · Phase 2')).toHaveLength(3);
    expect(screen.getByRole('button', { name: 'English' })).toBeSelected();
  });

  it('switches the interface to Greek from the profile tab', async () => {
    await renderRouter('./app', { initialUrl: '/profile' });

    await fireEvent.press(await screen.findByRole('button', { name: 'Ελληνικά' }));

    await waitFor(() => expect(screen.getAllByText('Προφίλ').length).toBeGreaterThan(0));
    expect(screen.getByText('Γλώσσα')).toBeOnTheScreen();
  });
});
