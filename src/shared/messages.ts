import type { Settings } from './settings';

export type Weather =
  /** Nothing to clear on this page. */
  | 'clear'
  | 'working'
  | 'rejected'
  | 'hidden'
  | 'paywall'
  /** There's a banner, but it's too unusual to touch. */
  | 'unsure';

export interface PageStatus {
  weather: Weather;
  /** False once the user has asked to see what was hidden. */
  canUndo?: boolean;
}

/** What a frame found inside itself. Consent tools often draw their banner in a frame of their own. */
export interface FrameFinding {
  verdict: 'paywall' | 'unsure' | 'banner';
  url: string;
}

export type EngineState = 'busy' | 'rejected' | 'hidden' | 'failed';

export interface StartReply {
  /** Refusing cookies here is known to lead to a payment page. */
  tolled: boolean;
  /** Set when this page is that payment page: where the tab was before. */
  turnBackTo?: string;
}

/** To the background. */
export type RainyRequest =
  /** Answered with a StartReply. */
  | { type: 'rainy:start' }
  /** From pages in private windows. Answered with their Settings. */
  | { type: 'rainy:settings' }
  /** From pages in private windows. Answered once saved. */
  | { type: 'rainy:save'; change: Partial<Settings> }
  /** The user has started using the page after a rejection. */
  | { type: 'rainy:hands-on' }
  | { type: 'rainy:status'; status: PageStatus }
  | { type: 'rainy:finding'; finding: FrameFinding }
  | { type: 'rainy:engine'; state: EngineState }
  | { type: 'rainy:go-back' }
  | { type: 'rainy:close-tab' };

/** To the page's top frame. */
export type RainyOrder =
  | { type: 'rainy:finding'; finding: FrameFinding }
  | { type: 'rainy:engine'; state: EngineState }
  | { type: 'rainy:pick' }
  | { type: 'rainy:undo' };
