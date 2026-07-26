function requireControl(value, name) {
  if (
    !value
    || typeof value.append !== "function"
    || typeof value.replaceChildren !== "function"
  ) {
    throw new TypeError(`Custom I/O menu requires a ${name}`);
  }
}

function createMenu(documentRef, label) {
  const menu = documentRef.createElement("div");
  menu.classList.add("app-menu-dropdown", "app-menu-submenu", "hidden");
  menu.setAttribute("role", "menu");
  menu.setAttribute("aria-label", label);
  return menu;
}

function createToggle(documentRef, label) {
  const button = documentRef.createElement("button");
  button.type = "button";
  button.setAttribute("role", "menuitem");
  button.setAttribute("aria-haspopup", "menu");
  button.setAttribute("aria-expanded", "false");
  const text = documentRef.createElement("span");
  text.textContent = label;
  const arrow = documentRef.createElement("span");
  arrow.classList.add("app-menu-submenu-arrow");
  arrow.setAttribute("aria-hidden", "true");
  arrow.textContent = "›";
  button.append(text, arrow);
  return button;
}

function createShell(documentRef) {
  const shell = documentRef.createElement("div");
  shell.classList.add("app-menu-submenu-shell");
  return shell;
}

export function mountCustomIoMenu({
  host,
  registry,
  documentRef = document
}) {
  requireControl(host, "host");
  if (
    !registry
    || !Array.isArray(registry.providers)
    || typeof registry.getOperation !== "function"
  ) {
    throw new TypeError("Custom I/O menu requires a registry");
  }
  if (
    !documentRef
    || typeof documentRef.createElement !== "function"
    || typeof documentRef.addEventListener !== "function"
  ) {
    throw new TypeError("Custom I/O menu requires a document");
  }

  const cleanups = [];
  const operationControls = new Map();
  const providerBranches = [];
  let disposed = false;

  const listen = (target, type, handler) => {
    target.addEventListener(type, handler);
    cleanups.push(() => target.removeEventListener(type, handler));
  };
  const setOpen = (toggle, menu, open) => {
    menu.classList.toggle("hidden", !open);
    toggle.setAttribute("aria-expanded", String(open));
    if (open) {
      menu.classList.remove("open-left");
      if (
        menu.getBoundingClientRect().right
        > documentRef.documentElement.clientWidth
      ) {
        menu.classList.add("open-left");
      }
    }
  };
  const closeProviders = (exceptToggle = null) => {
    providerBranches.forEach(({ toggle, menu }) => {
      if (toggle !== exceptToggle) setOpen(toggle, menu, false);
    });
  };
  function close() {
    closeProviders();
    setOpen(rootToggle, rootMenu, false);
  }

  const rootShell = createShell(documentRef);
  const rootToggle = createToggle(documentRef, "Custom I/O");
  rootToggle.dataset.customIoToggle = "root";
  const rootMenu = createMenu(documentRef, "Custom I/O");
  rootShell.append(rootToggle, rootMenu);

  for (const provider of registry.providers) {
    const providerShell = createShell(documentRef);
    const providerToggle = createToggle(documentRef, provider.label);
    providerToggle.dataset.customIoProvider = provider.id;
    const providerMenu = createMenu(
      documentRef,
      `${provider.label} Custom I/O`
    );
    providerBranches.push({
      toggle: providerToggle,
      menu: providerMenu
    });

    for (const operation of provider.operations) {
      const control = documentRef.createElement("button");
      control.type = "button";
      control.setAttribute("role", "menuitem");
      control.dataset.customIoOperation = `${provider.id}/${operation.id}`;
      control.textContent = operation.label;
      control.disabled = !operation.enabled;
      if (operation.disabledReason) {
        control.title = operation.disabledReason;
      }
      operationControls.set(
        `${provider.id}/${operation.id}`,
        control
      );
      listen(control, "click", () => {
        if (operation.enabled) close();
      });
      providerMenu.append(control);
    }

    listen(providerToggle, "click", () => {
      const open = providerMenu.classList.contains("hidden");
      closeProviders(open ? providerToggle : null);
      setOpen(providerToggle, providerMenu, open);
    });
    providerShell.append(providerToggle, providerMenu);
    rootMenu.append(providerShell);
  }

  listen(rootToggle, "click", () => {
    const open = rootMenu.classList.contains("hidden");
    closeProviders();
    setOpen(rootToggle, rootMenu, open);
  });
  listen(documentRef, "click", (event) => {
    if (!host.contains(event.target)) close();
  });
  listen(documentRef, "keydown", (event) => {
    if (event.key === "Escape") close();
  });

  host.replaceChildren(rootShell);
  return Object.freeze({
    getOperationControl(providerId, operationId) {
      const key = `${providerId}/${operationId}`;
      const control = operationControls.get(key);
      if (!control) {
        throw new RangeError(`Unknown Custom I/O operation control: ${key}`);
      }
      return control;
    },
    close,
    dispose() {
      if (disposed) return;
      disposed = true;
      cleanups.splice(0).reverse().forEach((cleanup) => cleanup());
      close();
      host.replaceChildren();
    }
  });
}
