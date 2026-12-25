/** A raindrop on the glass. Position in % of the window, size in px, and how far from round it is. */
export interface Drop {
  id: number;
  left: number;
  top: number;
  size: number;
  stretch: number;
  /** Formed after the page opened, so it fades in. */
  fresh: boolean;
}

const START: [left: number, top: number, size: number, stretch: number][] = [
  [6, 9, 15, 1.12], [13, 19, 7, 1], [27, 6, 9, 1.05], [41, 17, 5, 1], [52, 8, 12, 1.15], [91, 25, 17, 1.2],
  [79, 47, 6, 1], [94, 58, 8, 1.1], [4, 55, 10, 1.1], [70, 5, 6, 1], [80, 18, 5, 1], [66, 45, 6, 1.05],
  [97, 9, 9, 1.1], [3, 80, 6, 1], [96, 86, 11, 1.12], [46, 95, 7, 1], [18, 96, 9, 1.1],
];
const MOST_RUNNING = 4;

const between = (low: number, high: number) => low + Math.random() * (high - low);

/** Drops that rest on the glass until, now and then, one runs down it, shrinks away, and another forms elsewhere. */
export function rainOnGlass() {
  let nextId = 0;
  let drops = $state<Drop[]>(START.map(([left, top, size, stretch]) => ({ id: nextId++, left, top, size, stretch, fresh: false })));
  const running = new Set<number>();

  /** Mostly up high, where there's room left to run. */
  const formDrop = (): Drop => ({
    id: nextId++, left: between(2, 97), top: between(2, 60), size: between(5, 15), stretch: between(1, 1.18), fresh: true,
  });

  async function run(drop: Drop, element: HTMLElement) {
    running.add(drop.id);
    const distance = between(0.25, 0.95) * innerHeight;
    // it hesitates twice on the way, leaves water behind as it goes, and is gone by the end
    const [first, second] = [between(0.12, 0.35), between(0.5, 0.8)];
    const at = (part: number, scale: string, offset: number, opacity = 1): Keyframe => ({
      transform: `translateY(${part * distance}px) scale(${scale})`, offset, opacity, easing: 'cubic-bezier(0.6, 0, 0.5, 1)',
    });
    const animation = element.animate(
      [
        at(0, '1', 0),
        at(first, '0.94, 1.1', 0.28),
        at(first + 0.01, '0.94, 1', 0.4),
        at(second, '0.8, 1', 0.68),
        at(second + 0.01, '0.78, 0.86', 0.76),
        at(1, '0.3', 1, 0),
      ],
      // small drops cling to the glass more
      { id: 'run', duration: (distance / between(45, 90)) * (drop.size < 8 ? 1300 : 1000) + 900, fill: 'forwards' },
    );
    await animation.finished.catch(() => {});
    running.delete(drop.id);
    drops = [...drops.filter(({ id }) => id !== drop.id), formDrop()];
  }

  /** Keeps setting drops off until the returned function is called. `find` gives a drop's element. */
  function start(find: (id: number) => HTMLElement | undefined) {
    const calm = matchMedia('(prefers-reduced-motion: reduce)');
    let timer: ReturnType<typeof setTimeout>;
    const next = () => {
      const resting = drops.filter(({ id, top }) => top < 75 && !running.has(id));
      const drop = resting[Math.floor(Math.random() * resting.length)];
      const element = drop && find(drop.id);
      if (element && running.size < MOST_RUNNING && !calm.matches && !document.hidden) void run(drop, element);
      timer = setTimeout(next, between(500, 2200));
    };
    timer = setTimeout(next, 600);
    return () => clearTimeout(timer);
  }

  return {
    get all() {
      return drops;
    },
    start,
  };
}
