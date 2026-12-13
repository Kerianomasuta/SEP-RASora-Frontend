import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const mobileDir = path.resolve(__dirname, "..");
const repoRoot = path.resolve(mobileDir, "..");
const webNodeModules = path.join(repoRoot, "web", "node_modules");
const entryFile = path.join(__dirname, "rasora3d_entry.ts");
const outDir = path.join(mobileDir, "assets", "rasora3d");
const tempJs = path.join(outDir, "bundle.tmp.js");
const outHtml = path.join(outDir, "viewer.html");

if (!fs.existsSync(path.join(webNodeModules, "three"))) {
  console.error("Missing web/node_modules/three. Run npm --prefix web install first.");
  process.exit(1);
}

fs.mkdirSync(outDir, { recursive: true });

const aliasTypes = path.join(repoRoot, "web", "src", "types", "ras.ts");

execFileSync(
  "npx",
  [
    "--yes",
    "esbuild",
    entryFile,
    "--bundle",
    "--minify",
    "--format=iife",
    "--platform=browser",
    "--target=es2020",
    `--alias:@/types/ras=${aliasTypes}`,
    `--outfile=${tempJs}`,
  ],
  {
    cwd: repoRoot,
    env: {
      ...process.env,
      NODE_PATH: webNodeModules,
    },
    stdio: "inherit",
  }
);

const bundledJs = fs.readFileSync(tempJs, "utf8").replaceAll("</script>", "<\\/script>");
fs.unlinkSync(tempJs);

const html = `<!doctype html>
<html lang="vi">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <title>RASora 3D Viewer</title>
  <style>
    html, body {
      margin: 0;
      padding: 0;
      width: 100%;
      height: 100%;
      overflow: hidden;
      background: #dfe8e5;
      touch-action: none;
      -webkit-user-select: none;
      user-select: none;
    }
    #scene-root {
      width: 100%;
      height: 100%;
      position: relative;
      overflow: hidden;
    }
    canvas {
      display: block;
      width: 100% !important;
      height: 100% !important;
      outline: none;
    }
  </style>
</head>
<body>
  <div id="scene-root"></div>
  <script>${bundledJs}</script>
</body>
</html>
`;

fs.writeFileSync(outHtml, html, "utf8");
const sizeKb = (Buffer.byteLength(html, "utf8") / 1024).toFixed(1);
console.log(`Generated ${outHtml} (${sizeKb} KB)`);
