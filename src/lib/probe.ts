import { queryDeep, isVisible, type Banner } from './banner';

const SCREEN_CHANGE = 1500;
const SWITCHES = 'input[type="checkbox"], [role="switch"], [role="checkbox"]';
const BACK = /^(?:back|go back|close|cancel|zurück|schließen|retour|fermer|indietro|chiudi|volver|atrás|cerrar)$/i;

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Looks for a free "reject" behind a pay wall's settings button, and uses it if it's there.
 * Only a wall whose settings hold no way out gets called a pay wall.
 */
export async function probeSettings(banner: Banner, reread: () => Banner | null): Promise<'rejected' | 'paywall' | 'unsure'> {
  const opener = banner.buttons.find(({ kind }) => kind === 'settings')?.element;
  // a link to another page can't be followed without leaving this one
  if (!opener || leadsAway(opener)) return 'unsure';

  opener.click();
  await wait(SCREEN_CHANGE);

  const screen = reread();
  if (!screen) return 'unsure';
  const reject = screen.buttons.find(({ kind }) => kind === 'reject')?.element;
  if (reject) {
    reject.click();
    return 'rejected';
  }
  // switches may well be a free way out, just not one we can use with confidence
  const hasSwitches = queryDeep(screen.element, SWITCHES).some(isVisible);
  screen.buttons.find(({ element }) => BACK.test(element.innerText.trim()))?.element.click();
  return hasSwitches ? 'unsure' : 'paywall';
}

function leadsAway(element: HTMLElement): boolean {
  if (!(element instanceof HTMLAnchorElement)) return false;
  const href = element.getAttribute('href') ?? '';
  return href !== '' && !href.startsWith('#') && !href.startsWith('javascript:');
}
