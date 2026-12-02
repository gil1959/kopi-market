import fs from "fs";
import path from "path";

function walk(dir) {
  let out = [];
  for (const entry of fs.readdirSync(dir)) {
    const full = path.join(dir, entry);
    if (fs.statSync(full).isDirectory()) out = out.concat(walk(full));
    else if (/\.(ts|tsx|css)$/.test(entry)) out.push(full);
  }
  return out;
}

const files = walk(path.resolve(process.cwd(), "src"));
const bannedPatterns = [
  { name: "Gradient utility", regex: /bg-gradient|linear-gradient|radial-gradient/ },
  { name: "Glassmorphism blur", regex: /backdrop-blur|backdrop-filter/ },
  { name: "Leftover Miranda palette", regex: /#e2dedb|#cdc6be|#c03f13|#1d1d1b|font-canopee|font-domaine|font-editorial|editorial-btn/ },
  { name: "AI slop purple/indigo/cyan palette", regex: /(?:bg|text|border)-(?:purple|indigo|violet|fuchsia|cyan|sky|emerald|lime|pink)-/ },
];

let issues = 0;
for (const file of files) {
  const rel = path.relative(process.cwd(), file);
  const lines = fs.readFileSync(file, "utf8").split(/\r?\n/);
  lines.forEach((line, i) => {
    for (const rule of bannedPatterns) {
      if (rule.regex.test(line)) {
        issues++;
        console.log(`[WISE DESIGN VIOLATION: ${rule.name}] ${rel}:${i + 1} -> ${line.trim()}`);
      }
    }
  });
}

console.log(`Audit desain Wise + Impeccable selesai: ${issues} pelanggaran ditemukan.`);
if (issues > 0) process.exit(1);
