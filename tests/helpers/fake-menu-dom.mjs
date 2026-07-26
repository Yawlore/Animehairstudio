class FakeClassList {
  #values = new Set();

  add(...names) {
    names.forEach((name) => this.#values.add(name));
  }

  remove(...names) {
    names.forEach((name) => this.#values.delete(name));
  }

  contains(name) {
    return this.#values.has(name);
  }

  toggle(name, force) {
    const enabled = force === undefined ? !this.contains(name) : Boolean(force);
    if (enabled) this.add(name);
    else this.remove(name);
    return enabled;
  }

  toString() {
    return [...this.#values].join(" ");
  }
}

export class FakeMenuElement extends EventTarget {
  constructor(tagName) {
    super();
    this.tagName = tagName.toUpperCase();
    this.children = [];
    this.parentElement = null;
    this.classList = new FakeClassList();
    this.dataset = {};
    this.style = {};
    this.attributes = new Map();
    this.disabled = false;
    this.textContent = "";
    this.type = "";
    this.title = "";
  }

  append(...children) {
    children.forEach((child) => {
      child.parentElement = this;
      this.children.push(child);
    });
  }

  replaceChildren(...children) {
    this.children.forEach((child) => {
      child.parentElement = null;
    });
    this.children = [];
    this.append(...children);
  }

  setAttribute(name, value) {
    this.attributes.set(name, String(value));
  }

  getAttribute(name) {
    return this.attributes.get(name) ?? null;
  }

  contains(target) {
    return target === this
      || this.children.some((child) => child.contains(target));
  }

  getBoundingClientRect() {
    return {
      left: 0,
      right: 200,
      top: 0,
      bottom: 200,
      width: 200,
      height: 200
    };
  }

  click() {
    if (!this.disabled) this.dispatchEvent(new Event("click"));
  }
}

export function findMenuNode(root, predicate) {
  if (predicate(root)) return root;
  for (const child of root.children) {
    const match = findMenuNode(child, predicate);
    if (match) return match;
  }
  return null;
}

export function createFakeMenuDom() {
  const documentRef = new EventTarget();
  documentRef.documentElement = { clientWidth: 1280 };
  documentRef.createElement = (tagName) => new FakeMenuElement(tagName);
  const host = documentRef.createElement("div");
  return { documentRef, host };
}
