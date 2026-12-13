// Dev-only: parse a sample billing-software export, show detection + auto-map,
// and create a real ImportJob for the demo store so the preview UI can be tested.
import fs from "node:fs";
import { PrismaClient } from "@prisma/client";
import { parseTable, detectSource, autoMap, mapRows, MAX_IMPORT_ROWS } from "../src/lib/import";

const prisma = new PrismaClient();

async function main() {
  const path = process.argv[2] || "scripts/marg-sample.csv";
  const buf = fs.readFileSync(path);
  const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);

  const { headers, rows } = await parseTable(path, ab as ArrayBuffer);
  const source = detectSource(headers);
  const mapping = autoMap(headers);
  const items = mapRows(rows, mapping);

  console.log("Headers:", headers);
  console.log("Detected source:", source);
  console.log("Auto-map:", mapping);
  console.log("Mapped items:", JSON.stringify(items, null, 2));

  const store = await prisma.store.findUnique({ where: { slug: "sunrise-medical" } });
  if (!store) throw new Error("demo store missing");

  const job = await prisma.importJob.create({
    data: {
      storeId: store.id,
      source,
      headers: JSON.stringify(headers),
      rows: JSON.stringify(rows.slice(0, MAX_IMPORT_ROWS)),
      mapping: JSON.stringify(mapping),
    },
  });
  console.log("\nPreview URL: /dashboard/stock/import/" + job.id);

  await prisma.$disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
