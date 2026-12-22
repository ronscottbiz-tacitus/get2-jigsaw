/**
 * Product analytics (PostHog). All Get2 apps report to one PostHog project, so
 * every event carries an `app` label saying which one it came from.
 *
 * Event names are snake_case, object then past-tense verb, matching Get2Share.
 * Nothing is sent without a token (dev, tests) or from a local or Vercel
 * preview address, so only the live site shows up in the numbers.
 */
import type { PostHog } from 'posthog-js';
import { imageBySrc, videoBySrc } from './content/library';
import type { ContentType, Difficulty } from './game/types';

const APP = 'get2-jigsaw';

let client: Promise<PostHog> | undefined;

export function isLiveHost(hostname: string): boolean {
  return !/^(localhost|127\.0\.0\.1|\[::1\])$|\.(local|vercel\.app)$/.test(hostname);
}

/** Loads PostHog in its own chunk, so the page doesn't wait for it. */
export function initAnalytics(): void {
  const token = import.meta.env.VITE_POSTHOG_PROJECT_TOKEN;
  if (client || !token || !isLiveHost(window.location.hostname)) return;
  client = import('posthog-js').then(({ default: posthog }) => {
    posthog.init(token, {
      api_host: import.meta.env.VITE_POSTHOG_HOST,
      defaults: '2026-08-30',
      // Playing is hundreds of clicks and drags on pieces. Captured clicks would
      // bury the events below, and quick rotating would read as rage clicks.
      autocapture: false,
      rageclick: false,
      // Stamped here, not registered, so the first pageview has it too.
      before_send: (event) => {
        if (event) event.properties.app = APP;
        return event;
      },
    });
    return posthog;
  });
  // Blocked or offline: the game plays on without analytics.
  client.catch(() => {});
}

interface PuzzleProps {
  puzzle: string;
  mode: 'classic' | 'live';
  difficulty: Difficulty;
  piece_count: number;
}

interface EventProps {
  /** Went from the overview to the picker. */
  picker_opened: { from: 'start_button' | 'puzzle_tile' };
  /** Broke a puzzle apart: the clock is running. Includes restarts. */
  puzzle_started: PuzzleProps & { wager: boolean };
  /** Continued a saved puzzle. */
  puzzle_resumed: PuzzleProps;
  /** Placed the last piece. Once per round. */
  puzzle_solved: PuzzleProps & { duration_sec: number; wager: boolean };
  hint_used: PuzzleProps;
}

export function track<E extends keyof EventProps>(event: E, props: EventProps[E]): void {
  client?.then((posthog) => posthog.capture(event, props)).catch(() => {});
}

/** The properties every puzzle event shares, from a game's state or save. */
export function puzzleProps(s: {
  contentType: ContentType;
  imageSrc: string;
  videoSrc: string;
  difficulty: Difficulty;
  rows: number;
  cols: number;
}): PuzzleProps {
  const live = s.contentType === 'video';
  return {
    puzzle: (live ? videoBySrc(s.videoSrc) : imageBySrc(s.imageSrc))?.key ?? 'unknown',
    mode: live ? 'live' : 'classic',
    difficulty: s.difficulty,
    piece_count: s.rows * s.cols,
  };
}
