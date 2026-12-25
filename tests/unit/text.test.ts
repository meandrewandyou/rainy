import { describe, expect, it } from 'vitest';
import { classifyButton, isOffLimits, isConsentText, isPlainAccept, judge, statesPrice } from '../../src/page/text';

describe('classifyButton', () => {
  it.each([
    ['Reject and pay', 'pay'],
    ['Reject and subscribe for €2.99', 'pay'],
    ['Ablehnen und Abo abschließen', 'pay'],
    ['Zum Pur-Abo', 'pay'],
    ['Refuser et s’abonner', 'pay'],
    ['Rifiuta e paga', 'pay'],
    ['Rifiuta e abbonati', 'pay'],
    ['Rechazar y suscribirse', 'pay'],
    ['Jetzt kostenlos testen', 'pay'],
    ['Kostenfrei testen', 'pay'],
    ['Reject all', 'reject'],
    ['Nur notwendige Cookies', 'reject'],
    ['Continuer sans accepter', 'reject'],
    ['Accept all', 'accept'],
    ['Accept and continue for free', 'accept'],
    ['Mit Werbung weiterlesen', 'accept'],
    ['Accetta e continua', 'accept'],
    ['Einstellungen', 'settings'],
    ['Already a subscriber? Log in', 'other'],
    ['Subscribe to our newsletter', 'other'],
  ])('reads "%s" as %s', (text, kind) => expect(classifyButton(text)).toBe(kind));
});

describe('isPlainAccept', () => {
  it.each(['Accept', 'Accept all', 'I agree', 'Alle akzeptieren', 'Tout accepter', 'Accetta tutti', 'Aceptar todo'])(
    'stops "%s"',
    (text) => expect(isPlainAccept(text)).toBe(true),
  );
  it.each(['Reject all', 'Accept only necessary', 'Accept selected', 'Continue without accepting', 'Save choices', 'Do not accept', 'Alle ablehnen'])(
    'lets "%s" through',
    (text) => expect(isPlainAccept(text)).toBe(false),
  );
});

describe('isOffLimits', () => {
  it.each(['Already subscribed? Sign in', 'Accept all', 'Reject and pay', 'Anmelden'])('covers "%s"', (text) =>
    expect(isOffLimits(text)).toBe(true),
  );
  it('leaves refusals alone', () => expect(isOffLimits('Continue without accepting')).toBe(false));
});

describe('judge', () => {
  it('needs an accept, a price and no free way out', () => {
    expect(judge('Accept cookies or subscribe', ['accept', 'pay'])).toBe('paywall');
    expect(judge('Accept cookies or subscribe', ['accept', 'pay', 'reject'])).toBe('banner');
    expect(judge('Accept cookies', ['accept'])).toBe('banner');
  });
  it('checks the settings screen before making up its mind', () => {
    expect(judge('Accept cookies or subscribe', ['accept', 'pay', 'settings'])).toBe('maybe-paywall');
  });
  it('does not hide a sale it only finds in the text', () => {
    expect(judge('Cookies akzeptieren oder Abo wählen', ['accept'])).toBe('unsure');
  });
  it('stays quiet when the text mentions a free way out', () => {
    expect(judge('Subscribe, accept, or continue without accepting', ['accept', 'pay'])).toBe('unsure');
  });
});

describe('isConsentText', () => {
  it('knows consent from other pop-ups', () => {
    expect(isConsentText('Wir verwenden Cookies. Mit Werbung weiterlesen oder Pur-Abo für 4,99 €')).toBe(true);
    expect(isConsentText('Subscribe to our newsletter and get 10% off')).toBe(false);
    expect(isConsentText('Log in to your account. We never share your email.')).toBe(false);
  });
});

describe('statesPrice', () => {
  it('takes the wall at its word', () => {
    expect(statesPrice('Use us for a fee without any ad tracking and practically free of advertising.')).toBe(true);
    expect(statesPrice('Pur-Abo für 4,99 € im Monat: ohne Tracking lesen')).toBe(true);
    expect(statesPrice('We use cookies for tracking. Subscribe to support us.')).toBe(false);
  });
});
