import fs from "node:fs/promises";
import path from "node:path";
import readline from "node:readline/promises";
import { exec } from "node:child_process";
import { fileURLToPath } from "node:url";

// Helper: isomorphic loader for both file:// and https:// (esm.sh) modules
async function loadSibling(relativePath) {
  const targetUrl = new URL(relativePath, import.meta.url);
  if (targetUrl.protocol === "file:") {
    return fs.readFile(fileURLToPath(targetUrl), "utf-8");
  }
  const res = await fetch(targetUrl);
  if (!res.ok) throw new Error(`Failed to load ${targetUrl}: ${res.statusText}`);
  return res.text();
}

const defaultFolder = path.basename(process.cwd());

// 1. Prompt user with editable prefilled folder name
const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
rl.write(defaultFolder);
const folderName = (await rl.question("Confirm folder name: ")).trim() || defaultFolder;
rl.close();

// Fetch content from sibling files (works locally & from esm.sh CDN)
const [workflowContent, viteTemplate] = await Promise.all([loadSibling("./deploy.yml?raw"), loadSibling("./vite.config.ts?raw")]);

// 2. Create/update .github/workflows/deploy.yml
await fs.mkdir(".github/workflows", { recursive: true });
await fs.writeFile(".github/workflows/deploy.yml", workflowContent);
console.log("✔ Created/Updated .github/workflows/deploy.yml");

// 3. Create/update ./vite.config.ts with substituted folderName
const viteConfigContent = viteTemplate.replaceAll("${folderName}", folderName);
await fs.writeFile("vite.config.ts", viteConfigContent);
console.log(`✔ Created/Updated vite.config.ts (base: "/${folderName}/")`);

// 4. Open GitHub Pages settings in default browser
const url = `https://github.com/chuanqisun/${folderName}/settings/pages`;
const startCommand = process.platform === "darwin" ? `open "${url}"` : process.platform === "win32" ? `start "" "${url}"` : `xdg-open "${url}"`;

exec(startCommand);
console.log(`✔ Opened ${url}`);
