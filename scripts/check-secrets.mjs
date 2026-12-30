import { execFileSync } from "node:child_process";
import { readFileSync, statSync } from "node:fs";

// Build the GenRank key pattern without writing the prefix contiguously in source.
const pattern = new RegExp(["gr", "k_", "[A-Za-z0-9_-]{40,}"].join(""));

let files = [];
try {
  files = execFileSync("git", ["ls-files", "-z"], { encoding: "utf8" })
    .split("\0")
    .filter(Boolean);
} catch {
  console.error("Not a git repository; skipping tracked-file secret scan.");
  process.exit(0);
}

const hits = [];
for (const file of files) {
  try {
    if (statSync(file).size > 2_000_000) continue;
    const text = readFileSync(file, "utf8");
    if (pattern.test(text)) hits.push(file);
  } catch {
    // Deleted or unreadable tracked file — ignore.
  }
}

if (hits.length > 0) {
  console.error("Potential API key pattern found in tracked files:", hits.join(", "));
  process.exit(1);
}
console.log(`Secret scan OK: no API key pattern in ${files.length} tracked files.`);
