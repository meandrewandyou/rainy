import { describe, expect, it } from 'vitest';
import { classifyButton, isConsentText, isPlainAccept, judge } from '../../src/lib/text';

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

describe('judge', () => {
  it('needs an accept, a price and no free way out', () => {
    expect(judge('Accept cookies or subscribe', ['accept', 'pay'])).toBe('paywall');
    expect(judge('Accept cookies or subscribe', ['accept', 'pay', 'reject'])).toBe('banner');
    expect(judge('Accept cookies', ['accept'])).toBe('banner');
  });
  it('checks the settings screen before making up its mind', () => {
    expect(judge('Accept cookies or subscribe', ['accept', 'pay', 'settings'])).toBe('maybe-paywall');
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
