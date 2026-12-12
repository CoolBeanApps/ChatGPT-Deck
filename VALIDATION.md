# Validation for version 1.2.0

## Passed

- JavaScript syntax checks and manifest reference checks.
- Nine Node tests covering ChatGPT-only addresses, backup validation, duplicate IDs, size/tint bounds, a 1,000-column configuration round trip, black backgrounds, layout migration, historical-answer baselines, completion deduplication, new-chat URL transitions, navigation/sign-in states, and notes/activity round trips.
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
  - Working indicators in column headers and workspace tabs, including while a workspace is hidden.
  - Done indicators and completion badges counting one and two distinct unread chats, including a response shorter than the periodic polling interval.
  - Inbox navigation to the correct workspace and column, explicit read acknowledgement, Mark all read, and in-chat interaction clearing an unread completion.
  - First-loaded historical answers creating no notifications, repeated completion reports not increasing counts, and unread counts surviving reload and export.
  - Notepad autosave, reuse across workspaces, Escape to close, persistence through reload/export, and opening Notes leaving unread counts intact.
  - Silent saving, conversation-link updates, export, import, and reload.
  - A 125-column imported layout with only nearby panels loaded initially.
  - Rejecting non-ChatGPT destinations without changing the current layout.
  - Leaving ordinary ChatGPT tabs and their native headers untouched.
  - No uncaught browser script errors.
- Visual inspection at a 1536 × 960 desktop viewport, including the Add Column picker.

## Limits

Tests inject the shipped scripts into headless Chromium with synthetic ChatGPT pages and mocked extension storage. They do not claim an end-to-end unpacked-extension installation or authenticated account test. Browser tests for this release passed on 2026-12-12 using Chromium supplied by the optional external test dependency `@sparticuz/chromium` 158.0.1. No runtime dependencies were added to the extension.

No signed-in ChatGPT account was accessed. Live account history, actual ChatGPT markup for renaming/hiding controls, authenticated framing, model responses, file uploads, voice, image generation, projects, and custom GPTs still need checking in the installed browser. ChatGPT may change its selectors or framing/login behavior.

Activity detection uses response controls, message roles, and stable message/turn identifiers when available; it does not read message text. If ChatGPT changes those markers, indicators may need updating. Tracking covers chats loaded inside the deck while the browser runs them. It cannot observe chats opened only in unrelated tabs. A stopped response is considered ended, without certifying success of the user's task. Native account behavior, browser throttling/discard, and multiple separately opened deck windows were not exercised against a real account.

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
