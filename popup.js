const status = document.getElementById("status");
const detectButton = document.getElementById("detect");
const results = document.getElementById("results");
const WEIGHT = { 100: "خیلی نازک", 200: "نازک‌تر", 300: "نازک", 400: "معمولی", 500: "متوسط", 600: "نیمه‌ضخیم", 700: "ضخیم", 800: "خیلی ضخیم", 900: "سیاه" };
const STYLE = { normal: "عادی", italic: "مورب", oblique: "مایل" };

async function detectSelectedFonts() {
  status.textContent = "";
  status.classList.remove("error");
  results.replaceChildren();
  results.hidden = true;
  detectButton.disabled = true;

  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab || tab.id === undefined) {
      throw new Error("زبانهٔ فعالی پیدا نشد.");
    }

    const [injection] = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: () => {
        const selection = window.getSelection();
        if (!selection || selection.isCollapsed || selection.rangeCount === 0) {
          return { selectedText: "", fonts: [] };
        }

        // Which family in the CSS list is actually drawn? Compare text widths against generic fallbacks.
        const GENERIC = ["serif", "sans-serif", "monospace", "cursive", "fantasy", "system-ui", "ui-sans-serif", "ui-serif", "ui-monospace"];
        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d");
        const width = (font, text) => { ctx.font = font; return ctx.measureText(text).width; };
        function available(name, text) {
          return ["monospace", "serif", "sans-serif"].some((base) =>
            width(`72px "${name}", ${base}`, text) !== width(`72px ${base}`, text));
        }
        function renderedFamily(list, text) {
          const sample = (text || "") + " AaBb اب پژ";
          const names = list.split(",").map((f) => f.trim().replace(/^["']|["']$/g, "")).filter(Boolean);
          for (const name of names) {
            if (GENERIC.includes(name.toLowerCase())) return name;
            if (available(name, sample)) return name;
          }
          return "";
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

          if (node.parentElement.closest("script, style, noscript, template")) continue;
          const from = node === range.startContainer ? range.startOffset : 0;
          const to = node === range.endContainer ? range.endOffset : node.length;
          if (!node.data.slice(from, to).trim()) continue; // blanks between blocks are not text you selected

          const style = window.getComputedStyle(node.parentElement);
          const font = {
            family: style.fontFamily,
            rendered: renderedFamily(style.fontFamily, node.textContent.trim().slice(0, 40) || selectedText.slice(0, 40)),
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
      status.textContent = "اول متنی را در صفحه انتخاب کنید و بعد فونت‌یاب را باز کنید.";
      return;
    }

    const preview = document.createElement("p");
    preview.className = "selection";
    preview.textContent = `متن انتخاب‌شده: «${result.selectedText.slice(0, 120)}${result.selectedText.length > 120 ? "…" : ""}»`;
    results.appendChild(preview);

    result.fonts.forEach((font, index) => {
      const card = document.createElement("article");
      card.className = "font-card";
      const heading = document.createElement("h2");
      heading.textContent = result.fonts.length > 1 ? `فونت ${"۰۱۲۳۴۵۶۷۸۹".split("").reduce((t, d, i) => t.replaceAll(String(i), d), String(index + 1))}` : "مشخصات فونت";
      card.appendChild(heading);

      const family = document.createElement("p");
      family.className = "family";
      family.textContent = font.rendered || font.family;
      card.appendChild(family);
      if (font.rendered && font.family !== font.rendered) {
        const stack = document.createElement("p");
        stack.className = "stack";
        stack.textContent = font.family;
        stack.title = "فهرست فونت‌هایی که سایت تعیین کرده است";
        card.appendChild(stack);
      }

      const details = document.createElement("dl");
      [
        ["اندازه", font.size],
        ["ضخامت", WEIGHT[font.weight] ? `${font.weight} (${WEIGHT[font.weight]})` : font.weight],
        ["سبک", STYLE[font.style] || font.style],
        ["فاصلهٔ خط", font.lineHeight === "normal" ? "پیش‌فرض" : font.lineHeight]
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
    status.textContent = /showing error page|Cannot access (?:contents of|a \w+:\/\/)|cannot be scripted/i.test(message)
      ? "این صفحه از صفحه‌های داخلی مرورگر است. متنی را در یک صفحهٔ وب معمولی انتخاب کنید."
      : message || "بررسی این صفحه ممکن نشد.";
    status.classList.add("error");
  } finally {
    detectButton.disabled = false;
  }
}

detectButton.addEventListener("click", detectSelectedFonts);
