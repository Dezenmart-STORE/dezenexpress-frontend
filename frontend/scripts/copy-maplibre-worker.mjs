// MapLibre runs map drawing in a separate worker file. Next.js (Turbopack) moves
// the library's files, so the worker can't be found at its default address.
// We copy it into /public (same version as the installed package) and point
// MapLibre at it with setWorkerUrl() in MapView.tsx.
import { createRequire } from "node:module";
import { copyFileSync, mkdirSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const pkgDir = dirname(require.resolve("maplibre-gl/package.json"));
const src = join(pkgDir, "dist", "maplibre-gl-worker.mjs");
const dest = join(root, "public", "maplibre-gl-worker.mjs");

if (!existsSync(src)) {
  console.error(
    `[maplibre] worker file not found at ${src}. Is maplibre-gl installed?`,
  );
  process.exit(1);
}
mkdirSync(dirname(dest), { recursive: true });
copyFileSync(src, dest);
if (existsSync(`${src}.map`)) copyFileSync(`${src}.map`, `${dest}.map`);
console.log("[maplibre] copied worker -> public/maplibre-gl-worker.mjs");
