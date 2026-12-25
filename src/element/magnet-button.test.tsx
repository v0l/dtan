/// <reference types="bun" />
import { describe, expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { MagnetButton, copyLabel, copyText } from "./magnet-button";

const MAGNET = "magnet:?xt=urn:btih:4cab84031abd94ce892be537d47221f7c4885c88&dn=test";

function render() {
  return renderToStaticMarkup(
    <MemoryRouter>
      <MagnetButton magnet={MAGNET} />
    </MemoryRouter>,
  );
}

describe("MagnetButton", () => {
  test("links the torrent button at the magnet link", () => {
    const html = render();
    expect(html).toContain(`href="${MAGNET.replace(/&/g, "&amp;")}"`);
    expect(html).toContain("Get this torrent");
  });

  test("offers a copy button beside the torrent button", () => {
    const html = render();
    expect(html).toContain("Copy magnet link");
  });

  test("explains the button needs a torrent app", () => {
    expect(render()).toContain("opens your torrent app");
  });
  test("shows that it copied", () => {
    expect(copyLabel(false)).toBe("Copy magnet link");
    expect(copyLabel(true)).toBe("Copied");
  });
});

describe("copyText", () => {
  test("writes the text through the clipboard", async () => {
    const original = navigator.clipboard;
    let written = "";
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText: async (text: string) => { written = text; } },
      configurable: true,
    });
    try {
      await copyText(MAGNET);
    } finally {
      Object.defineProperty(navigator, "clipboard", { value: original, configurable: true });
    }
    expect(written).toBe(MAGNET);
  });
});
