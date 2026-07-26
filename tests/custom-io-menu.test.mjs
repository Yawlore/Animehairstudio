import assert from "node:assert/strict";
import test from "node:test";

import { createCustomIoRegistry } from "../modules/custom-io/registry.js";
import { mountCustomIoMenu } from "../modules/custom-io/menu.js";
import { VROID_CUSTOM_IO_PROVIDER } from "../modules/vroid/custom-io-provider.js";
import {
  createFakeMenuDom,
  findMenuNode
} from "./helpers/fake-menu-dom.mjs";

function setup(providers = [VROID_CUSTOM_IO_PROVIDER]) {
  const { documentRef, host } = createFakeMenuDom();
  const registry = createCustomIoRegistry(providers);
  const controller = mountCustomIoMenu({ host, registry, documentRef });
  const rootToggle = findMenuNode(
    host,
    (node) => node.dataset.customIoToggle === "root"
  );
  const providerToggle = findMenuNode(
    host,
    (node) => node.dataset.customIoProvider === "vroid"
  );
  const importControl = controller.getOperationControl("vroid", "import");
  const exportControl = controller.getOperationControl("vroid", "export");
  return {
    controller,
    documentRef,
    host,
    rootToggle,
    providerToggle,
    importControl,
    exportControl
  };
}

test("parent controls open nested menus only when clicked", () => {
  const { rootToggle, providerToggle } = setup();
  const customMenu = rootToggle.parentElement.children[1];
  const providerMenu = providerToggle.parentElement.children[1];
  assert.equal(customMenu.classList.contains("hidden"), true);
  assert.equal(providerMenu.classList.contains("hidden"), true);

  rootToggle.dispatchEvent(new Event("pointerenter"));
  assert.equal(customMenu.classList.contains("hidden"), true);
  rootToggle.click();
  assert.equal(rootToggle.getAttribute("aria-expanded"), "true");
  assert.equal(customMenu.classList.contains("hidden"), false);

  providerToggle.dispatchEvent(new Event("pointerenter"));
  assert.equal(providerMenu.classList.contains("hidden"), true);
  providerToggle.click();
  assert.equal(providerToggle.getAttribute("aria-expanded"), "true");
  assert.equal(providerMenu.classList.contains("hidden"), false);
});

test("leaf click closes the complete menu chain", () => {
  const { rootToggle, providerToggle, importControl } = setup();
  rootToggle.click();
  providerToggle.click();
  importControl.click();
  assert.equal(rootToggle.getAttribute("aria-expanded"), "false");
  assert.equal(providerToggle.getAttribute("aria-expanded"), "false");
  assert.equal(
    rootToggle.parentElement.children[1].classList.contains("hidden"),
    true
  );
  assert.equal(
    providerToggle.parentElement.children[1].classList.contains("hidden"),
    true
  );
});

test("opening a provider closes its open sibling branch", () => {
  const otherProvider = {
    id: "other",
    label: "Other",
    operations: [{
      id: "import",
      label: "Import (*.other)",
      extensions: [".other"],
      enabled: true
    }]
  };
  const { host, rootToggle, providerToggle } = setup([
    VROID_CUSTOM_IO_PROVIDER,
    otherProvider
  ]);
  const otherToggle = findMenuNode(
    host,
    (node) => node.dataset.customIoProvider === "other"
  );
  rootToggle.click();
  providerToggle.click();
  assert.equal(providerToggle.getAttribute("aria-expanded"), "true");
  otherToggle.click();
  assert.equal(providerToggle.getAttribute("aria-expanded"), "false");
  assert.equal(otherToggle.getAttribute("aria-expanded"), "true");
});

test("disabled export is visible, explained, and cannot emit click", () => {
  const { exportControl } = setup();
  let clicks = 0;
  exportControl.addEventListener("click", () => {
    clicks += 1;
  });
  assert.equal(exportControl.disabled, true);
  assert.equal(exportControl.title, "Not implemented yet");
  exportControl.click();
  assert.equal(clicks, 0);
});

test("outside click and Escape close every nested level", () => {
  const { documentRef, rootToggle, providerToggle } = setup();
  rootToggle.click();
  providerToggle.click();
  documentRef.dispatchEvent(new Event("click"));
  assert.equal(rootToggle.getAttribute("aria-expanded"), "false");

  rootToggle.click();
  providerToggle.click();
  const escapeEvent = new Event("keydown");
  Object.defineProperty(escapeEvent, "key", { value: "Escape" });
  documentRef.dispatchEvent(escapeEvent);
  assert.equal(rootToggle.getAttribute("aria-expanded"), "false");
  assert.equal(providerToggle.getAttribute("aria-expanded"), "false");
});

test("unknown controls fail and dispose removes listeners and rendered nodes", () => {
  const { controller, documentRef, host, rootToggle } = setup();
  assert.throws(
    () => controller.getOperationControl("vroid", "missing"),
    /Unknown Custom I\/O operation control: vroid\/missing/
  );
  controller.dispose();
  assert.equal(host.children.length, 0);
  documentRef.dispatchEvent(new Event("click"));
  rootToggle.click();
  assert.equal(rootToggle.getAttribute("aria-expanded"), "false");
  controller.dispose();
});
