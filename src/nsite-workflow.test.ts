/// <reference types="bun" />
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const workflow = readFileSync(new URL("../.github/workflows/nsite.yml", import.meta.url), "utf8");

describe("nsyte deploy workflow", () => {
  test("setup-deno pins Deno 2 or newer", () => {
    const match = /uses: denoland\/setup-deno@v1\n(\s+with:\n)?(\s+deno-version:\s*"?([^"\n]+)"?)/.exec(workflow);
    expect(match).not.toBeNull();
    const version = match?.[3]?.trim() ?? "";
    const major = Number.parseInt(version.replace(/^v/, "").split(".")[0] ?? "0", 10);
    expect(major).toBeGreaterThanOrEqual(2);
  });
});
