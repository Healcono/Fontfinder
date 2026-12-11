# Font Finder

A Chrome- and Edge-compatible Manifest V3 extension that reports the computed font family and typography for selected webpage text.

## Install

1. Open `chrome://extensions` in Chrome or `edge://extensions` in Edge.
2. Turn on **Developer mode**.
3. Choose **Load unpacked** and select this `fontfinder-extension` folder.

## Use

Select text on a webpage, open the Font Finder extension, and choose **Detect selected font**. The popup displays the computed CSS font-family list, size, weight, style, and line height. If the selection includes text with different typography, each distinct style is listed separately. The font-family value is the webpage's computed CSS family list; it may contain fallback families and does not guarantee which installed font rendered each glyph.

The extension needs access to the active tab when you use the control. Browser-internal pages and browser-generated error pages (for example, when a site cannot load) do not allow extensions to inspect their contents; use a webpage that loads normally.
