type Child = Node | string | undefined;

/** Builds one element. Texts are always texts: nothing from a data file is ever read as HTML. */
export function element<Tag extends keyof HTMLElementTagNameMap>(tag: Tag, className = "", ...children: Child[]): HTMLElementTagNameMap[Tag] {
  const created = document.createElement(tag);
  if (className) created.className = className;
  created.append(...children.filter((child) => child !== undefined));
  return created;
}

export function find<Found extends HTMLElement>(selector: string): Found {
  const found = document.querySelector<Found>(selector);
  if (!found) throw new Error(`${selector} is not in the page.`);
  return found;
}
