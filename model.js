(function (root) {
  "use strict";
  const COLORS = ["#7b8a9c", "#7da8fa", "#ba93ed", "#74c6b3", "#dcad71", "#dc8ea4", "#b0bd73"];
  const uid = () => globalThis.crypto.randomUUID();
  const clamp = (value, min, max) => Math.max(min, Math.min(max, Number(value)));
  const title = (value, fallback) => typeof value === "string" && value.trim() ? value.trim().slice(0, 100) : fallback;
  function normalizeURL(value) {
    const url = new URL(value || "https://chatgpt.com/");
    if (url.protocol !== "https:" || url.hostname !== "chatgpt.com" || url.port || url.username || url.password) {
      throw new Error("Use a ChatGPT address beginning with https://chatgpt.com/.");
    }
    url.searchParams.delete("chatdeck");
    url.searchParams.delete("chatdeck_panel");
    url.hash = "";
    return url.href;
  }
  function newColumn(name = "New chat", color = COLORS[0]) {
    return {id: uid(), title: name, url: "https://chatgpt.com/", color, tint: 0, width: 420, activity: normalizeActivity()};
  }
  function normalizeActivity(value = {}) {
    return {
      conversation: typeof value?.conversation === "string" ? value.conversation.slice(0, 2048) : "",
      completionKey: typeof value?.completionKey === "string" ? value.completionKey.slice(0, 512) : "",
      unread: value?.unread === true,
      responding: value?.responding === true,
      completed: value?.completed === true
    };
  }
  function observeActivity(previous, report) {
    const activity = normalizeActivity(previous);
    const conversation = new URL(normalizeURL(report.url)).pathname;
    const sameConversation = activity.conversation === conversation;
    // A new chat acquiring its permanent URL during a response is still the same run.
    if (!sameConversation && !(activity.responding && report.status !== "Sign in")) {
      Object.assign(activity, normalizeActivity());
    }
    activity.conversation = conversation;
    if (report.status === "Responding") {
      activity.responding = true;
      activity.completed = false;
    } else if (report.status === "Completed") {
      const key = typeof report.completionKey === "string" ? report.completionKey.slice(0, 512) : "";
      const changedResponse = sameConversation && activity.completionKey && key && key !== activity.completionKey;
      // The first loaded historical answer establishes a baseline, not a notification.
      activity.unread = activity.unread || activity.responding || !!changedResponse;
      activity.completionKey = key;
      activity.responding = false;
      activity.completed = true;
    } else if (report.status === "Ready" || report.status === "Sign in") {
      activity.responding = false;
      activity.completed = false;
    }
    return activity;
  }
  function newWorkspace(name = "Workspace") {
    return {id: uid(), title: name, columns: []};
  }
  function defaultState() {
    const workspace = newWorkspace("My workspace");
    workspace.columns.push(newColumn("First chat", COLORS[1]), newColumn("Second chat", COLORS[3]));
    return {version: 1, appearanceVersion: 2, activeWorkspaceId: workspace.id, workspaces: [workspace], notes: ""};
  }
  function normalizeState(input) {
    if (!input || input.version !== 1 || !Array.isArray(input.workspaces) || !input.workspaces.length) {
      throw new Error("This is not a supported ChatGPT Deck backup.");
    }
    const ids = new Set();
    const uniqueId = value => {
      let id = typeof value === "string" && /^[a-zA-Z0-9_-]{1,100}$/.test(value) ? value : uid();
      if (ids.has(id)) id = uid();
      ids.add(id);
      return id;
    };
    const workspaces = input.workspaces.map((workspace, index) => {
      if (!workspace || !Array.isArray(workspace.columns)) throw new Error("A workspace in this backup is invalid.");
      return {
        id: uniqueId(workspace.id), title: title(workspace.title, `Workspace ${index + 1}`),
        columns: workspace.columns.map(column => {
          if (!column || typeof column !== "object") throw new Error("A column in this backup is invalid.");
          return {
            id: uniqueId(column.id), title: title(column.title, "Chat"), url: normalizeURL(column.url),
            color: /^#[0-9a-f]{6}$/i.test(column.color) ? column.color : COLORS[0],
            // The first release had a blue base. Upgrade that appearance to black once.
            tint: input.appearanceVersion === 2 && Number.isFinite(Number(column.tint)) ? clamp(column.tint, 0, 25) : 0,
            width: Number.isFinite(Number(column.width)) ? clamp(column.width, 320, 1000) : 420,
            activity: normalizeActivity(column.activity)
          };
        })
      };
    });
    const activeWorkspaceId = workspaces.some(w => w.id === input.activeWorkspaceId) ? input.activeWorkspaceId : workspaces[0].id;
    return {version: 1, appearanceVersion: 2, activeWorkspaceId, workspaces, notes: typeof input.notes === "string" ? input.notes : ""};
  }
  function surface(color, percent = 0) {
    const base = [0, 0, 0];
    const rgb = color.match(/[a-f0-9]{2}/gi).map(v => parseInt(v, 16));
    const strength = clamp(percent, 0, 25) / 100;
    return "#" + base.map((b, i) => Math.round(b * (1 - strength) + rgb[i] * strength).toString(16).padStart(2, "0")).join("");
  }
  const api = {COLORS, uid, clamp, normalizeURL, newColumn, newWorkspace, defaultState, normalizeState, normalizeActivity, observeActivity, surface};
  root.DeckModel = api;
  if (typeof module !== "undefined") module.exports = api;
})(globalThis);
