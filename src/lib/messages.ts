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

/** To the background. */
export type RainyRequest =
  | { type: 'rainy:start' }
  | { type: 'rainy:status'; status: PageStatus }
  | { type: 'rainy:finding'; finding: FrameFinding }
  | { type: 'rainy:engine'; state: EngineState }
  | { type: 'rainy:close-tab' };

/** To the page's top frame. */
export type RainyOrder =
  | { type: 'rainy:finding'; finding: FrameFinding }
  | { type: 'rainy:engine'; state: EngineState }
  | { type: 'rainy:pick' }
  | { type: 'rainy:undo' };
