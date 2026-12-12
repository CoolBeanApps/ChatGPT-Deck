# 1.2.0

- Added Working, Done, Ready, and loading/sign-in indicators in chat headers.
- Added workspace spinners and numbered unread completion badges, plus a total count in the browser tab title.
- Added an Inbox listing completed chats across workspaces, with direct navigation and read controls.
- Kept unread completion metadata through reloads and backups, without notifying for the first historical answer loaded in a chat.
- Added a top-right notepad that saves locally as you type, remains available across workspaces, and is included in backups.
- Observed response controls on DOM changes as well as a periodic check to catch short responses and activity in hidden workspaces.
- Kept the existing layout, conversation picker, renaming, resizing, lazy loading, and draft-preserving workspace switching.

# 1.1.0

- Removed the entire branding/Layout/Open ChatGPT/Add Column toolbar.
- Removed outer card padding, rounded corners, gaps, and status footers.
- Changed the base background to black and migrated previous layouts to that appearance while preserving chat links and workspace structure.
- Consolidated column actions into one three-dot menu next to the custom column title.
- Hid ChatGPT's repeated native header rows, sidebar, new-chat, share, and summary controls inside panels.
- Added an existing-conversation picker to Add Column, with search over loaded sidebar labels and a pasted-link fallback.
- Added a menu action that opens ChatGPT's own conversation-rename dialog.
- Widened Jump to column and preserved workspaces, horizontal scrolling, resizing, optional tints, backups, and draft-preserving reordering.
