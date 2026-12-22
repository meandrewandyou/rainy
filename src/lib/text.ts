import { classifyButtonTextRegex, cleanButtonText, hasHeuristicPatterns } from '@duckduckgo/autoconsent/heuristics';

export type ButtonKind = 'pay' | 'reject' | 'settings' | 'accept' | 'acknowledge' | 'other';

/** Paying to get out of tracking, in English, German, French, Italian and Spanish. */
const PAY = [
  /\b(?:pay|paying|subscribe|subscription|purchase)\b/,
  /\bbuy (?:a |an |the )?(?:pass|subscription|access)\b/,
  /\bad[- ]?free\b|\bwithout (?:ads|advertising|adverts)\b/,
  /\babo\b|\w+-abo\b|\babonnement\b|\babonnieren\b|\bkostenpflichtig\b|\bbezahlen\b/,
  /\bwerbefrei\w*|\bohne werbung\b/,
  /\bs['’]?abonner\b|\babonner\b|\babonnez\b|\bje m['’]?abonne\b|\bpayer\b|\bsans publicités?\b/,
  /\babbona(?:ti|rsi|mento)\b|\bpaga(?:re)?\b|\bsenza pubblicità/,
  /\bsuscr[ií]b\w*|\bsuscripci[oó]n\b|\bpagar\b|\bsin publicidad/,
  // on a consent wall, a trial is always the start of a subscription
  /\b(?:jetzt|kostenlos|kostenfrei|gratis)\b.*\btesten\b|\bfree trial\b|\bstart (?:your |my )?trial\b|\bessai gratuit\b|\bprova gratuita\b|\bprueba grat/,
  /(?:[€$£]|\b(?:eur|euros?|usd|gbp|chf)\b)\s?\d|\d\s?(?:[€$£]|(?:eur|euros?|usd|gbp|chf)\b)/,
];

/** "Already a subscriber? Log in" and newsletter sign-ups mention subscribing without selling a way out. */
const NOT_PAY =
  /\b(?:log ?in|sign ?in|already|newsletter|anmelden|einloggen|bereits|connecter|connexion|d[eé]j[aà]|accedi|gi[aà] abbonat|iniciar sesi[oó]n|ya (?:soy|eres))\b/;

const SIGN_IN =
  /\b(?:log ?in|sign ?in|sign ?up|register|anmelden|einloggen|registrieren|se connecter|connexion|s'inscrire|accedi|registrati|iniciar sesi[oó]n|reg[ií]strate)\b/;

/** Selling something in the small print, even when no button says so. */
const MENTIONS_SALE = /\bsubscri(?:be|ption)\b|\babos?\b|\babonne(?:ment|nt|r)\w*|\babbona\w+|\bsuscri\w+/i;

const ACCEPT =
  /\b(?:accept|agree|allow all|consent|akzeptier\w*|zustimm\w*|einwillig\w*|einverstanden|accepter|j['’]?accepte|accett\w*|acconsent\w*|acept\w*|consentir)\b|\bmit werbung\b|\bwith (?:ads|advertising)\b|\bavec publicit/;

const REFUSAL =
  /\b(?:not|don['’]?t|without|only|reject|decline|nicht|ohne|nur|ablehn\w*|sans|pas|refus\w*|senza|non|rifiut\w*|sin|no|solo|rechaz\w*|required|necessary|essential|selected|selection|notwendig\w*|erforderlich\w*|auswahl)\b/;

/** Ways out that are often plain links in the banner's own sentence rather than buttons. */
const FREE_WAY_OUT =
  /without accepting|without consent|reject all|decline all|(?:only|just) (?:the )?(?:necessary|essential|required)|(?:necessary|essential|required)(?: cookies)? only|alle ablehnen|ohne (?:einwilligung|zustimmung|zu akzeptieren)|nur (?:notwendige|erforderliche|essenzielle)|sans accepter|tout refuser|senza accettare|rifiuta tutt|solo (?:i )?(?:necessari|cookie tecnici)|sin aceptar|rechazar tod|solo (?:las )?necesarias/i;

/** The wall's own words for "going without tracking costs money". */
const STATED_PRICE =
  /(?:\bfee\b|\bpaid\b|\bpay\b|subscri\w+|\babo\w*|kostenpflichtig\w*|entgelt\w*|bezahl\w*|payant\w*|abonn\w+|abbon\w+|suscri\w+|[€$£]).{0,90}\b(?:without|free of|no|ohne|sans|senza|sin)\b.{0,40}(?:track|traceur|tracciament|rastreo|profil)/is;

export const statesPrice = (text: string) => STATED_PRICE.test(text);

const normalise = (text: string) => text.toLowerCase().replace(/’/g, "'").replace(/\s+/g, ' ').trim();

export function isPay(text: string): boolean {
  const clean = normalise(text);
  return clean.length > 0 && clean.length < 140 && !NOT_PAY.test(clean) && PAY.some((pattern) => pattern.test(clean));
}

export function classifyButton(text: string): ButtonKind {
  // checked first: "Reject and pay" would otherwise look like a free way out
  if (isPay(text)) return 'pay';
  const kind = classifyButtonTextRegex(text);
  if (kind !== 'other') return kind;
  const clean = normalise(text);
  return clean.length < 80 && ACCEPT.test(clean) && !REFUSAL.test(clean) ? 'accept' : 'other';
}

/** True for a button that plainly agrees to tracking. "Accept selected" and "Save choices" don't count. */
export function isPlainAccept(text: string): boolean {
  const clean = normalise(cleanButtonText(text));
  return clean.length > 0 && clean.length < 80 && ACCEPT.test(clean) && !REFUSAL.test(clean);
}

/** Buttons nothing automated has any business pressing: agreeing, paying or signing in. */
export const isOffLimits = (text: string) => isPlainAccept(text) || isPay(text) || SIGN_IN.test(normalise(text));

export const isConsentText = (text: string) => hasHeuristicPatterns(text, 'popup');

export type Verdict =
  /** Accept or pay, and nothing else. */
  | 'paywall'
  /** Accept or pay, plus a settings screen that might hold a free way out. */
  | 'maybe-paywall'
  /** Selling something, but not certain enough to call out. */
  | 'unsure'
  | 'banner';

export function judge(text: string, buttons: ButtonKind[]): Verdict {
  if (buttons.includes('reject')) return 'banner';
  if (!buttons.includes('pay')) return MENTIONS_SALE.test(text) ? 'unsure' : 'banner';
  if (FREE_WAY_OUT.test(text) || !buttons.includes('accept')) return 'unsure';
  return buttons.includes('settings') ? 'maybe-paywall' : 'paywall';
}
