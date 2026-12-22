import { PAY_WALL } from '@/lib/copy';
import { make, showOverlay } from './overlay';

const CSS = `
/* top right, next to the browser's extension buttons, and dropping in from there */
.card { --from: -14px; inset: 20px 20px auto auto; width: min(360px, calc(100vw - 40px)); padding: 20px; border-radius: 26px; }
.card p { margin: 0 0 16px; text-wrap: pretty; }
.actions { display: flex; flex-wrap: wrap; gap: 8px; }`;

/** Tells the user they've hit a pay wall. Resolves with what they chose to do about it. */
export function showPayWallCard(): Promise<'leave' | 'stay'> {
  return new Promise((resolve) => {
    const answer = (choice: 'leave' | 'stay') => () => {
      close();
      resolve(choice);
    };
    const card = make(
      'section',
      { className: 'glass card', role: 'alertdialog', ariaLabel: 'Rainy' },
      make('p', {}, PAY_WALL.message),
      make(
        'div',
        { className: 'actions' },
        make('button', { className: 'main', onclick: answer('leave') }, PAY_WALL.leave),
        make('button', { onclick: answer('stay') }, PAY_WALL.stay),
      ),
    );
    const close = showOverlay(CSS, card);
  });
}
