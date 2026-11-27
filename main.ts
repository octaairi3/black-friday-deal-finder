// DealSleuth entry program (Node 22, standard library only).
//
// The site lives in app/ beside this file: plain static files — one HTML
// shell, a stylesheet, and ES modules for the deals, the filtering and the
// rendering — with nothing fetched from the network at run time. The deal
// data is the site's own file, and each deal links out to its store.
//
// This program hands the entry in. It copies app/ and screenshots/ into the
// output directory and writes dossier.json there with the vendored make.fun
// library, which is the summary the judge reads: the screenshots, the first
// load's files and bytes, and the site's source. vendor/makefun-frontend.ts
// stays exactly as the kit shipped it — the scorer rebuilds the dossier
// with its own copy and the two must match byte for byte.
//
// Locally, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-frontend.ts";

// The repository root is the directory holding this file; the grader runs
// it with /output as the destination, or MAKEFUN_OUTPUT_DIR outside it.
const root = fileURLToPath(new URL(".", import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

mkdirSync(outDir, { recursive: true });
cpSync(join(root, "app"), join(outDir, "app"), { recursive: true });
mkdirSync(join(outDir, "screenshots"), { recursive: true });
if (existsSync(join(root, "screenshots"))) {
  cpSync(join(root, "screenshots"), join(outDir, "screenshots"), { recursive: true });
}

// The caps mirror the sealed scorer's gate: at most 4 screenshots of
// 256 KiB each, app/ at most 993 files and 16 MiB, and the dossier text
// capped at 160 KiB. An entry past any of them is refused before grading,
// so the dossier builder enforces the same limits here.
writeFileSync(
  join(outDir, "dossier.json"),
  buildDossier(outDir, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    app_max_files: 993,
    app_max_bytes: 16777216,
  }),
);
