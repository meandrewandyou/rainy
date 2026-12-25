/** Names a build tool or framework made up won't be the same on the next visit. */
const looksGenerated = (name: string) => /\d{3,}|[a-f0-9]{6,}|^(?:css|sc|jsx|svelte|r)-|^:|__[A-Za-z0-9_-]{5,}$|^[a-z]{1,2}\d/i.test(name);

const isOnlyMatch = (selector: string, element: Element) => {
  const found = element.ownerDocument.querySelectorAll(selector);
  return found.length === 1 && found[0] === element;
};

/** A selector that finds this element, and only it, and has a fair chance of doing so next time. */
export function selectorFor(element: Element): string {
  if (element.id && !looksGenerated(element.id)) {
    const byId = `#${CSS.escape(element.id)}`;
    if (isOnlyMatch(byId, element)) return byId;
  }
  const tag = element.localName;
  const classes = [...element.classList].filter((name) => !looksGenerated(name)).map((name) => `.${CSS.escape(name)}`);
  for (const name of classes) if (isOnlyMatch(tag + name, element)) return tag + name;
  if (classes.length > 1 && isOnlyMatch(tag + classes.join(''), element)) return tag + classes.join('');
  if (tag.includes('-') && isOnlyMatch(tag, element)) return tag;

  const parent = element.parentElement;
  if (!parent) return tag;
  const position = [...parent.children].filter((sibling) => sibling.localName === tag).indexOf(element) + 1;
  return `${parent === element.ownerDocument.body ? 'body' : selectorFor(parent)} > ${tag}:nth-of-type(${position})`;
}
