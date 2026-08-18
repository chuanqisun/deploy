import fs from "node:fs/promises";
import path from "node:path";
import readline from "node:readline/promises";
import { exec } from "node:child_process";

const BASE_URL = "https://esm.sh/gh/chuanqisun/publisher";
const defaultFolder = path.basename(process.cwd());

// 1. Prompt user with editable prefilled folder name
const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
rl.write(defaultFolder);
const folderName = (await rl.question("Confirm folder name: ")).trim() || defaultFolder;
rl.close();

// Fetch content from remote files via HTTP
const [workflowContent, viteTemplate] = await Promise.all([
  fetch(`${BASE_URL}/deploy.yml?raw`).then((res) => {
    if (!res.ok) throw new Error(`Failed to fetch deploy.yml (${res.status})`);
    return res.text();
  }),
  fetch(`${BASE_URL}/vite.config.ts?raw`).then((res) => {
    if (!res.ok) throw new Error(`Failed to fetch vite.config.ts (${res.status})`);
    return res.text();
  }),
]);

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
