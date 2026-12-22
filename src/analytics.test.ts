import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { CaptureResult } from 'posthog-js';

const { init, capture } = vi.hoisted(() => ({ init: vi.fn(), capture: vi.fn() }));
vi.mock('posthog-js', () => ({ default: { init, capture } }));

beforeEach(() => {
  vi.resetModules();
  vi.unstubAllEnvs();
  init.mockClear();
  capture.mockClear();
});

describe('analytics', () => {
  it('counts the live site only', async () => {
    const { isLiveHost } = await import('./analytics');
    expect(isLiveHost('puzzle.get2.one')).toBe(true);
    expect(isLiveHost('localhost')).toBe(false);
    expect(isLiveHost('get2-jigsaw-git-main-get22.vercel.app')).toBe(false);
  });

  it('sends nothing from localhost, even with a token', async () => {
    vi.stubEnv('VITE_POSTHOG_PROJECT_TOKEN', 'phc_test');
    const { initAnalytics, track } = await import('./analytics');
    initAnalytics();
    track('picker_opened', { from: 'start_button' });
    expect(init).not.toHaveBeenCalled();
    expect(capture).not.toHaveBeenCalled();
  });

  it('labels every event with the app on the live site', async () => {
    vi.stubEnv('VITE_POSTHOG_PROJECT_TOKEN', 'phc_test');
    vi.stubGlobal('location', { hostname: 'puzzle.get2.one' });
    const { initAnalytics, track } = await import('./analytics');
    initAnalytics();
    vi.unstubAllGlobals();
    await vi.waitFor(() => expect(init).toHaveBeenCalled());
    const { before_send } = init.mock.calls[0][1];
    const event = { event: '$pageview', properties: {} } as CaptureResult;
    expect(before_send(event).properties.app).toBe('get2-jigsaw');
    track('picker_opened', { from: 'puzzle_tile' });
    await vi.waitFor(() =>
      expect(capture).toHaveBeenCalledWith('picker_opened', { from: 'puzzle_tile' }),
    );
  });
});
