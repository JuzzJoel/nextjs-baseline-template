
const fs = require("fs");
const path = require("path");

const targetDir = process.argv[2];

if (!targetDir) {
  console.error("Error: Please provide a target project path.");
  console.log("Usage: node sync-config.js C:\\path\\to\\target\\project");
  process.exit(1);
}

if (!fs.existsSync(targetDir)) {
  console.error(`Error: Directory "${targetDir}" does not exist.`);
  process.exit(1);
}

console.log(`Injecting standard configurations into ${targetDir}...`);

// 1. Copy config files from master storage
const homeDir = process.env.USERPROFILE || process.env.HOME;
const masterConfigs = path.join(homeDir, ".my-configs");

const eslintSrc = path.join(masterConfigs, ".eslintrc.json");
const prettierSrc = path.join(masterConfigs, ".prettierrc");

if (fs.existsSync(eslintSrc)) {
  fs.copyFileSync(eslintSrc, path.join(targetDir, ".eslintrc.json"));
  console.log("Copied .eslintrc.json");
} else {
  console.log("Warning: Master .eslintrc.json not found in ~/.my-configs");
}

if (fs.existsSync(prettierSrc)) {
  fs.copyFileSync(prettierSrc, path.join(targetDir, ".prettierrc"));
  console.log("Copied .prettierrc");
} else {
  console.log("Warning: Master .prettierrc not found in ~/.my-configs");
}

// 2. Merge package.json standards
const pkgPath = path.join(targetDir, "package.json");
if (fs.existsSync(pkgPath)) {
  const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf8"));

  pkg.scripts = {
    ...pkg.scripts,
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "next lint",
    "typecheck": "tsc --noEmit",
    "prebuild": "pnpm run typecheck && pnpm run lint",
    "format": "prettier --write \"src/**/*.{ts,tsx,json,css,md}\"",
    "link:check": "blc http://localhost:3000 -ro --exclude external"
  };

  pkg.devDependencies = {
    ...pkg.devDependencies,
    "broken-link-checker": "^0.7.8",
    "husky": "^9.0.0",
    "lint-staged": "^15.0.0",
    "prettier": "^3.0.0",
    "prettier-plugin-tailwindcss": "^0.5.0"
  };

  pkg["lint-staged"] = {
    "*.{ts,tsx}": ["eslint --fix", "prettier --write"],
    "*.{json,css,md}": ["prettier --write"]
  };

  fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + "\n");
  console.log("Successfully updated package.json scripts and dependencies!");
} else {
  console.log("Warning: package.json not found in target directory.");
}

console.log("Configuration sync complete!");

