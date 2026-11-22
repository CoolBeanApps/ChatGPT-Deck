# Validation for version 1.1.0

## Passed

- JavaScript syntax checks and manifest reference checks.
- Five Node tests covering ChatGPT-only addresses, backup validation, duplicate IDs, size/tint bounds, a 1,000-column configuration round trip, black backgrounds, and migration of the previous release's layout.
- Browser tests using the shipped scripts, synthetic same-origin ChatGPT pages, and mocked extension storage:
  - Black default background with zero corner radius, gaps, or exterior padding.
  - No branding toolbar, column status footer, or saved-layout indicator.
  - Wide Jump to column control.
  - One column title and one three-dot options button per header.
  - Hiding repeated native ChatGPT headers, sidebar and summary controls while keeping message controls and dialog headers.
  - Selecting an existing chat in Add Column, automatically filling its title, and using the selected conversation link.
  - Opening the native rename dialog through the three-dot menu without changing the separate column title.
  - Renaming columns, optional tint, resizing, and expand/restore.
  - Retaining iframe identity and unsent drafts through resizing, expanding, scrolling, reordering, and workspace switching.
  - Silent saving, conversation-link updates, export, import, and reload.
  - A 125-column imported layout with only nearby panels loaded initially.
  - Rejecting non-ChatGPT destinations without changing the current layout.
  - Leaving ordinary ChatGPT tabs and their native headers untouched.
  - No uncaught browser script errors.
- Visual inspection at a 1536 × 960 desktop viewport, including the Add Column picker.

## Limits

Tests inject the shipped scripts into a headless browser with a local fixture and mocked storage. They do not claim an end-to-end installation or authenticated account test. The available headless Chromium did not expose an unpacked-extension service worker during the earlier validation.

No signed-in ChatGPT account was accessed. Live account history, actual ChatGPT markup for renaming/hiding controls, authenticated framing, model responses, file uploads, voice, image generation, projects, and custom GPTs still need checking in the installed browser. ChatGPT may change its selectors or framing/login behavior.

The chat picker lists conversation labels already loaded by ChatGPT in the browser and conversations linked in the saved deck. It is not a complete-history API search. Missing conversations can be added by address.

## Rerun

The extension itself has no dependencies or build step.

```sh
node --test tests/model.test.cjs
```

The optional browser harness needs Node.js, Playwright installed outside the extension folder, and a compatible Chromium executable:

```sh
CHROME_BIN=/absolute/path/to/chrome node tests/browser.test.cjs
```

Set `DECK_PLAYWRIGHT_MODULE` to an existing Playwright installation if it is not available through normal module resolution. The harness uses synthetic chat content and does not access an account.
