const test = require("node:test");
const assert = require("node:assert/strict");
const M = require("../model.js");

test("chat addresses cannot escape the ChatGPT origin", () => {
  for (const value of ["javascript:alert(1)", "https://evil.test/", "https://chatgpt.com.evil.test/", "http://chatgpt.com/", "https://name:pass@chatgpt.com/", "https://chatgpt.com:8443/"]) {
    assert.throws(() => M.normalizeURL(value));
  }
  assert.equal(M.normalizeURL("https://chatgpt.com/c/example?chatdeck=1&chatdeck_panel=a&model=test#fragment"), "https://chatgpt.com/c/example?model=test");
});
test("large layouts round trip without a column count cap", () => {
  const state = M.defaultState();
  state.workspaces[0].columns = Array.from({length: 1000}, (_, i) => M.newColumn(`Column ${i + 1}`));
  const restored = M.normalizeState(JSON.parse(JSON.stringify(state)));
  assert.equal(restored.workspaces[0].columns.length, 1000);
  assert.equal(restored.workspaces[0].columns[999].title, "Column 1000");
});
test("backup validation clamps sizes and tint, resolves duplicate IDs", () => {
  const state = M.defaultState();
  const [a, b] = state.workspaces[0].columns;
  a.width = 3000; a.tint = -10; a.color = "red;display:none";
  b.id = a.id; b.width = -1;
  const result = M.normalizeState(state);
  const columns = result.workspaces[0].columns;
  assert.equal(columns[0].width, 1000);
  assert.equal(columns[0].tint, 0);
  assert.equal(columns[0].color, M.COLORS[0]);
  assert.equal(columns[1].width, 320);
  assert.notEqual(columns[0].id, columns[1].id);
  assert.throws(() => M.normalizeState({...state, version: 2}));
  assert.throws(() => M.normalizeState({...state, workspaces: [{columns: [null]}]}));
});
test("subtle surfaces remain dark and valid CSS colors", () => {
  assert.equal(M.surface("#ffffff", 0), "#000000");
  for (const color of M.COLORS) {
    const surface = M.surface(color, 25);
    assert.match(surface, /^#[0-9a-f]{6}$/);
    assert.ok(surface.match(/[a-f0-9]{2}/g).every(c => parseInt(c, 16) < 90));
  }
});
test("the previous release migrates to black while retaining chat links and titles", () => {
  const state = M.defaultState();
  delete state.appearanceVersion;
  state.workspaces[0].columns[0].tint = 15;
  state.workspaces[0].columns[0].url = "https://chatgpt.com/c/keep-this";
  const migrated = M.normalizeState(state);
  assert.equal(migrated.appearanceVersion, 2);
  assert.equal(migrated.workspaces[0].columns[0].tint, 0);
  assert.equal(migrated.workspaces[0].columns[0].url, "https://chatgpt.com/c/keep-this");
  assert.equal(migrated.workspaces[0].columns[0].title, state.workspaces[0].columns[0].title);
  migrated.workspaces[0].columns[0].tint = 8;
  assert.equal(M.normalizeState(migrated).workspaces[0].columns[0].tint, 8);
});
