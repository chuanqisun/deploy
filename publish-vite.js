import fs from 'node:fs/promises';
import path from 'node:path';
import readline from 'node:readline/promises';
import { exec } from 'node:child_process';

const defaultFolder = path.basename(process.cwd());

// 1. Prompt user with editable prefilled folder name
const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
rl.write(defaultFolder);
const folderName = (await rl.question('Confirm folder name: ')).trim() || defaultFolder;
rl.close();

// Content definitions
const workflowContent = `name: Deploy static content to Pages

on:
  push:
    branches: ["master"]

  # Allows you to run this workflow manually from the Actions tab
  workflow_dispatch:

permissions:
  contents: read
  pages: write
  id-token: write

# Allow one concurrent deployment
concurrency:
  group: "pages"
  cancel-in-progress: true
jobs:
  # Single deploy job since we're just deploying
  deploy:
    environment:
      name: github-pages
      url: \${{ steps.deployment.outputs.page_url }}
    runs-on: ubuntu-latest
    steps:
      - name: Checkout
        uses: actions/checkout@v4
      - name: Setup Pages
        uses: actions/configure-pages@v5
      - name: npm install, build, and test
        run: |
          npm install
          npm run build
      - name: Upload artifact
        uses: actions/upload-pages-artifact@v3
        with:
          # Upload entire repository
          path: "dist"
      - name: Deploy to GitHub Pages
        id: deployment
        uses: actions/deploy-pages@v4
`;

const viteConfigContent = `import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

const __dirname = dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  base: "/${folderName}/",
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, "index.html"),
      },
    },
  },
});
`;

// 2. Create/update .github/workflows/deploy.yml
await fs.mkdir('.github/workflows', { recursive: true });
await fs.writeFile('.github/workflows/deploy.yml', workflowContent);
console.log('✔ Created/Updated .github/workflows/deploy.yml');

// 3. Create/update ./vite.config.ts
await fs.writeFile('vite.config.ts', viteConfigContent);
console.log(`✔ Created/Updated vite.config.ts (base: "/${folderName}/")`);

// 4. Open GitHub Pages settings in the default browser
const url = `https://github.com/chuanqisun/${folderName}/settings/pages`;
const startCommand = 
  process.platform === 'darwin' ? `open "${url}"` :
  process.platform === 'win32'  ? `start "" "${url}"` :
  `xdg-open "${url}"`;

exec(startCommand);
console.log(`✔ Opened ${url}`);
