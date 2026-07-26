import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

import { translateUiString } from "../modules/localization.js";

test("static JavaScript control references exist in the HTML", async () => {
  const [html, source] = await Promise.all([
    readFile(new URL("../index.html", import.meta.url), "utf8"),
    readFile(new URL("../app.js", import.meta.url), "utf8")
  ]);
  const htmlIds = [...html.matchAll(/\bid=["']([^"']+)["']/g)].map((match) => match[1]);
  const duplicates = htmlIds.filter((id, index) => htmlIds.indexOf(id) !== index);
  assert.deepEqual([...new Set(duplicates)], [], "HTML IDs must be unique");
  const idSet = new Set(htmlIds);
  const referencedIds = [...source.matchAll(/querySelector\(["']#([A-Za-z0-9_-]+)["']\)/g)].map((match) => match[1]);
  const optionalControls = new Set(["curveLatticeToggle"]);
  const missing = [...new Set(referencedIds.filter((id) => !idSet.has(id) && !optionalControls.has(id)))];
  assert.deepEqual(missing, [], `Missing controls: ${missing.join(", ")}`);
});

test("retired Place Strand tool has no visible or keyboard entry point", async () => {
  const [html, source] = await Promise.all([
    readFile(new URL("../index.html", import.meta.url), "utf8"),
    readFile(new URL("../app.js", import.meta.url), "utf8")
  ]);
  assert.doesNotMatch(html, /data-tool=["']place["']/);
  assert.doesNotMatch(source, /\ba\s*:\s*["']place["']/);
});

test("VRoid HairFront import is mounted through Custom I/O", async () => {
  const [html, source] = await Promise.all([
    readFile(new URL("../index.html", import.meta.url), "utf8"),
    readFile(new URL("../app.js", import.meta.url), "utf8")
  ]);
  assert.doesNotMatch(html, /id="importVroidHair"/);
  assert.match(html, /id="customIoMenuHost"/);
  assert.match(
    html,
    /id="vroidHairFile"[^>]+accept="[^"]*\.vroidcustomitem/
  );
  assert.match(html, /id="vroidImportStatus"[^>]+aria-live="polite"/);
  assert.match(source, /createCustomIoRegistry\s*\(/);
  assert.match(source, /mountCustomIoMenu\s*\(/);
  assert.match(source, /VROID_CUSTOM_IO_PROVIDER/);
  assert.match(
    source,
    /getOperationControl\(\s*"vroid",\s*"import"\s*\)/
  );
  assert.match(source, /mountVroidHairImport\s*\(\s*\{/);
  assert.doesNotMatch(
    source,
    /import\s*\{\s*prepareVroidHairImport/
  );
  assert.doesNotMatch(
    source,
    /import\s*\{\s*runPreparedVroidImport/
  );
  assert.match(source, /currentVroidSource/);
  assert.match(source, /strandGroupOpen\.set\("bangs", true\)/);
});

test("Custom I/O labels participate in the existing localization system", () => {
  assert.equal(translateUiString("Custom I/O", "ja"), "カスタム I/O");
  assert.equal(
    translateUiString("Import (*.vroidcustomitem)", "ja"),
    "読み込み (*.vroidcustomitem)"
  );
  assert.equal(
    translateUiString("Export (*.vroidcustomitem)", "ja"),
    "書き出し (*.vroidcustomitem)"
  );
  assert.equal(
    translateUiString("Not implemented yet", "ja"),
    "未実装"
  );
});

test("project save and open preserve or clear validated VRoid lineage", async () => {
  const source = await readFile(new URL("../app.js", import.meta.url), "utf8");
  assert.match(
    source,
    /vroidSource:\s*currentVroidSource/
  );
  assert.match(source, /nextVroidSource\s*=\s*project\.vroidSource/);
  assert.match(source, /currentVroidSource\s*=\s*nextVroidSource/);
});

test("VRoid import uses a canonical blank state and rollback checkpoint", async () => {
  const source = await readFile(new URL("../app.js", import.meta.url), "utf8");
  assert.match(source, /defaultProjectState\s*=\s*snapshotState\(\)/);
  assert.match(source, /createBaseState:\s*createDefaultProjectState/);
  assert.match(source, /captureCheckpoint:/);
  assert.match(source, /rollback:/);
  assert.match(
    source,
    /await loadDefaultGuideModel\(\);\s*importedHeadAsset\s*=\s*null;\s*scalpBuilderEditedPoints\s*=\s*null/
  );
  assert.match(
    source,
    /scalpBuilderEditedPoints\s*=\s*null;\s*editedScalpRegions\s*=\s*\[\];\s*await ensureEditedScalpSurface\(\)/
  );
  assert.match(source, /await ensureEditedScalpSurface\(\);\s*clearCustomScalpGuide\(\)/);
});

test("history uses scene entries normally and full editor entries at project boundaries", async () => {
  const source = await readFile(new URL("../app.js", import.meta.url), "utf8");
  assert.match(source, /const redoHistory = new BoundedHistory\(60\)/);
  assert.match(source, /kind:\s*"scene"/);
  assert.match(source, /kind:\s*"editor"/);
  assert.match(source, /moveHistoryEntry\(undoHistory,\s*redoHistory/);
  assert.match(source, /moveHistoryEntry\(redoHistory,\s*undoHistory/);
  assert.match(source, /restoreEditorCheckpoint/);
  assert.match(source, /currentVroidSource/);
});
