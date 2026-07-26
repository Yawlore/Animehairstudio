import assert from "node:assert/strict";
import test from "node:test";

import { createCustomIoRegistry } from "../modules/custom-io/registry.js";
import { VROID_CUSTOM_IO_PROVIDER } from "../modules/vroid/custom-io-provider.js";

function validProvider(overrides = {}) {
  return {
    id: "sample",
    label: "Sample",
    operations: [
      {
        id: "import",
        label: "Import (*.sample)",
        extensions: [".sample"],
        enabled: true
      }
    ],
    ...overrides
  };
}

test("registry freezes provider metadata and resolves operations by stable IDs", () => {
  const registry = createCustomIoRegistry([validProvider()]);
  assert.equal(registry.getProvider("sample").label, "Sample");
  assert.equal(
    registry.getOperation("sample", "import").extensions[0],
    ".sample"
  );
  assert.equal(Object.isFrozen(registry.providers), true);
  assert.equal(Object.isFrozen(registry.getProvider("sample")), true);
  assert.equal(Object.isFrozen(registry.getOperation("sample", "import")), true);
});

test("registry rejects duplicate IDs and malformed declarations", () => {
  assert.throws(
    () => createCustomIoRegistry([validProvider(), validProvider()]),
    /Duplicate Custom I\/O provider ID: sample/
  );
  assert.throws(
    () => createCustomIoRegistry([
      validProvider({
        operations: [
          {
            id: "import",
            label: "Import",
            extensions: [".sample"],
            enabled: true
          },
          {
            id: "import",
            label: "Import again",
            extensions: [".sample"],
            enabled: true
          }
        ]
      })
    ]),
    /Duplicate Custom I\/O operation ID: sample\/import/
  );
  assert.throws(
    () => createCustomIoRegistry([validProvider({ id: "Bad ID" })]),
    /Invalid Custom I\/O provider ID/
  );
  assert.throws(
    () => createCustomIoRegistry([validProvider({ label: " " })]),
    /Invalid Custom I\/O provider label/
  );
  assert.throws(
    () => createCustomIoRegistry([
      validProvider({
        operations: [{
          id: "import",
          label: "Import",
          extensions: ["sample"],
          enabled: true
        }]
      })
    ]),
    /Invalid Custom I\/O extension: sample/
  );
  assert.throws(
    () => createCustomIoRegistry([
      validProvider({
        operations: [{
          id: "import",
          label: "",
          extensions: [".sample"],
          enabled: true
        }]
      })
    ]),
    /Invalid Custom I\/O operation label/
  );
  assert.throws(
    () => createCustomIoRegistry([
      validProvider({
        operations: [{
          id: "import",
          label: "Import",
          extensions: [".sample"],
          enabled: "yes"
        }]
      })
    ]),
    /requires enabled state/
  );
  assert.throws(
    () => createCustomIoRegistry([
      validProvider({
        operations: [{
          id: "export",
          label: "Export",
          extensions: [".sample"],
          enabled: false
        }]
      })
    ]),
    /Disabled Custom I\/O operation requires a reason/
  );
  assert.throws(
    () => createCustomIoRegistry([]),
    /requires at least one provider/
  );
});

test("unknown provider and operation lookups fail explicitly", () => {
  const registry = createCustomIoRegistry([validProvider()]);
  assert.throws(
    () => registry.getProvider("missing"),
    /Unknown Custom I\/O provider: missing/
  );
  assert.throws(
    () => registry.getOperation("sample", "missing"),
    /Unknown Custom I\/O operation: sample\/missing/
  );
});

test("VRoid declares enabled import and visible disabled export", () => {
  const registry = createCustomIoRegistry([VROID_CUSTOM_IO_PROVIDER]);
  assert.deepEqual(
    registry.getOperation("vroid", "import"),
    {
      id: "import",
      label: "Import (*.vroidcustomitem)",
      extensions: [".vroidcustomitem"],
      enabled: true
    }
  );
  assert.deepEqual(
    registry.getOperation("vroid", "export"),
    {
      id: "export",
      label: "Export (*.vroidcustomitem)",
      extensions: [".vroidcustomitem"],
      enabled: false,
      disabledReason: "Not implemented yet"
    }
  );
});
