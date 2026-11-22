/* Only the action button opens a deck. Ordinary ChatGPT tabs stay ordinary. */
chrome.action.onClicked.addListener(async () => {
  try {
    const candidates = await chrome.tabs.query({url: "https://chatgpt.com/*"});
    const deck = candidates.find(tab => new URL(tab.url).searchParams.get("chatdeck") === "1");
    if (deck) {
      await chrome.tabs.update(deck.id, {active: true});
      await chrome.windows.update(deck.windowId, {focused: true});
    } else {
      await chrome.tabs.create({url: "https://chatgpt.com/?chatdeck=1"});
    }
  } catch (error) {
    console.error("Could not open ChatGPT Deck", error);
  }
});
