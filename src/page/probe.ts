import { holdEngine, press } from './guard';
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

  // the engine would take the screen we're about to open for a banner of its own
  holdEngine();
  press(opener);
  await wait(SCREEN_CHANGE);

  const screen = reread();
  if (!screen) return 'unsure';
  const rejects = screen.buttons.filter(({ kind }) => kind === 'reject');
  // several of them means one per purpose, and some purposes may not have one
  if (rejects.length > 1) return 'unsure';
  if (rejects[0]) {
    press(rejects[0].element);
    return 'rejected';
  }
  // switches may well be a free way out, just not one we can use with confidence
  const hasSwitches = queryDeep(screen.element, SWITCHES).some(isVisible);
  const back = screen.buttons.find(({ element }) => BACK.test(element.innerText.trim()))?.element;
  if (back) press(back);
  return hasSwitches ? 'unsure' : 'paywall';
}

function leadsAway(element: HTMLElement): boolean {
  if (!(element instanceof HTMLAnchorElement)) return false;
  const href = element.getAttribute('href') ?? '';
  return href !== '' && !href.startsWith('#') && !href.startsWith('javascript:');
}
