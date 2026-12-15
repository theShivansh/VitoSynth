import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Vercel runs api/ and server/ as native Node ES modules (package.json has "type": "module").
 * Node ESM does not guess file extensions, so a relative import like "../server/groqProxy"
 * crashes the function at startup with ERR_MODULE_NOT_FOUND. Vite and Vitest resolve it fine,
 * which is why this only showed up in production. Every relative import must end in ".js".
 */
function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? files(path) : /\.ts$/.test(name) ? [path] : [];
  });
}

const RELATIVE_IMPORT = /(?:import|export)[^'"]*?from\s*['"](\.{1,2}\/[^'"]+)['"]|import\(\s*['"](\.{1,2}\/[^'"]+)['"]\s*\)/g;

describe("serverless function imports", () => {
  for (const file of [...files("api"), ...files("server")]) {
    it(`${file} uses explicit .js extensions on relative imports`, () => {
      const source = readFileSync(file, "utf8");
      const missing = [...source.matchAll(RELATIVE_IMPORT)]
        .map((m) => m[1] ?? m[2])
        .filter((spec) => !spec.endsWith(".js"));
      expect(missing).toEqual([]);
    });
  }
});
