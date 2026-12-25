/// <reference types="bun" />
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const css = readFileSync(new URL("./torrent-list.css", import.meta.url), "utf8");
const tsx = readFileSync(new URL("./torrent-list.tsx", import.meta.url), "utf8");

function block(source: string, open: number): string {
  let depth = 0;
  for (let i = open; i < source.length; i++) {
    if (source[i] === "{") depth++;
    if (source[i] === "}") {
      depth--;
      if (depth === 0) return source.slice(open, i);
    }
  }
  return "";
}

const narrowStart = css.indexOf("@media (max-width: ");
const narrow = narrowStart < 0 ? "" : block(css, css.indexOf("{", narrowStart));

describe("torrent list on a narrow screen", () => {
  test("has a narrow width media query", () => {
    expect(narrowStart).toBeGreaterThanOrEqual(0);
    expect(narrow.length).toBeGreaterThan(0);
  });

  test("stacks each row as wrapping blocks, hiding the table header", () => {
    expect(narrow).toMatch(/\.torrent-list thead\s*\{[^}]*display:\s*none/);
    expect(narrow).toMatch(/\.torrent-list tr\s*\{[^}]*display:\s*flex/);
    expect(narrow).toMatch(/\.torrent-list tr\s*\{[^}]*flex-wrap:\s*wrap/);
  });

  test("drops the fixed column widths and the name ellipsis", () => {
    const cells = /\.torrent-list td:nth-child\(n\)\s*\{([^}]*)\}/.exec(narrow)?.[1] ?? "";
    expect(cells).toMatch(/width:\s*auto/);
    expect(cells).toMatch(/max-width:\s*none/);
    expect(cells).toMatch(/white-space:\s*normal/);
    expect(cells).toMatch(/overflow:\s*visible/);
    expect(cells).toMatch(/text-overflow:\s*clip/);
  });

  test("gives the name its own full line above the details", () => {
    const name = /\.torrent-list td:nth-child\(2\)\s*\{([^}]*)\}/.exec(narrow)?.[1] ?? "";
    expect(name).toMatch(/flex:\s*1 1 100%/);
    expect(name).toMatch(/order:\s*1/);
  });

  test("puts the magnet link on its own line below the details", () => {
    const magnet = /\.torrent-list td:nth-child\(5\)\s*\{([^}]*)\}/.exec(narrow)?.[1] ?? "";
    expect(magnet).toMatch(/order:\s*6/);
    expect(magnet).toMatch(/flex:\s*1 1 100%/);
  });

  test("labels the stacked values, since the header is hidden", () => {
    expect(narrow).toMatch(/td\[data-label\]::before\s*\{[^}]*content:\s*attr\(data-label\)/);
    for (const label of ["Category", "Uploaded", "Size", "Seeds", "Leeches", "Magnet"]) {
      expect(tsx).toContain(`data-label="${label}"`);
    }
  });
});
