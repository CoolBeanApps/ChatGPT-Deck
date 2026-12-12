globalThis.DeckCSS = String.raw`
:host { all: initial; display: block; position: fixed; inset: 0; color: #ededed; background: #000; font: 14px/1.45 -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; color-scheme: dark; }
* { box-sizing: border-box; }
button, input, select, textarea { font: inherit; color: inherit; }
button { cursor: pointer; border: 1px solid #ffffff14; background: #ffffff05; border-radius: 6px; padding: 8px 12px; white-space: nowrap; }
button:hover { background: #ffffff0e; }
button:disabled { opacity: .3; cursor: default; }
button:focus-visible, input:focus-visible, select:focus-visible, textarea:focus-visible, a:focus-visible, [tabindex]:focus-visible, summary:focus-visible { outline: 2px solid #bdbdbd; outline-offset: 2px; }
button.primary { background: #eee; color: #111; border-color: transparent; font-weight: 600; }
button.primary:hover { background: #fff; }
button.danger { color: #e9a5a5; }
button.icon { width: 28px; height: 28px; padding: 6px; display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0; border: 0; background: transparent; }
svg { width: 16px; height: 16px; display: block; }
.app { display: flex; flex-direction: column; height: 100%; background: #000; }
.muted { color: #999; font-size: 12px; }
.spacer { flex: 1; }
.workspace-bar { display: flex; align-items: center; height: 44px; padding: 0 10px; gap: 4px; flex-shrink: 0; background: #000; border-bottom: 1px solid #ffffff17; }
.tabs { display: flex; min-width: 0; max-width: 65%; overflow-x: auto; gap: 2px; height: 100%; scrollbar-width: thin; align-items: center; }
.tab { display: inline-flex; align-items: center; gap: 7px; height: 100%; padding: 0 13px; border: 0; border-bottom: 1px solid transparent; border-radius: 0; color: #888; background: transparent; max-width: 240px; flex-shrink: 0; font-size: 12px; }
.tab-name { overflow: hidden; text-overflow: ellipsis; }
.tab[aria-selected="true"] { color: #ededed; border-bottom-color: #999; }
.workspace-add { flex-shrink: 0; color: #888; font-size: 20px; width: 32px; height: 32px; padding: 0; border: 0; background: transparent; }
.navigation { display: flex; align-items: center; gap: 8px; margin-left: auto; min-width: 0; }
.panel-toggle { display: inline-flex; align-items: center; gap: 7px; flex-shrink: 0; padding: 5px 9px; height: 30px; font-size: 12px; border-color: transparent; color: #aaa; }
.panel-toggle[aria-expanded="true"] { background: #ffffff12; color: #eee; }
.count-badge { display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0; min-width: 18px; height: 18px; padding: 0 5px; border-radius: 10px; background: #b8edcb; color: #102719; font-size: 10px; font-weight: 700; line-height: 1; font-variant-numeric: tabular-nums; }
.working-dot, .column-activity[data-state="Responding"] .activity-dot { display: inline-block; flex-shrink: 0; width: 10px; height: 10px; border: 1.5px solid #7da8fa55; border-top-color: #9bbdff; border-radius: 50%; background: transparent; animation: deck-working 1s linear infinite; }
@keyframes deck-working { to { transform: rotate(360deg); } }
.jump { width: clamp(225px, 25vw, 360px); min-width: 225px; max-width: none; height: 29px; background: #0c0c0c; color: #aaa; border: 1px solid #ffffff14; border-radius: 4px; padding: 4px 10px; font-size: 12px; }
.ellipsis { flex-shrink: 0; width: 30px; height: 30px; display: inline-flex; align-items: center; justify-content: center; border: 0; background: transparent; padding: 0 0 6px; color: #aaa; font-size: 23px; line-height: 1; letter-spacing: 1px; }
.panes { flex: 1; min-height: 0; position: relative; }
.deck { display: flex; align-items: stretch; position: relative; height: 100%; gap: 0; padding: 0; overflow-x: auto; overflow-y: hidden; overscroll-behavior-x: contain; scrollbar-color: #444 #000; scrollbar-width: thin; }
.deck::-webkit-scrollbar { height: 8px; }
.deck::-webkit-scrollbar-track { background: #000; }
.deck::-webkit-scrollbar-thumb { background: #444; border: 2px solid #000; border-radius: 4px; }
[hidden] { display: none !important; }
.column { position: relative; display: flex; flex-direction: column; flex: 0 0 auto; min-width: 320px; border: 0; border-right: 1px solid #ffffff1b; border-radius: 0; overflow: visible; background: var(--surface); }
.column-header { display: flex; align-items: center; gap: 4px; height: 42px; padding: 0 9px 0 16px; border-bottom: 1px solid #ffffff0c; border-radius: 0; background: var(--surface); flex-shrink: 0; }
.column-title { min-width: 0; flex: 1; text-align: left; font-size: 12px; font-weight: 500; border: 0; padding: 4px 0; background: transparent; cursor: grab; }
.column-title:hover { background: transparent; }
.column-title span { display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.column-activity { display: inline-flex; gap: 5px; align-items: center; flex-shrink: 0; color: #888; font-size: 10px; white-space: nowrap; }
.activity-dot { width: 5px; height: 5px; border-radius: 50%; background: #666; }
.column-activity[data-state="Completed"] { color: #a4cdb2; }
.column-activity[data-state="Completed"] .activity-dot { background: #93cca6; }
.column-activity[data-state="Responding"] { color: #9bbdff; }
.column-activity[data-state="Sign in"], .column-activity[data-state="Check panel"] { color: #dfbf85; }
.column-activity[data-state="Sign in"] .activity-dot, .column-activity[data-state="Check panel"] .activity-dot { background: #dfbf85; }
.column-activity .count-badge { min-width: 15px; height: 15px; padding: 0 4px; }
.panel-body { position: relative; flex: 1; min-height: 0; display: flex; flex-direction: column; border-radius: 0; overflow: hidden; background: var(--surface); }
iframe { width: 100%; flex: 1; min-height: 0; border: 0; border-radius: 0; background: var(--surface); display: block; }
.placeholder { flex: 1; display: flex; align-items: center; justify-content: center; color: #777; }
.placeholder button { border: 0; background: transparent; color: #777; font-size: 12px; }
.panel-notice { padding: 10px 12px; background: #201c14; color: #cdbd9a; font-size: 12px; }
.panel-notice button { margin: 5px 5px 0 0; font-size: 12px; padding: 4px 7px; }
.resize { position: absolute; width: 7px; top: 0; right: -3px; bottom: 0; cursor: col-resize; z-index: 2; border-radius: 0; }
.resize:hover, .resize:focus-visible { background: #ffffff25; }
.add-card { flex: 0 0 115px; order: 2147483000; display: flex; flex-direction: column; gap: 4px; align-items: center; justify-content: flex-start; padding: 12px 12px; border: 0; border-radius: 0; background: #000; text-align: center; color: #777; }
.add-card:hover { background: #090909; }
.add-symbol { font-size: 24px; font-weight: 300; line-height: 1.1; }
.add-label { font-size: 11px; }
.deck.focused .column:not(.is-focused), .deck.focused .add-card { display: none; }
.deck.focused .column.is-focused { width: 100% !important; flex-shrink: 1; }
.deck.focused .resize { display: none; }
.popover-menu { position: fixed; z-index: 15; min-width: 205px; max-width: calc(100vw - 10px); border: 1px solid #333; border-radius: 8px; padding: 5px; background: #141414; box-shadow: 0 8px 35px #0009; display: flex; flex-direction: column; }
.popover-menu button { text-align: left; border: 0; background: transparent; border-radius: 4px; padding: 8px 10px; font-size: 12px; }
.popover-menu button:hover, .popover-menu button:focus { background: #ffffff0d; }
.menu-separator { height: 1px; background: #ffffff12; margin: 4px 5px; }
.modal-backdrop { position: absolute; inset: 0; z-index: 20; display: flex; align-items: center; justify-content: center; padding: 18px; background: #000b; }
.modal { width: 470px; max-width: 100%; max-height: calc(100vh - 36px); overflow-y: auto; background: #121212; border: 1px solid #333; box-shadow: 0 20px 80px #0009; border-radius: 10px; padding: 23px; }
.modal-heading { display: flex; gap: 10px; align-items: center; margin-bottom: 18px; }
h2 { font-size: 17px; font-weight: 600; margin: 0; flex: 1; }
.field { display: flex; flex-direction: column; gap: 6px; margin-bottom: 15px; }
.field > span, .field-label { font-size: 12px; font-weight: 500; color: #bbb; }
input[type="text"], input[type="url"], input[type="number"], input[type="search"] { width: 100%; border: 1px solid #ffffff21; background: #080808; border-radius: 5px; padding: 9px 10px; font-size: 13px; }
input[type="range"] { width: 100%; accent-color: #bbb; }
input[type="color"] { width: 27px; height: 27px; padding: 2px; border: 1px solid #ffffff30; border-radius: 50%; background: transparent; cursor: pointer; }
.colors { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.swatch { width: 25px; height: 25px; border-radius: 50%; padding: 0; border: 3px solid #121212; box-shadow: 0 0 0 1px #ffffff20; }
.swatch[aria-pressed="true"] { box-shadow: 0 0 0 2px #ddd; }
.help { color: #888; font-size: 11px; margin: 0; }
.form-error { color: #e9a5a5; font-size: 12px; margin: 10px 0; }
.form-error:empty { display: none; }
.modal-actions { display: flex; justify-content: flex-end; gap: 8px; padding-top: 7px; }
.modal-row { display: flex; align-items: center; gap: 8px; padding: 12px 0; border-top: 1px solid #ffffff12; }
.modal-row .help { flex: 1; }
.conversation-mode { display: flex; padding: 3px; background: #080808; border: 1px solid #ffffff12; border-radius: 6px; margin-bottom: 12px; }
.conversation-mode button { flex: 1; padding: 6px 10px; border: 0; background: transparent; font-size: 12px; color: #888; }
.conversation-mode button[aria-pressed="true"] { background: #222; color: #eee; }
.chat-picker { margin-bottom: 14px; }
.chat-list { max-height: 150px; overflow-y: auto; margin-top: 6px; border: 1px solid #ffffff12; border-radius: 5px; background: #080808; }
.chat-choice { display: block; width: 100%; text-align: left; border: 0; border-radius: 0; padding: 8px 10px; font-size: 12px; background: transparent; overflow: hidden; text-overflow: ellipsis; }
.chat-choice[aria-pressed="true"] { background: #ffffff0d; }
.chat-empty { font-size: 11px; color: #888; padding: 12px; margin: 0; }
.link-details { margin-bottom: 15px; }
.link-details summary { cursor: pointer; font-size: 11px; color: #999; padding: 1px 0 7px; }
.link-details .field { margin-bottom: 0; }
.toast { position: absolute; left: 50%; bottom: 24px; transform: translateX(-50%); border: 1px solid #333; border-radius: 6px; background: #1b1b1b; padding: 10px 16px; color: #ddd; font-size: 12px; z-index: 30; max-width: 85%; box-shadow: 0 5px 30px #0005; }
.side-panel { position: absolute; z-index: 10; top: 44px; right: 0; bottom: 0; width: 350px; max-width: 100%; background: #111; border-left: 1px solid #333; padding: 20px; box-shadow: -12px 0 35px #0008; display: flex; flex-direction: column; gap: 14px; }
.side-panel-heading { display: flex; align-items: center; gap: 10px; }
.notes-input { width: 100%; flex: 1; min-height: 100px; resize: none; border: 1px solid #ffffff1b; border-radius: 5px; background: #090909; padding: 13px; font-size: 13px; line-height: 1.7; }
.notes-input::placeholder { color: #666; }
.inbox-list { flex: 1; min-height: 0; overflow-y: auto; }
.inbox-entry { display: flex; flex-direction: column; gap: 4px; width: 100%; padding: 12px 10px; margin-bottom: 6px; text-align: left; white-space: normal; }
.inbox-title { font-size: 13px; overflow-wrap: anywhere; }
.inbox-empty { color: #888; font-size: 13px; line-height: 1.7; }
@media(max-width: 700px) { .workspace-bar { padding: 0 5px; gap: 0; } .tabs { max-width: none; flex: 1; } .tab { padding: 0 8px; max-width: 170px; } .jump { width: 130px; min-width: 100px; } .navigation { gap: 3px; } .notes-label { display: none; } .panel-toggle { padding: 5px 6px; } }
@media(max-width: 450px) { .jump { width: 85px; min-width: 85px; padding: 4px; } .workspace-add { width: 24px; } .navigation { gap: 0; } }
@media(prefers-reduced-motion: reduce) { * { scroll-behavior: auto !important; animation: none !important; } }
`;
