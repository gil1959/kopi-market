import fs from "fs";
import path from "path";

const ROOTS = ["src", "prisma/seed.ts"];
const EMOJI_REGEX = /\p{Extended_Pictographic}/u;
const EN_EM_DASH_REGEX = /[\u2013\u2014]/;

function walk(target) {
  const full = path.resolve(process.cwd(), target);
  if (!fs.existsSync(full)) return [];
  const stat = fs.statSync(full);
  if (stat.isFile()) return [full];
  let files = [];
  for (const entry of fs.readdirSync(full)) {
    files = files.concat(walk(path.join(target, entry)));
  }
  return files;
}

const files = ROOTS.flatMap(walk).filter((f) => /\.(ts|tsx)$/.test(f));

let emojiFindings = 0;
let dashFindings = 0;

for (const file of files) {
  const rel = path.relative(process.cwd(), file);
  const content = fs.readFileSync(file, "utf8");
  const lines = content.split(/\r?\n/);

  lines.forEach((line, idx) => {
    const trimmed = line.trim();
    if (trimmed.startsWith("//") || trimmed.startsWith("/*") || trimmed.startsWith("*")) {
      return;
    }

    if (EMOJI_REGEX.test(line)) {
      emojiFindings++;
      console.log(`[EMOJI] ${rel}:${idx + 1} -> ${trimmed}`);
    }

    if (EN_EM_DASH_REGEX.test(line)) {
      dashFindings++;
      console.log(`[EN/EM DASH] ${rel}:${idx + 1} -> ${trimmed}`);
    }

    // Check visible JSX text between > and < (ignoring JSX expressions and HTML entities)
    if (file.endsWith(".tsx")) {
      const jsxTextMatches = line.matchAll(/>([^<{]+)</g);
      for (const m of jsxTextMatches) {
        const text = m[1].trim();
        if (text && text.includes("-")) {
          dashFindings++;
          console.log(`[JSX HYPHEN] ${rel}:${idx + 1} -> "${text}"`);
        }
      }

      // Check placeholder / label / title string props
      const propMatches = line.matchAll(/(?:placeholder|title|aria-label|subtitle)="([^"]+)"/g);
      for (const m of propMatches) {
        if (m[1].includes("-")) {
          dashFindings++;
          console.log(`[PROP HYPHEN] ${rel}:${idx + 1} -> "${m[1]}"`);
        }
      }
    }

    // Check seed strings and constant labels for hyphens (excluding image paths & slugs/URLs)
    if (rel.endsWith("seed.ts") || rel.endsWith("constants.ts") || rel.endsWith("settings.ts")) {
      const strMatches = line.matchAll(/"([^"]+)"/g);
      for (const m of strMatches) {
        const s = m[1];
        if (s.startsWith("/images/") || s.startsWith("http") || s.includes("@")) continue;
        if (s.includes("-")) {
          dashFindings++;
          console.log(`[DATA HYPHEN] ${rel}:${idx + 1} -> "${s}"`);
        }
      }
    }
  });
}

console.log(`\nAudit selesai: ${emojiFindings} emoji, ${dashFindings} tanda hubung/pisah pada teks UI.`);
if (emojiFindings > 0 || dashFindings > 0) {
  process.exit(1);
}
