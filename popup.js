const status = document.getElementById("status");
const detectButton = document.getElementById("detect");
const results = document.getElementById("results");

async function detectSelectedFonts() {
  status.textContent = "";
  status.classList.remove("error");
  results.replaceChildren();
  results.hidden = true;
  detectButton.disabled = true;

  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab || tab.id === undefined) {
      throw new Error("No active tab is available.");
    }

    const [injection] = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: () => {
        const selection = window.getSelection();
        if (!selection || selection.isCollapsed || selection.rangeCount === 0) {
          return { selectedText: "", fonts: [] };
        }

        const range = selection.getRangeAt(0);
        const selectedText = selection.toString().trim();
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        const fonts = new Map();

        while (walker.nextNode()) {
          const node = walker.currentNode;
          if (!node.parentElement || !range.intersectsNode(node)) {
            continue;
          }

          const style = window.getComputedStyle(node.parentElement);
          const font = {
            family: style.fontFamily,
            size: style.fontSize,
            weight: style.fontWeight,
            style: style.fontStyle,
            lineHeight: style.lineHeight
          };
          fonts.set(JSON.stringify(font), font);
        }

        return { selectedText, fonts: Array.from(fonts.values()) };
      }
    });

    const result = injection.result;
    if (!result || result.fonts.length === 0) {
      status.textContent = "Select some webpage text first, then open Font Finder.";
      return;
    }

    const preview = document.createElement("p");
    preview.className = "selection";
    preview.textContent = `Selected: “${result.selectedText.slice(0, 120)}${result.selectedText.length > 120 ? "…" : ""}”`;
    results.appendChild(preview);

    result.fonts.forEach((font, index) => {
      const card = document.createElement("article");
      card.className = "font-card";
      const heading = document.createElement("h2");
      heading.textContent = result.fonts.length > 1 ? `Font ${index + 1}` : "Font details";
      card.appendChild(heading);

      const family = document.createElement("p");
      family.className = "family";
      family.textContent = font.family;
      card.appendChild(family);

      const details = document.createElement("dl");
      [
        ["Size", font.size],
        ["Weight", font.weight],
        ["Style", font.style],
        ["Line height", font.lineHeight]
      ].forEach(([label, value]) => {
        const term = document.createElement("dt");
        term.textContent = label;
        const definition = document.createElement("dd");
        definition.textContent = value;
        details.append(term, definition);
      });
      card.appendChild(details);
      results.appendChild(card);
    });

    results.hidden = false;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    status.textContent = /showing error page|Cannot access (?:contents of|a chrome:\/\/)/i.test(message)
      ? "This browser page is restricted. Try selecting text on a regular webpage."
      : message || "Could not inspect this page.";
    status.classList.add("error");
  } finally {
    detectButton.disabled = false;
  }
}

detectButton.addEventListener("click", detectSelectedFonts);
