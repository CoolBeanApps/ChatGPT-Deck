(function () {
  "use strict";
  const M = globalThis.DeckModel;
  const ORIGIN = "https://chatgpt.com";
  const params = new URL(location.href).searchParams;
  const domReady = fn => document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", fn, {once: true}) : fn();

  // A panel is an ordinary same-origin ChatGPT document. It never creates another deck.
  if (window !== window.top) {
    if (params.has("chatdeck_panel") || window.name.startsWith("chatdeck-column-")) domReady(globalThis.DeckPage.startPanel);
    return;
  }
  if (params.get("chatdeck") !== "1") return;
  domReady(startDeck);

  async function startDeck() {
    if (document.getElementById("chatdeck-host")) return;
    const host = document.createElement("div");
    host.id = "chatdeck-host";
    document.documentElement.dataset.chatdeckOpen = "true";
    document.documentElement.append(host);
    const root = host.attachShadow({mode: "open"});
    const style = document.createElement("style");
    style.textContent = globalThis.DeckCSS;
    root.append(style);

    const iconPaths = {
      plus: ["M8 2v12", "M2 8h12"],
      settings: ["M3 4h10M3 8h10M3 12h10", "M6 2v4M10 6v4M6 10v4"],
      expand: ["M6 2H2v4M10 2h4v4M2 10v4h4M14 10v4h-4"],
      collapse: ["M2 6h4V2M14 6h-4V2M6 14v-4H2M10 14v-4h4"],
      external: ["M9 2h5v5M14 2L7 9", "M6 3H3a1 1 0 0 0-1 1v9a1 1 0 0 0 1 1h9a1 1 0 0 0 1-1V10"],
      left: ["M10 3L5 8l5 5"], right: ["M6 3l5 5-5 5"],
      close: ["M3 3l10 10M13 3L3 13"],
      chat: ["M3 2h10a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1H6l-4 3V3a1 1 0 0 1 1-1Z", "M5 6h6M5 9h4"],
      notes: ["M3 2h10v12H3Z", "M5 5h6M5 8h6M5 11h4"],
      grip: ["M6 3h.01M10 3h.01M6 8h.01M10 8h.01M6 13h.01M10 13h.01"]
    };
    function el(tag, attrs = {}, children = []) {
      const node = document.createElement(tag);
      for (const [key, value] of Object.entries(attrs)) {
        if (key === "class") node.className = value;
        else if (key === "text") node.textContent = value;
        else if (key.startsWith("on")) node.addEventListener(key.slice(2), value);
        else if (key === "value") node.value = value;
        else if (value !== false && value != null) node.setAttribute(key, value === true ? "" : value);
      }
      for (const child of children) node.append(typeof child === "string" ? document.createTextNode(child) : child);
      return node;
    }
    function icon(name) {
      const node = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      for (const [key, value] of Object.entries({viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", "stroke-width": "1.4", "stroke-linecap": "round", "stroke-linejoin": "round", "aria-hidden": "true"})) node.setAttribute(key, value);
      for (const d of iconPaths[name] || []) { const path = document.createElementNS(node.namespaceURI, "path"); path.setAttribute("d", d); node.append(path); }
      return node;
    }
    const button = (label, fn, attrs = {}) => el("button", {type: "button", onclick: fn, ...attrs}, [label]);
    const iconButton = (name, label, fn) => el("button", {type: "button", class: "icon", title: label, "aria-label": label, onclick: fn}, [icon(name)]);

    let state;
    let loadError = "";
    try {
      const stored = await chrome.storage.local.get("chatdeck");
      state = stored.chatdeck ? M.normalizeState(stored.chatdeck) : M.defaultState();
    } catch (error) {
      // Do not overwrite a saved layout that failed validation.
      loadError = "Your saved layout could not be opened. Use Workspace settings to export it before resetting.";
      state = M.defaultState();
    }
    let writes = Promise.resolve();
    let modal = null;
    let toastTimer;
    let menu = null;
    let focusedId = null;
    let preFocusScroll = 0;
    let dragId = null;
    let openPanel = null;
    const views = new Map();
    const recentChats = new Map();
    const workspace = () => state.workspaces.find(w => w.id === state.activeWorkspaceId);
    const app = el("div", {class: "app"});
    const tabs = el("div", {class: "tabs", role: "tablist", "aria-label": "Workspaces"});
    const jump = el("select", {class: "jump", "aria-label": "Jump to column", onchange: () => goTo(jump.value)});
    const panes = el("div", {class: "panes"});
    const workspaceOptions = button("⋯", event => showMenu(event.currentTarget, [
      {label: "Workspace settings", action: openLayout},
      {label: "Add column", action: () => editColumn()},
      {label: "New workspace", action: addWorkspace}
    ]), {class: "ellipsis", "aria-label": "Workspace options", "aria-haspopup": "menu"});
    const inboxCount = el("span", {class: "count-badge", hidden: true, "aria-hidden": "true"});
    const inboxButton = button("Inbox", () => togglePanel("inbox"), {class: "panel-toggle", "aria-expanded": "false", "aria-controls": "deck-inbox"});
    inboxButton.append(inboxCount);
    const notesButton = el("button", {type: "button", class: "panel-toggle", "aria-label": "Notepad", title: "Notepad", "aria-expanded": "false", "aria-controls": "deck-notepad", onclick: () => togglePanel("notes")}, [icon("notes"), el("span", {class: "notes-label", text: "Notes"})]);
    const workspaceBar = el("div", {class: "workspace-bar"}, [tabs, button("+", addWorkspace, {class: "workspace-add", "aria-label": "New workspace", title: "New workspace"}), el("div", {class: "navigation"}, [jump, workspaceOptions, inboxButton, notesButton])]);
    app.append(workspaceBar, panes);
    const inboxList = el("div", {class: "inbox-list"});
    const markAllButton = button("Mark all read", () => {
      for (const w of state.workspaces) for (const column of w.columns) column.activity.unread = false;
      refreshActivity(); save();
    });
    const inboxPanel = el("aside", {id: "deck-inbox", class: "side-panel", "aria-label": "Completed chats inbox", hidden: true}, [
      el("div", {class: "side-panel-heading"}, [el("h2", {text: "Ready to review"}), iconButton("close", "Close inbox", closeSidePanel)]),
      el("p", {class: "help", text: "Completed chats stay here until you review them."}),
      inboxList, markAllButton
    ]);
    const notesInput = el("textarea", {class: "notes-input", "aria-label": "Planning notes", placeholder: "Plans, ideas, things to follow up on…", spellcheck: "true", value: state.notes});
    const notesStatus = el("p", {class: "help", text: "Saved on this device"});
    const notesPanel = el("aside", {id: "deck-notepad", class: "side-panel", "aria-label": "Notepad", hidden: true}, [
      el("div", {class: "side-panel-heading"}, [el("h2", {text: "Notepad"}), iconButton("close", "Close notepad", closeSidePanel)]),
      notesInput, notesStatus
    ]);
    notesInput.addEventListener("input", () => {
      const value = notesInput.value;
      state.notes = value;
      notesStatus.textContent = "Saving…";
      save().then(saved => {
        if (notesInput.value === value) notesStatus.textContent = saved ? "Saved on this device" : "Notes could not be saved. Copy them before closing.";
      });
    });
    app.append(inboxPanel, notesPanel);
    root.append(app);
    document.title = "ChatGPT Deck";

    function notify(message) {
      root.querySelector(".toast")?.remove();
      clearTimeout(toastTimer);
      const node = el("div", {class: "toast", role: "status", text: message});
      root.append(node);
      toastTimer = setTimeout(() => node.remove(), 4500);
    }
    function save() {
      if (loadError) return Promise.resolve(false);
      const snapshot = JSON.parse(JSON.stringify(state));
      writes = writes.catch(() => {}).then(() => chrome.storage.local.set({chatdeck: snapshot})).then(() => true).catch(() => { notify("Changes could not be saved. Export a backup from Workspace settings."); return false; });
      return writes;
    }
    function closeSidePanel(restoreFocus = true) {
      const trigger = openPanel === "notes" ? notesButton : inboxButton;
      openPanel = null;
      notesPanel.hidden = inboxPanel.hidden = true;
      notesButton.setAttribute("aria-expanded", "false"); inboxButton.setAttribute("aria-expanded", "false");
      if (restoreFocus) trigger.focus();
    }
    function togglePanel(name) {
      if (openPanel === name) { closeSidePanel(); return; }
      closeMenu();
      openPanel = name;
      notesPanel.hidden = name !== "notes"; inboxPanel.hidden = name !== "inbox";
      notesButton.setAttribute("aria-expanded", String(name === "notes")); inboxButton.setAttribute("aria-expanded", String(name === "inbox"));
      if (name === "notes") notesInput.focus();
      else { renderInbox(); inboxPanel.querySelector("button")?.focus(); }
    }
    function markRead(column) {
      if (!column.activity.unread) return;
      column.activity.unread = false;
      refreshActivity(); save();
    }
    function renderInbox() {
      if (openPanel !== "inbox") return;
      const entries = state.workspaces.flatMap(w => w.columns.filter(c => c.activity.unread).map(column => ({w, column})));
      // Keep focused rows intact when a repeated panel report changes nothing.
      const key = JSON.stringify(entries.map(({w, column}) => [w.id, w.title, column.id, column.title]));
      markAllButton.disabled = entries.length === 0;
      if (inboxList.dataset.entries === key) return;
      inboxList.dataset.entries = key;
      inboxList.replaceChildren();
      for (const {w, column} of entries) {
        inboxList.append(el("button", {type: "button", class: "inbox-entry", "aria-label": `Review ${column.title} in ${w.title}`, onclick: () => {
          closeSidePanel(false); switchWorkspace(w.id); goTo(column.id);
        }}, [el("span", {class: "inbox-title", text: column.title}), el("span", {class: "help", text: w.title})]));
      }
      if (!entries.length) inboxList.append(el("p", {class: "inbox-empty", text: "You're all caught up. Newly completed chats will appear here."}));
    }
    function refreshActivity() {
      let total = 0;
      for (const w of state.workspaces) {
        const count = w.columns.filter(c => c.activity.unread).length;
        total += count;
        const view = views.get(w.id);
        let running = 0;
        for (const record of view?.columns.values() || []) {
          if (record.status === "Responding") running++;
          paintActivity(record);
        }
        const tab = [...tabs.children].find(node => node.dataset.workspaceId === w.id);
        if (tab) {
          const badge = tab.querySelector(".count-badge");
          badge.hidden = !count; badge.textContent = String(count);
          tab.querySelector(".working-dot").hidden = !running;
          tab.title = [running ? `${running} working` : "", count ? `${count} completed chats to review` : "", "Double-click to rename"].filter(Boolean).join(" · ");
          tab.setAttribute("aria-label", w.title + (count ? `, ${count} completed chats to review` : "") + (running ? `, ${running} working` : ""));
        }
      }
      inboxCount.hidden = !total; inboxCount.textContent = String(total);
      inboxButton.setAttribute("aria-label", total ? `Inbox, ${total} completed chats to review` : "Inbox");
      document.title = total ? `(${total}) ChatGPT Deck` : "ChatGPT Deck";
      const current = workspace();
      const indexedColumns = new Map(current.columns.map((column, index) => [column.id, {column, index}]));
      for (const option of jump.options) {
        const entry = indexedColumns.get(option.value);
        if (!entry) continue;
        const {column, index} = entry;
        const record = views.get(current.id)?.columns.get(column.id);
        const suffix = record?.status === "Responding" ? " · Working" : column.activity.unread ? " · Done, unread" : "";
        option.textContent = `${index + 1}. ${column.title}${suffix}`;
      }
      renderInbox();
    }
    function paintActivity(record) {
      const activity = record.column.activity;
      const status = record.status;
      const labels = {Responding: "Working", Completed: "Done", Ready: "Ready", "Sign in": "Sign in", "Page loaded": "Loading", Loading: "Loading", "Check panel": "Check chat", "Waiting to load": activity.completed ? "Done" : "Not loaded"};
      record.activityLabel.textContent = labels[status] || "Ready";
      record.activityIndicator.dataset.state = status === "Waiting to load" && activity.completed ? "Completed" : status;
      record.activityIndicator.setAttribute("aria-label", `Chat status: ${record.activityLabel.textContent}${activity.unread ? ", unread completion" : ""}`);
      record.activityIndicator.title = activity.unread ? "Completed response to review. Click the chat title or interact with the chat to mark it read." : `Chat status: ${record.activityLabel.textContent}`;
      record.unreadBadge.hidden = !activity.unread;
    }
    function closeMenu() { if (menu) { menu.anchor.setAttribute("aria-expanded", "false"); menu.node.remove(); menu = null; } }
    function showMenu(anchor, items) {
      if (menu?.anchor === anchor) { closeMenu(); return; }
      closeMenu();
      const node = el("div", {class: "popover-menu", role: "menu", "aria-label": anchor.getAttribute("aria-label") || "Options"});
      for (const item of items) {
        if (item.separator) node.append(el("div", {class: "menu-separator", role: "separator"}));
        node.append(button(item.label, () => { closeMenu(); item.action(); }, {role: "menuitem", class: item.danger ? "danger" : "", disabled: item.disabled}));
      }
      root.append(node); menu = {node, anchor}; anchor.setAttribute("aria-expanded", "true");
      const rect = anchor.getBoundingClientRect();
      node.style.left = `${Math.max(5, Math.min(innerWidth - node.offsetWidth - 5, rect.right - node.offsetWidth))}px`;
      node.style.top = `${Math.max(4, Math.min(innerHeight - node.offsetHeight - 5, rect.bottom + 4))}px`;
      node.querySelector("button:not(:disabled)")?.focus();
    }
    function closeModal() { if (modal) { const focus = modal.returnFocus; modal.cleanup?.(); modal.backdrop.remove(); modal = null; focus?.focus(); } }
    function showModal(title) {
      closeMenu();
      closeModal();
      const returnFocus = root.activeElement;
      const backdrop = el("div", {class: "modal-backdrop"});
      const box = el("div", {class: "modal", role: "dialog", "aria-modal": "true", "aria-labelledby": "chatdeck-dialog-title", tabindex: "-1"});
      box.append(el("div", {class: "modal-heading"}, [el("h2", {id: "chatdeck-dialog-title", text: title}), iconButton("close", "Close dialog", closeModal)]));
      backdrop.append(box);
      backdrop.addEventListener("click", event => { if (event.target === backdrop) closeModal(); });
      root.append(backdrop);
      modal = {backdrop, box, returnFocus};
      requestAnimationFrame(() => box.querySelector("input, button")?.focus());
      return box;
    }
    function confirmAction(title, text, label, fn) {
      const box = showModal(title);
      box.append(el("p", {class: "muted", text}), el("div", {class: "modal-actions"}, [button("Cancel", closeModal), button(label, () => { closeModal(); fn(); }, {class: "danger"})]));
    }
    function field(label, input, help) {
      return el("label", {class: "field"}, [el("span", {text: label}), input, ...(help ? [el("p", {class: "help", text: help})] : [])]);
    }
    function updateChrome() {
      tabs.replaceChildren();
      state.workspaces.forEach(w => {
        const node = el("button", {type: "button", class: "tab", role: "tab", "aria-selected": String(w.id === state.activeWorkspaceId), onclick: () => switchWorkspace(w.id)}, [el("span", {class: "tab-name", text: w.title}), el("span", {class: "working-dot", hidden: true, "aria-hidden": "true"}), el("span", {class: "count-badge", hidden: true, "aria-hidden": "true"})]);
        node.dataset.workspaceId = w.id;
        node.addEventListener("dblclick", () => openLayout());
        tabs.append(node);
      });
      const current = workspace();
      jump.replaceChildren(el("option", {value: "", text: "Jump to column"}));
      current.columns.forEach((column, i) => jump.append(el("option", {value: column.id, text: `${i + 1}. ${column.title}`})));
      refreshActivity();
    }
    function getView(w = workspace()) {
      if (views.has(w.id)) return views.get(w.id);
      const deck = el("div", {class: "deck", role: "tabpanel", "aria-label": w.title});
      const view = {deck, columns: new Map(), observer: null};
      view.observer = new IntersectionObserver(entries => {
        for (const entry of entries) {
          if (entry.isIntersecting && !deck.hidden) {
            const record = view.columns.get(entry.target.dataset.columnId);
            if (record && !record.frame) loadColumn(record);
          }
        }
      }, {root: deck, rootMargin: "0px 300px", threshold: 0.01});
      deck.addEventListener("wheel", event => {
        if (event.shiftKey && event.deltaY && !event.deltaX) { event.preventDefault(); deck.scrollLeft += event.deltaY; }
      }, {passive: false});
      deck.append(button("", () => editColumn(), {class: "add-card", "aria-label": "Add another column"}));
      deck.lastChild.append(el("span", {class: "add-symbol", text: "+", "aria-hidden": "true"}), el("span", {class: "add-label", text: "Add column"}));
      panes.append(deck);
      views.set(w.id, view);
      w.columns.forEach(column => makeColumn(w, column, view));
      return view;
    }
    function updateColumn(record) {
      const column = record.column;
      record.card.style.width = `${column.width}px`;
      record.card.style.setProperty("--accent", column.color);
      record.card.style.setProperty("--surface", M.surface(column.color, column.tint));
      record.name.textContent = column.title;
      record.titleButton.title = `Edit ${column.title}`;
      record.options.title = `Options for ${column.title}`;
      record.options.setAttribute("aria-label", record.options.title);
      record.resize.setAttribute("aria-valuenow", String(Math.round(column.width)));
      record.resize.setAttribute("aria-label", `Resize ${column.title}`);
      paintActivity(record);
      if (record.frame) {
        record.frame.title = column.title;
        sendAppearance(record);
      }
    }
    function sendAppearance(record) {
      record.frame?.contentWindow?.postMessage({type: "chatdeck:appearance", surface: M.surface(record.column.color, record.column.tint)}, ORIGIN);
    }
    function reorder(w, id, newIndex) {
      const oldIndex = w.columns.findIndex(c => c.id === id);
      if (oldIndex < 0) return;
      const [column] = w.columns.splice(oldIndex, 1);
      w.columns.splice(M.clamp(newIndex, 0, w.columns.length), 0, column);
      const view = views.get(w.id);
      // CSS order preserves each iframe, including its draft and running response.
      w.columns.forEach((c, i) => view.columns.get(c.id).card.style.order = String(i));
      updateChrome(); save();
    }
    function makeColumn(w, column, view) {
      const card = el("section", {class: "column", "aria-label": column.title});
      card.dataset.columnId = column.id;
      card.style.order = String(w.columns.indexOf(column));
      const name = el("span", {text: column.title});
      const titleButton = el("button", {type: "button", class: "column-title", onclick: () => markRead(column), ondblclick: () => editColumn(column)}, [name]);
      titleButton.draggable = true;
      titleButton.addEventListener("dragstart", event => { dragId = column.id; event.dataTransfer.setData("text/plain", column.id); event.dataTransfer.effectAllowed = "move"; });
      titleButton.addEventListener("dragend", () => { dragId = null; });
      card.addEventListener("dragover", event => { if (dragId) { event.preventDefault(); event.dataTransfer.dropEffect = "move"; } });
      card.addEventListener("drop", event => {
        if (dragId) { event.preventDefault(); reorder(w, dragId, w.columns.findIndex(c => c.id === column.id)); dragId = null; }
      });
      const options = button("⋯", event => showMenu(event.currentTarget, [
        {label: "Column settings", action: () => editColumn(column)},
        {label: "Choose conversation", action: () => editColumn(column, true)},
        {label: "Rename ChatGPT chat", action: () => requestRename(record)},
        {label: focusedId === column.id ? "Restore columns" : "Expand column", action: () => toggleFocus(column.id)},
        {label: "Open in regular tab", action: () => window.open(column.url, "_blank", "noopener")},
        {label: "Mark as read", disabled: !column.activity.unread, action: () => markRead(column)},
        {label: "Move left", separator: true, disabled: w.columns.indexOf(column) === 0, action: () => { reorder(w, column.id, w.columns.indexOf(column) - 1); goTo(column.id); }},
        {label: "Move right", disabled: w.columns.indexOf(column) === w.columns.length - 1, action: () => { reorder(w, column.id, w.columns.indexOf(column) + 1); goTo(column.id); }},
        {label: "Remove column", separator: true, danger: true, action: () => removeColumn(w, column)}
      ]), {class: "ellipsis", "aria-haspopup": "menu"});
      const activityLabel = el("span");
      const unreadBadge = el("span", {class: "count-badge", text: "1", hidden: true, "aria-hidden": "true"});
      const activityIndicator = el("span", {class: "column-activity"}, [el("span", {class: "activity-dot", "aria-hidden": "true"}), activityLabel, unreadBadge]);
      const header = el("div", {class: "column-header"}, [titleButton, activityIndicator, options]);
      const placeholder = el("div", {class: "placeholder"}, [button("Load chat", () => loadColumn(record))]);
      const notice = el("div", {class: "panel-notice", hidden: true});
      const body = el("div", {class: "panel-body"}, [notice, placeholder]);
      const resize = el("div", {class: "resize", role: "slider", tabindex: "0", "aria-valuemin": "320", "aria-valuemax": "1000", "aria-orientation": "horizontal"});
      const record = {card, column, view, name, titleButton, activityIndicator, activityLabel, unreadBadge, body, placeholder, notice, status: "Waiting to load", resize, options, frame: null, timeout: null};
      resize.addEventListener("pointerdown", event => {
        if (focusedId || event.button !== 0) return;
        event.preventDefault();
        const initialX = event.clientX, initialWidth = column.width;
        resize.setPointerCapture(event.pointerId);
        // An iframe otherwise consumes pointer movement during a resize.
        const frames = [...root.querySelectorAll("iframe")];
        frames.forEach(f => f.style.pointerEvents = "none");
        const move = e => { column.width = M.clamp(initialWidth + e.clientX - initialX, 320, 1000); updateColumn(record); };
        const finish = () => { resize.removeEventListener("pointermove", move); resize.removeEventListener("pointerup", finish); resize.removeEventListener("pointercancel", finish); frames.forEach(f => f.style.pointerEvents = ""); save(); };
        resize.addEventListener("pointermove", move);
        resize.addEventListener("pointerup", finish, {once: true});
        resize.addEventListener("pointercancel", finish, {once: true});
      });
      resize.addEventListener("keydown", event => {
        if (!["ArrowLeft", "ArrowRight"].includes(event.key) || focusedId) return;
        event.preventDefault(); column.width = M.clamp(column.width + (event.key === "ArrowRight" ? 20 : -20), 320, 1000); updateColumn(record); save();
      });
      card.append(header, body, resize);
      view.columns.set(column.id, record);
      view.deck.append(card);
      updateColumn(record);
      view.observer.observe(card);
      return record;
    }
    function removeColumn(w, column) {
      confirmAction("Remove this column?", "The conversation stays in ChatGPT history. This panel closes, and any unsent draft is lost.", "Remove column", () => {
        if (focusedId) toggleFocus(focusedId);
        const view = views.get(w.id); const record = view.columns.get(column.id);
        view.observer.unobserve(record.card); clearTimeout(record.timeout); record.card.remove(); view.columns.delete(column.id);
        w.columns.splice(w.columns.indexOf(column), 1); updateChrome(); save();
      });
    }
    function requestRename(record) {
      loadColumn(record);
      if (["Loading", "Waiting to load"].includes(record.status)) record.pendingRename = true;
      else record.frame.contentWindow.postMessage({type: "chatdeck:rename"}, ORIGIN);
    }
    function showPanelHelp(record, text) {
      record.notice.hidden = false;
      record.notice.replaceChildren(el("div", {text}), button("Open in tab", () => window.open(record.column.url, "_blank", "noopener")), button("Reload panel", () => {
        record.notice.hidden = true;
        record.status = "Loading";
        refreshActivity();
        record.frame.src = frameURL(record.column);
      }));
    }
    function frameURL(column) {
      const url = new URL(M.normalizeURL(column.url));
      url.searchParams.set("chatdeck_panel", column.id);
      return url.href;
    }
    function loadColumn(record) {
      if (record.frame) return;
      const frame = el("iframe", {title: record.column.title, name: `chatdeck-column-${record.column.id}`, allow: "clipboard-read; clipboard-write; microphone; camera; fullscreen", referrerpolicy: "same-origin"});
      record.frame = frame;
      frame.src = frameURL(record.column);
      frame.addEventListener("load", () => sendAppearance(record));
      record.placeholder.remove();
      record.body.append(frame);
      record.status = "Loading";
      record.timeout = setTimeout(() => {
        if (record.status === "Loading") { record.status = "Check panel"; refreshActivity(); showPanelHelp(record, "This chat has not reported ready. Sign in through a regular ChatGPT tab, then reload this panel."); }
      }, 20000);
      updateChrome();
    }
    function goTo(id) {
      if (!id) return;
      if (focusedId && focusedId !== id) toggleFocus(focusedId);
      const view = getView();
      const record = view.columns.get(id);
      if (record) { view.deck.scrollTo({left: Math.max(0, record.card.offsetLeft), behavior: "smooth"}); loadColumn(record); markRead(record.column); record.titleButton.focus({preventScroll: true}); }
    }
    function scrollDeck(direction) { const deck = getView().deck; deck.scrollBy({left: direction * Math.max(350, deck.clientWidth * .7), behavior: "smooth"}); }
    function toggleFocus(id) {
      const view = getView();
      if (focusedId) {
        const previous = view.columns.get(focusedId);
        previous?.card.classList.remove("is-focused");
        view.deck.classList.remove("focused"); focusedId = null; view.deck.scrollLeft = preFocusScroll;
      } else {
        const record = view.columns.get(id); if (!record) return;
        preFocusScroll = view.deck.scrollLeft; focusedId = id;
        record.card.classList.add("is-focused"); view.deck.classList.add("focused");
        view.deck.scrollLeft = 0; loadColumn(record);
      }
    }
    function switchWorkspace(id) {
      closeMenu();
      if (focusedId) toggleFocus(focusedId);
      state.activeWorkspaceId = id;
      for (const [key, view] of views) view.deck.hidden = key !== id;
      getView().deck.hidden = false;
      updateChrome(); save();
    }
    function addWorkspace() {
      const box = showModal("New workspace");
      const input = el("input", {type: "text", value: "", placeholder: "For example, Client work", maxlength: "100", required: true});
      const form = el("form");
      form.append(field("Workspace title", input), el("div", {class: "modal-actions"}, [button("Cancel", closeModal), el("button", {type: "submit", class: "primary", text: "Create workspace"})]));
      form.addEventListener("submit", event => { event.preventDefault(); const w = M.newWorkspace(input.value.trim() || "Workspace"); state.workspaces.push(w); closeModal(); switchWorkspace(w.id); });
      box.append(form); requestAnimationFrame(() => input.focus());
    }
    function availableChats() {
      const found = new Map();
      const read = doc => globalThis.DeckPage.readChats(doc).forEach(chat => { found.set(chat.url, chat); recentChats.set(chat.url, chat); });
      read(document);
      for (const view of views.values()) for (const record of view.columns.values()) {
        try { if (record.frame?.contentDocument) read(record.frame.contentDocument); } catch { /* Auth pages can be cross-origin. */ }
      }
      recentChats.forEach((chat, url) => { if (!found.has(url)) found.set(url, chat); });
      for (const w of state.workspaces) for (const column of w.columns) {
        if (/\/c\/[^/]+/.test(new URL(column.url).pathname) && !found.has(column.url)) found.set(column.url, {url: column.url, title: column.title});
      }
      return [...found.values()];
    }
    function editColumn(existing, chooseExisting = false) {
      const w = workspace();
      const column = existing || M.newColumn(`Chat ${w.columns.length + 1}`, M.COLORS[w.columns.length % M.COLORS.length]);
      const box = showModal(existing ? "Column settings" : "Add a column");
      const form = el("form");
      const nameInput = el("input", {type: "text", value: column.title, maxlength: "100", required: true});
      const urlInput = el("input", {type: "url", value: column.url, required: true});
      let nameEdited = !!existing;
      nameInput.addEventListener("input", () => { nameEdited = true; });
      const search = el("input", {type: "search", placeholder: "Search your chats", "aria-label": "Search your chats", autocomplete: "off"});
      const chatList = el("div", {class: "chat-list", "aria-label": "Available conversations"});
      const picker = el("div", {class: "chat-picker"}, [search, chatList]);
      let existingMode = !existing || chooseExisting || new URL(column.url).pathname !== "/";
      let previousListKey = "";
      const newMode = button("New chat", () => setMode(false));
      const existingModeButton = button("Existing chat", () => setMode(true));
      const modes = el("div", {class: "conversation-mode", role: "group", "aria-label": "Conversation source"}, [existingModeButton, newMode]);
      const linkDetails = el("details", {class: "link-details"}, [el("summary", {text: "Paste a conversation link"}), field("ChatGPT conversation address", urlInput)]);
      function refreshChats() {
        const query = search.value.trim().toLocaleLowerCase();
        const matches = availableChats().filter(chat => chat.title.toLocaleLowerCase().includes(query));
        const key = JSON.stringify([urlInput.value, matches]);
        if (key === previousListKey) return;
        previousListKey = key;
        chatList.replaceChildren();
        for (const chat of matches) {
          const choice = button(chat.title, () => {
            urlInput.value = chat.url;
            if (!nameEdited) nameInput.value = chat.title.slice(0, 100);
            previousListKey = ""; refreshChats();
          }, {class: "chat-choice", "aria-pressed": String(chat.url === urlInput.value), title: chat.title});
          chatList.append(choice);
        }
        if (!matches.length) chatList.append(el("p", {class: "chat-empty", text: query ? "No matching chats. Paste a conversation link below." : "Your recent chats will appear here when ChatGPT loads its history. You can also paste a link below."}));
      }
      function setMode(value) {
        existingMode = value; picker.hidden = !value; linkDetails.hidden = !value;
        existingModeButton.setAttribute("aria-pressed", String(value)); newMode.setAttribute("aria-pressed", String(!value));
        if (!value) { urlInput.value = ORIGIN + "/"; if (!nameEdited) nameInput.value = existing ? column.title : `Chat ${w.columns.length + 1}`; }
        else { globalThis.DeckPage.openHistory(document); refreshChats(); }
      }
      search.addEventListener("input", refreshChats);
      urlInput.addEventListener("input", () => { previousListKey = ""; refreshChats(); });
      setMode(existingMode);
      // History stays in the signed-in page. Only its chat labels and links are listed here.
      const historyObserver = new MutationObserver(() => {
        if (existingMode) refreshChats();
      });
      historyObserver.observe(document.body, {childList: true, subtree: true});
      const historyTimer = setInterval(() => { if (existingMode) refreshChats(); }, 2000);
      modal.cleanup = () => { historyObserver.disconnect(); clearInterval(historyTimer); };
      const colorInput = el("input", {type: "color", value: column.color, "aria-label": "Custom column color"});
      let color = column.color;
      const colors = el("div", {class: "colors"});
      const swatches = M.COLORS.map(value => {
        const node = button("", () => { color = value; colorInput.value = value; markColors(); }, {class: "swatch", "aria-label": `Color ${value}`});
        node.style.background = value;
        node.dataset.color = value;
        colors.append(node); return node;
      });
      const markColors = () => swatches.forEach(node => node.setAttribute("aria-pressed", String(node.dataset.color === color)));
      markColors();
      colorInput.addEventListener("input", () => { color = colorInput.value; markColors(); });
      colors.append(colorInput);
      const tintInput = el("input", {type: "range", min: "0", max: "25", value: column.tint, "aria-label": "Background tint strength"});
      const tintLabel = el("span", {text: `Background tint · ${column.tint}%`});
      tintInput.addEventListener("input", () => { tintLabel.textContent = `Background tint · ${tintInput.value}%`; });
      const widthInput = el("input", {type: "number", min: "320", max: "1000", value: Math.round(column.width), required: true});
      const error = el("p", {class: "form-error", role: "alert"});
      form.append(modes, picker, linkDetails, field("Column title", nameInput), field("Column color", colors), el("label", {class: "field"}, [tintLabel, tintInput]), field("Width in pixels", widthInput), error);
      if (existing) {
        const row = el("div", {class: "modal-row"}, [el("span", {class: "help", text: "Column position"}), button("Move left", () => { reorder(w, column.id, w.columns.indexOf(column) - 1); goTo(column.id); }), button("Move right", () => { reorder(w, column.id, w.columns.indexOf(column) + 1); goTo(column.id); })]);
        form.append(row);
      }
      const actions = el("div", {class: "modal-actions"});
      if (existing) actions.append(button("Remove", () => removeColumn(w, column), {class: "danger"}));
      actions.append(el("div", {class: "spacer"}), button("Cancel", closeModal), el("button", {type: "submit", class: "primary", text: existing ? "Save changes" : "Add column"}));
      form.append(actions);
      form.addEventListener("submit", event => {
        event.preventDefault();
        let url;
        try { url = M.normalizeURL(urlInput.value); } catch (e) { error.textContent = e.message; return; }
        if (existingMode && new URL(url).pathname === "/") { error.textContent = "Choose a chat, paste a conversation link, or select New chat."; return; }
        const changedURL = column.url !== url;
        const apply = () => {
          Object.assign(column, {title: nameInput.value.trim() || "Chat", url, color, tint: Number(tintInput.value), width: M.clamp(widthInput.value, 320, 1000)});
          const view = getView();
          if (!existing) { w.columns.push(column); makeColumn(w, column, view); }
          const record = view.columns.get(column.id);
          record.card.setAttribute("aria-label", column.title);
          updateColumn(record);
          if (changedURL) {
            column.activity = M.normalizeActivity();
            if (record.frame) { record.status = "Loading"; record.notice.hidden = true; record.frame.src = frameURL(column); }
          }
          closeModal(); updateChrome(); save(); if (!existing) goTo(column.id);
        };
        if (existing && changedURL) confirmAction("Open a different conversation?", "This panel will reload. Any unsent draft in this panel is lost.", "Open conversation", apply);
        else apply();
      });
      box.append(form); requestAnimationFrame(() => { if (chooseExisting || !existing) search.focus(); else { nameInput.focus(); nameInput.select(); } });
    }
    async function exportLayout(raw = false) {
      let data = state;
      if (raw) { try { data = (await chrome.storage.local.get("chatdeck")).chatdeck || state; } catch { notify("The saved layout could not be read."); return; } }
      const blob = new Blob([JSON.stringify(data, null, 2)], {type: "application/json"});
      const href = URL.createObjectURL(blob);
      const link = el("a", {href, download: `ChatGPT-Deck-layout-${new Date().toISOString().slice(0, 10)}.json`});
      root.append(link); link.click(); link.remove(); setTimeout(() => URL.revokeObjectURL(href), 30000);
    }
    function openLayout() {
      const w = workspace();
      const box = showModal("Layout settings");
      const name = el("input", {type: "text", value: w.title, maxlength: "100", required: true});
      const form = el("form");
      form.append(field("Current workspace title", name), el("div", {class: "modal-actions"}, [el("button", {type: "submit", class: "primary", text: "Save title"})]));
      form.addEventListener("submit", event => { event.preventDefault(); w.title = name.value.trim() || "Workspace"; getView().deck.setAttribute("aria-label", w.title); updateChrome(); save(); closeModal(); });
      box.append(form);
      box.append(el("div", {class: "modal-row"}, [el("span", {class: "help", text: "Back up titles, colors, widths, chat links, unread completions, and notepad. Messages stay in ChatGPT."}), button("Export layout", () => exportLayout(!!loadError))]));
      const input = el("input", {type: "file", accept: ".json,application/json", hidden: true});
      input.addEventListener("change", async () => {
        const file = input.files[0]; if (!file) return;
        let next;
        try { next = M.normalizeState(JSON.parse(await file.text())); }
        catch (error) { notify(error.message || "This backup could not be opened."); return; }
        confirmAction("Restore this layout?", "This replaces the deck layout and closes its current panels. Unsent drafts in those panels are lost.", "Restore layout", () => {
          for (const view of views.values()) { view.observer.disconnect(); for (const record of view.columns.values()) clearTimeout(record.timeout); view.deck.remove(); }
          views.clear(); focusedId = null; state = next; notesInput.value = state.notes; notesStatus.textContent = "Saved on this device"; loadError = ""; switchWorkspace(state.activeWorkspaceId); notify("Layout restored.");
        });
      });
      box.append(input, el("div", {class: "modal-row"}, [el("span", {class: "help", text: "Restore a previously exported layout."}), button("Import layout", () => input.click())]));
      box.append(el("div", {class: "modal-row"}, [el("span", {class: "help", text: "Remove this workspace and its columns."}), button("Remove workspace", () => confirmAction("Remove this workspace?", "Its panels close and unsent drafts are lost. Conversations remain in ChatGPT history.", "Remove workspace", () => {
        if (focusedId) toggleFocus(focusedId);
        const view = views.get(w.id);
        view?.observer.disconnect(); view?.columns.forEach(record => clearTimeout(record.timeout)); view?.deck.remove(); views.delete(w.id);
        state.workspaces.splice(state.workspaces.indexOf(w), 1); switchWorkspace(state.workspaces[0].id);
      }), {class: "danger", disabled: state.workspaces.length === 1})]));
      if (loadError) box.append(el("p", {class: "form-error", text: loadError}), button("Reset saved layout", () => confirmAction("Reset the saved layout?", "Export a backup first if you need to recover your existing layout.", "Reset layout", () => { loadError = ""; save(); notify("Layout reset."); }), {class: "danger"}));
    }
    window.addEventListener("message", event => {
      if (event.origin !== ORIGIN || !event.data || typeof event.data !== "object") return;
      let record;
      for (const view of views.values()) {
        record = [...view.columns.values()].find(c => c.frame && c.frame.contentWindow === event.source);
        if (record) break;
      }
      if (!record) return;
      if (event.data.type === "chatdeck:read") {
        if (!record.view.deck.hidden && !record.card.hidden && document.visibilityState === "visible" && !modal && !openPanel) markRead(record.column);
        return;
      }
      if (event.data.type === "chatdeck:request-appearance") { sendAppearance(record); return; }
      if (event.data.type === "chatdeck:rename-result") {
        if (!event.data.success) notify("ChatGPT’s rename control was not found. Use Open in regular tab from the column menu to rename this chat.");
        return;
      }
      if (event.data.type !== "chatdeck:panel" || !["Responding", "Completed", "Ready", "Sign in", "Page loaded"].includes(event.data.status)) return;
      let url;
      try { url = M.normalizeURL(event.data.url); } catch { return; }
      clearTimeout(record.timeout);
      const activity = M.observeActivity(record.column.activity, {...event.data, url});
      let changed = JSON.stringify(activity) !== JSON.stringify(record.column.activity);
      record.column.activity = activity;
      record.status = event.data.status;
      record.card.dataset.status = event.data.status;
      if (typeof event.data.title === "string" && event.data.title.trim() && /\/c\/[^/]+/.test(new URL(url).pathname)) recentChats.set(url, {url, title: event.data.title.slice(0, 160)});
      if (record.pendingRename) { record.pendingRename = false; record.frame.contentWindow.postMessage({type: "chatdeck:rename"}, ORIGIN); }
      if (event.data.status === "Sign in") showPanelHelp(record, "Sign in through a regular ChatGPT tab, then reload this panel.");
      else record.notice.hidden = true;
      if (record.column.url !== url) { record.column.url = url; changed = true; }
      refreshActivity();
      if (changed) save();
    });
    root.addEventListener("pointerdown", event => { if (menu && !menu.node.contains(event.target) && !menu.anchor.contains(event.target)) closeMenu(); });
    root.addEventListener("keydown", event => {
      if (event.key === "Escape") { if (menu) { const anchor = menu.anchor; closeMenu(); anchor.focus(); } else if (modal) closeModal(); else if (openPanel) closeSidePanel(); else if (focusedId) toggleFocus(focusedId); }
      if (menu && ["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) {
        event.preventDefault();
        const items = [...menu.node.querySelectorAll('button:not(:disabled)')];
        const current = items.indexOf(root.activeElement);
        const next = event.key === "Home" ? 0 : event.key === "End" ? items.length - 1 : (current + (event.key === "ArrowDown" ? 1 : -1) + items.length) % items.length;
        items[next]?.focus();
      }
      if (modal && event.key === "Tab") {
        const items = [...modal.box.querySelectorAll('button:not(:disabled), input:not([hidden]), select, [tabindex="0"]')].filter(n => !n.hidden);
        const first = items[0], last = items[items.length - 1];
        if (event.shiftKey && root.activeElement === first) { event.preventDefault(); last?.focus(); }
        else if (!event.shiftKey && root.activeElement === last) { event.preventDefault(); first?.focus(); }
      }
      if (!modal && event.altKey && ["ArrowLeft", "ArrowRight"].includes(event.key)) { event.preventDefault(); scrollDeck(event.key === "ArrowRight" ? 1 : -1); }
    });
    getView(); updateChrome();
    if (loadError) notify(loadError);
    else save();
  }
})();
