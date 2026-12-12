# ChatGPT Deck 1.2.0

A horizontally scrolling workspace of independent ChatGPT conversations, with activity indicators, an inbox for completed chats, and a notepad. Black background, square columns, and compact headers.

## Update from 1.0.0 or 1.1.0

1. Extract the new ZIP.
2. Copy the contents of its `chatgpt-deck` folder into the **same folder** you originally loaded in Chrome. Replace the old files.
3. Open `chrome://extensions` and click **Reload** on ChatGPT Deck.
4. Refresh the deck tab after sending or copying any unsent drafts.

Using the same extension folder preserves your saved workspace names, column names, order, widths, and chat links. The previous release's tinted background resets to black once. You can apply a new tint in column settings.

## First installation

1. Extract the ZIP to a permanent folder.
2. Open `chrome://extensions`, turn on **Developer mode**, and click **Load unpacked**.
3. Select the `chatgpt-deck` folder containing `manifest.json`.
4. Sign in at `https://chatgpt.com/` in a regular tab, then click the pinned ChatGPT Deck extension icon.

Keep the extracted folder in place. There is no build step, server, API key, or extension subscription. ChatGPT's existing plan and usage limits still apply.

## Use

- **Add a column:** scroll to the right end and click **+ Add column**. You can also find Add column in the workspace's three-dot menu.
- **Choose an existing conversation:** the Add Column dialog opens a searchable list of recent chats loaded by ChatGPT in this browser. Select a chat, then set the column title, optional tint, and width. If a conversation is missing, expand **Paste a conversation link** and paste its address.
- **Start fresh:** choose **New chat** inside the Add Column dialog.
- **Scroll:** use the bottom scrollbar, a horizontal trackpad gesture over the column headers, or the wide **Jump to column** selector. Shift + mouse wheel over the deck is optional.
- **Column actions:** click its **⋯** menu for settings, conversation selection, renaming the actual ChatGPT conversation, expand/restore, opening a regular tab, moving, or removing the column.
- **Rename the column:** use Column settings, or double-click its title. This label is independent of the actual ChatGPT conversation's name.
- **Rename the actual conversation:** choose **Rename ChatGPT chat**. The extension opens ChatGPT's own rename dialog in that panel. Enter the name and confirm there. If ChatGPT's controls change and the rename action cannot be found, use **Open in regular tab** to rename it.
- **Resize:** drag the thin divider between columns, or focus it and press Left / Right.
- **Reorder:** drag a column title onto another column's header. Move left / right are also in its menu.
- **Workspaces:** click a tab to switch; the small **+** beside the tabs creates another workspace. Double-click a workspace tab to rename it.
- **Backups:** open the workspace's **⋯ → Workspace settings** to export or import your layout.

The deck has no branding toolbar or status footer. Changes save automatically. A temporary message appears if saving fails.

ChatGPT's repeated native headers, sidebar controls, share control, and summary control are hidden inside deck panels. Conversation messages, message actions, the composer, and native dialogs remain available. Ordinary ChatGPT tabs keep their normal interface.

## Chat activity, inbox, and notes

- **Chat indicators:** each column header shows Working while a response runs, Done after an assistant response ends, or Ready when the composer is available without a completed answer. Loading, Not loaded, Sign in, and Check chat describe panels that are not ready.
- **Workspace tabs:** a spinner means one or more chats are working. A numbered badge counts distinct chats with completed responses you have not reviewed, including chats in other workspaces. Repeated status reports do not increase the count.
- **Review completions:** click Inbox at the top right to see completed chats across all workspaces. Choose an entry to switch workspace and jump to that chat. Clicking its column title, using Jump to column, or interacting inside the chat also marks it read. Switching workspaces alone does not clear unread completions. The column menu has Mark as read, and Inbox has Mark all read.
- **Browser tab count:** the deck's browser-tab title also shows the total unread count, for example `(2) ChatGPT Deck`.
- **Notepad:** click Notes at the top right. The notepad stays open while you work, is shared across your workspaces, and saves as you type on this device. Close it with its close button, Notes, or Escape. Opening Notes does not mark chats read.
- **Backups:** layout exports include notes and unread completion metadata. Keep the same extension folder when updating to retain them.

Old answers shown when a conversation first loads establish a baseline and do not create inbox items. The extension watches ChatGPT's response controls and message-role/identifier metadata. Done means the response has ended, including a response stopped by the user; it does not certify that a requested task succeeded. Chats must have been loaded in the deck for activity tracking. Panels kept loaded in another workspace continue to report activity while the browser runs them. Chats opened only in unrelated browser tabs are not monitored.

## Loading and memory

There is no fixed column count limit. New panels load when you reach them. Once opened, panels remain loaded while scrolling, reordering, expanding, or switching workspace. Every opened chat consumes browser memory, so a large number of active chats can slow down your computer. Chrome may independently throttle or discard pages under pressure.

The saved layout contains titles, colors, tint strengths, widths, order, conversation links, unread completion metadata, and your notepad. It does not save chat messages or unsent chat drafts. Closing or refreshing the deck, changing its conversations, removing columns, or importing a layout can lose unsent chat drafts. ChatGPT may not retain temporary chats after reopening.

## If a panel needs sign-in or stays blank

Open its **⋯ → Open in regular tab**, complete sign-in, and return to the deck. A panel that reports a sign-in issue offers a reload button. You can also refresh the deck after sending or copying any unsent drafts.

The extension uses ChatGPT pages on the same `chatgpt.com` origin. It does not remove security headers. Authenticated panels and account-specific tools still need checking in your installed browser. Future ChatGPT changes may require an extension update.

## Privacy and permissions

- Site access is restricted to `https://chatgpt.com/*`.
- `storage` saves the deck configuration, completion metadata, and notes locally; `unlimitedStorage` avoids a fixed extension storage quota for large layouts. Physical disk and memory limits still apply.
- There is no analytics service, external server, or custom ChatGPT API integration.
- The extension does not collect credentials, use the cookie API, read message text, or send chat content to a third party.
- It reads conversation names and links already present in ChatGPT's sidebar or loaded panels to populate the local chat picker. It does not fetch an account's entire history through a private API.
- It observes panel addresses, document titles, composer availability, response controls, and message roles/identifiers to display activity and track unread completions. It does not read or store the text of messages.
- It opens existing ChatGPT controls when you request a native chat rename.
- Exported layouts contain configuration, conversation links, completion metadata, and your notepad, without authentication cookies or chat message text.

## Remove

Export a layout before removing the extension if you want to keep it. Removing the extension deletes its local configuration; account conversations remain in ChatGPT.

Full source and optional development tests are included. See `VALIDATION.md` for the checks and limits of verification.
