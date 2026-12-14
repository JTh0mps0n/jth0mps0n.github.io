import { escapeHtml } from "./html.mjs";

const HEADING = /^(#{1,6})\s+(.*)$/;
const LIST_ITEM = /^-\s+(.*)$/;

function renderInline(text) {
  return escapeHtml(text)
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, '<a href="$2">$1</a>');
}

function flushParagraph(paragraph, html) {
  if (paragraph.length) html.push(`<p>${renderInline(paragraph.join(" "))}</p>`);
  paragraph.length = 0;
}

function flushList(items, html) {
  if (items.length) html.push(`<ul>\n${items.map((item) => `<li>${renderInline(item)}</li>`).join("\n")}\n</ul>`);
  items.length = 0;
}

export function markdownToHtml(markdown) {
  const html = [];
  const paragraph = [];
  const listItems = [];

  for (const line of markdown.split("\n")) {
    const heading = line.match(HEADING);
    const item = line.match(LIST_ITEM);

    if (heading) {
      flushParagraph(paragraph, html);
      flushList(listItems, html);
      const level = heading[1].length;
      html.push(`<h${level}>${renderInline(heading[2])}</h${level}>`);
    } else if (item) {
      flushParagraph(paragraph, html);
      listItems.push(item[1]);
    } else if (line.trim() === "") {
      flushParagraph(paragraph, html);
      flushList(listItems, html);
    } else {
      flushList(listItems, html);
      paragraph.push(line.trim());
    }
  }
  flushParagraph(paragraph, html);
  flushList(listItems, html);
  return html.join("\n");
}
