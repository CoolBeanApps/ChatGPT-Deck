(function () {
  "use strict";
  const ORIGIN = "https://chatgpt.com";
  const M = globalThis.DeckModel;
  const protectedContent = '[role="dialog"], dialog, article, [data-message-author-role], [data-testid^="conversation-turn-"]';
  const sidebarSelector = '#stage-slideover-sidebar, #stage-sidebar, [data-testid="sidebar"], nav[aria-label="Chat history"]';

  function readChats(doc) {
    const found = new Map();
    const sidebars = [...doc.querySelectorAll(sidebarSelector)];
    const sources = sidebars.length ? sidebars : [doc];
    for (const source of sources) {
      for (const link of source.querySelectorAll('a[href*="/c/"]')) {
        // Only conversation labels are read. Message bodies are excluded.
        if (link.closest(protectedContent)) continue;
        let url;
        try { url = M.normalizeURL(new URL(link.getAttribute("href"), ORIGIN).href); } catch { continue; }
        if (!/\/c\/[^/]+/.test(new URL(url).pathname)) continue;
        const copy = link.cloneNode(true);
        copy.querySelectorAll('button, svg, [role="button"], [aria-hidden="true"]').forEach(n => n.remove());
        const name = (link.getAttribute("data-title") || copy.textContent || link.getAttribute("title") || "Conversation").replace(/\s+/g, " ").trim().slice(0, 160);
        if (name && !found.has(url)) found.set(url, {url, title: name});
      }
    }
    return [...found.values()];
  }

  function openHistory(doc) {
    if (readChats(doc).length) return;
    const toggle = doc.querySelector('button[data-testid="open-sidebar-button"], button[data-testid="sidebar-button"], button[aria-label="Open sidebar"], button[aria-label="Toggle sidebar"]');
    if (toggle && toggle.getAttribute("aria-expanded") !== "true") toggle.click();
  }

  function startPanel() {
    document.documentElement.dataset.chatdeckPanel = "true";
    const style = document.createElement("style");
    style.id = "chatdeck-panel-style";
    document.documentElement.append(style);
    let surface = "#000000";
    const paint = () => {
      document.documentElement.classList.add("dark");
      style.textContent = `
        :root, .dark { color-scheme: dark; --main-surface-primary: ${surface} !important; --main-surface-secondary: ${surface} !important; --main-surface-tertiary: ${surface} !important; --sidebar-surface-primary: ${surface} !important; --bg-primary: ${surface} !important; --bg-secondary: ${surface} !important; --bg-elevated-secondary: ${surface} !important; --sidebar-width: 0px !important; --sidebar-section-width: 0px !important; }
        html, body { margin: 0 !important; padding: 0 !important; min-width: 0 !important; width: 100% !important; background: ${surface} !important; }
        body, #__next, #root, main, #thread, [role="main"], [data-testid="conversation-panel"], .bg-token-main-surface-primary, .bg-token-main-surface-secondary { background-color: ${surface} !important; }
        body, #__next, #root, #thread, [data-testid="conversation-panel"] { border: 0 !important; border-radius: 0 !important; box-shadow: none !important; }
        [data-chatdeck-native-chrome], ${sidebarSelector}, [data-chatdeck-native-sidebar], [data-testid="summary-panel"], [data-testid="conversation-summary"], aside[aria-label="Summary"] { display: none !important; }
        main { margin-left: 0 !important; margin-right: 0 !important; border-radius: 0 !important; min-width: 0 !important; }
        [class*="--sidebar-width"] { --sidebar-width: 0px !important; --sidebar-section-width: 0px !important; }
      `;
    };
    function trimChrome() {
      const headers = document.querySelectorAll('header, [role="banner"], #page-header, #conversation-header, #chat-header, [data-testid="conversation-header"], [data-testid="chat-header"]');
      for (const node of headers) {
        if (!node.closest(protectedContent) && !node.querySelector('#prompt-textarea, [data-message-author-role]')) node.dataset.chatdeckNativeChrome = "true";
      }
      const controls = document.querySelectorAll('[data-testid="sidebar-button"], [data-testid="open-sidebar-button"], [data-testid="new-chat-button"], [data-testid="share-chat-button"], [data-testid="conversation-options-button"], [data-testid="model-switcher-dropdown-button"], button[aria-label="Toggle sidebar"], button[aria-label="Open sidebar"], button[aria-label="Close sidebar"], button[aria-label="New chat"], a[aria-label="New chat"], button[aria-label="Share"], button[aria-label="Toggle summary"], button[aria-label="Open summary"], button[aria-label="Close summary"]');
      for (const node of controls) {
        if (node.closest(protectedContent)) continue;
        let row = node.closest('header, [role="banner"], [data-testid="conversation-header"], [data-testid="chat-header"]');
        // Some ChatGPT versions use plain divs for a toolbar. Collapse that row,
        // while leaving message controls, the composer, and dialogs alone.
        if (!row) {
          let parent = node.parentElement;
          for (let depth = 0; parent && depth < 3; depth++, parent = parent.parentElement) {
            if (parent.matches('main, body, [role="main"]') || parent.closest(protectedContent) || parent.querySelector('#prompt-textarea, article, [data-message-author-role]')) break;
            const rect = parent.getBoundingClientRect();
            if (rect.height > 0 && rect.height < 130 && rect.width > 180 && parent.querySelectorAll('button, a').length > 1) row = parent;
          }
        }
        (row || node).dataset.chatdeckNativeChrome = "true";
      }
      for (const node of document.querySelectorAll(sidebarSelector)) {
        const aside = node.closest("aside");
        if (aside && !aside.closest(protectedContent)) aside.dataset.chatdeckNativeSidebar = "true";
      }
    }
    paint(); trimChrome();
    let pendingTrim = false;
    const observer = new MutationObserver(() => {
      report();
      if (!pendingTrim) { pendingTrim = true; requestAnimationFrame(() => { pendingTrim = false; trimChrome(); }); }
    });
    observer.observe(document.body, {childList: true, subtree: true, attributes: true, attributeFilter: ["data-is-streaming", "data-testid", "aria-label", "data-message-id"]});

    let renameBusy = false;
    function renameConversation() {
      if (renameBusy) return;
      renameBusy = true;
      const done = success => {
        renameBusy = false;
        window.parent.postMessage({type: "chatdeck:rename-result", success}, ORIGIN);
      };
      const isRename = node => /^rename(?:\s+chat|\s+conversation)?(?:\.{3}|…)?$/i.test((node.textContent || node.getAttribute("aria-label") || "").trim());
      let control = document.querySelector('[data-testid="conversation-options-button"], #conversation-header-more-actions, #chat-header-more-actions, button[aria-label="Open conversation options"], button[aria-label="Conversation options"]');
      if (!control) {
        const path = new URL(location.href).pathname;
        const current = [...document.querySelectorAll('a[href*="/c/"]')].find(a => { try { return new URL(a.href).pathname === path; } catch { return false; } });
        control = current?.querySelector('button[aria-haspopup="menu"], button[data-testid*="options"]') || current?.parentElement.querySelector('button[data-testid*="options"]');
      }
      if (!control) { done(false); return; }
      control.click();
      let attempts = 0;
      const findRename = () => {
        const item = [...document.querySelectorAll('[role="menuitem"], [data-radix-menu-content] button')].find(isRename);
        if (item) { item.click(); done(true); }
        else if (++attempts < 20) setTimeout(findRename, 100);
        else done(false);
      };
      setTimeout(findRename, 0);
    }
    window.addEventListener("message", event => {
      if (event.source !== window.parent || event.origin !== ORIGIN) return;
      if (event.data?.type === "chatdeck:appearance" && /^#[0-9a-f]{6}$/i.test(event.data.surface)) { surface = event.data.surface; paint(); }
      if (event.data?.type === "chatdeck:rename") renameConversation();
    });
    let previous = "";
    const report = () => {
      let url;
      try { url = M.normalizeURL(location.href); } catch { return; }
      // Hidden workspaces have no layout rectangles, but their responses still run.
      const running = [...document.querySelectorAll('[data-testid="stop-button"], button[aria-label="Stop streaming"], button[aria-label="Stop generating"], [data-is-streaming="true"], .result-streaming')].some(node => !node.hidden && getComputedStyle(node).display !== "none" && getComputedStyle(node).visibility !== "hidden");
      const composer = !!document.querySelector('#prompt-textarea, textarea[data-id], [data-testid="composer-input"]');
      const signIn = !composer && !!document.querySelector('a[href*="/auth/login"], button[data-testid="login-button"], [data-testid="welcome-login-button"]');
      // Only message roles and identifiers are inspected, never message text.
      const messages = [...document.querySelectorAll('[data-message-author-role]')];
      const last = messages.at(-1);
      const completed = last?.getAttribute("data-message-author-role") === "assistant";
      const status = running ? "Responding" : composer ? (completed ? "Completed" : "Ready") : signIn ? "Sign in" : "Page loaded";
      const turn = last?.closest('[data-testid^="conversation-turn-"]');
      const messageId = last?.getAttribute("data-message-id");
      const turnId = turn?.getAttribute("data-testid");
      // Stable IDs prevent history hydration or virtualization from creating notifications.
      const completionKey = completed ? (messageId ? `message:${messageId}` : turnId ? `turn:${turnId}` : `assistant:${messages.length}`) : "";
      const title = document.title.replace(/\s*[|\-]\s*ChatGPT\s*$/i, "").trim().slice(0, 160);
      const value = JSON.stringify({type: "chatdeck:panel", url, status, completionKey, title: title === "ChatGPT" ? "" : title});
      if (value !== previous) { window.parent.postMessage(JSON.parse(value), ORIGIN); previous = value; }
      if (!document.documentElement.classList.contains("dark")) document.documentElement.classList.add("dark");
    };
    const timer = setInterval(report, 1200);
    const reportRead = () => window.parent.postMessage({type: "chatdeck:read"}, ORIGIN);
    document.addEventListener("pointerdown", reportRead, {capture: true});
    document.addEventListener("keydown", reportRead, {capture: true});
    window.addEventListener("pagehide", () => { clearInterval(timer); observer.disconnect(); }, {once: true});
    report();
    window.parent.postMessage({type: "chatdeck:request-appearance"}, ORIGIN);
  }
  globalThis.DeckPage = {startPanel, readChats, openHistory};
})();
