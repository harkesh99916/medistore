// Dry-run validation of the catalogue CSV mapping (no DB needed).
// Run: npx tsx scripts/check-catalogue.ts
import fs from "node:fs";
import path from "node:path";
import Papa from "papaparse";
import { mapRow } from "../prisma/medicines";

const CSV_PATH = path.join(process.cwd(), "prisma", "data", "indian_medicines.csv");

let total = 0;
let discontinued = 0;
let skipped = 0;
let kept = 0;
let maxNameLen = 0;
const seen = new Set<string>();
let dupes = 0;
const samples: unknown[] = [];

const stream = fs.createReadStream(CSV_PATH);
Papa.parse<Record<string, string>>(stream, {
  header: true,
  skipEmptyLines: true,
  step: (result) => {
    const row = result.data;
    total++;
    if ((row.Is_discontinued ?? "").trim().toUpperCase() === "TRUE") {
      discontinued++;
      return;
    }
    const mapped = mapRow(row);
    if (!mapped) {
      skipped++;
      return;
    }
    const key = mapped.name.toLowerCase();
    if (seen.has(key)) {
      dupes++;
      return;
    }
    seen.add(key);
    kept++;
    maxNameLen = Math.max(maxNameLen, mapped.name.length);
    if (samples.length < 5) samples.push(mapped);
  },
  complete: () => {
    console.log("--- catalogue mapping summary ---");
    console.log("total rows:        ", total);
    console.log("discontinued:      ", discontinued);
    console.log("skipped (blank/long name):", skipped);
    console.log("duplicate names:   ", dupes);
    console.log("kept (unique):     ", kept);
    console.log("max name length:   ", maxNameLen, "(must be <= 191)");
    console.log("--- samples ---");
    for (const s of samples) console.log(JSON.stringify(s));
  },
  error: (e) => {
    console.error("parse error:", e);
    process.exit(1);
  },
});
