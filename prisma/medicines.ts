// Real medicine catalogue loader.
//
// The catalogue is shipped as a CSV at prisma/data/indian_medicines.csv
// (~254k Indian medicines: brand name, composition, manufacturer, MRP, pack).
// We stream-parse it and bulk-insert in batches so the seed stays memory-safe
// even on constrained shared hosting.
import fs from "node:fs";
import path from "node:path";
import Papa from "papaparse";
import type { PrismaClient, Prisma } from "@prisma/client";

const CSV_PATH = path.join(__dirname, "data", "indian_medicines.csv");
const BATCH_SIZE = 2000;

// Columns in the source CSV.
type RawRow = {
  name?: string;
  "price(₹)"?: string;
  Is_discontinued?: string;
  manufacturer_name?: string;
  type?: string;
  pack_size_label?: string;
  short_composition1?: string;
  short_composition2?: string;
};

function unitFromPack(pack: string): string | undefined {
  const p = pack.toLowerCase();
  if (p.includes("strip")) return "strips";
  if (p.includes("bottle")) return "bottles";
  if (p.includes("sachet")) return "sachets";
  if (p.includes("tube")) return "tubes";
  if (p.includes("vial")) return "vials";
  if (p.includes("jar")) return "jars";
  if (p.includes("ampoule") || p.includes("injection") || p.includes("respule"))
    return "units";
  if (p.includes("packet") || p.includes("pack")) return "packs";
  return undefined;
}

export function mapRow(r: RawRow): Prisma.MedicineCreateManyInput | null {
  const name = (r.name ?? "").trim();
  // name is a VARCHAR(191) unique key — skip blanks and the rare over-long entry.
  if (!name || name.length > 191) return null;

  const composition = [r.short_composition1, r.short_composition2]
    .map((c) => (c ?? "").trim())
    .filter(Boolean)
    .join(" + ")
    .replace(/\s+/g, " ")
    .trim();

  const rawPrice = (r["price(₹)"] ?? "").replace(/(?<=[a-zA-Z])\./g, " ").replace(/,/g, "");
  const priceMatch = rawPrice.match(/\d+(?:\.\d+)?|\.\d+/);
  const price = priceMatch && !/^\s*(-|\(|−)/.test(rawPrice) ? parseFloat(priceMatch[0]) : NaN;
  const pack = (r.pack_size_label ?? "").trim();

  return {
    name,
    manufacturer: (r.manufacturer_name ?? "").trim() || null,
    generic: composition || null,
    mrp: Number.isFinite(price) ? price : null,
    packForm: pack || null,
    unit: unitFromPack(pack),
  };
}

/**
 * Stream the catalogue CSV and bulk-insert it. Idempotent: skipDuplicates plus
 * an in-memory name set make re-runs safe and free of duplicate rows.
 */
export async function seedMedicineCatalogue(prisma: PrismaClient): Promise<number> {
  if (!fs.existsSync(CSV_PATH)) {
    console.warn(`Catalogue CSV not found at ${CSV_PATH} — skipping medicine seed.`);
    return 0;
  }

  const seen = new Set<string>();
  let batch: Prisma.MedicineCreateManyInput[] = [];
  let inserted = 0;
  let parsed = 0;

  const flush = async (rows: Prisma.MedicineCreateManyInput[]) => {
    if (!rows.length) return;
    const res = await prisma.medicine.createMany({ data: rows, skipDuplicates: true });
    inserted += res.count;
  };

  await new Promise<void>((resolve, reject) => {
    const stream = fs.createReadStream(CSV_PATH);
    Papa.parse<RawRow>(stream, {
      header: true,
      skipEmptyLines: true,
      step: (result, parser) => {
        const row = result.data;
        if ((row.Is_discontinued ?? "").trim().toUpperCase() === "TRUE") return;
        const mapped = mapRow(row);
        if (!mapped) return;
        const key = mapped.name.toLowerCase();
        if (seen.has(key)) return;
        seen.add(key);
        batch.push(mapped);
        parsed++;
        if (batch.length >= BATCH_SIZE) {
          const toInsert = batch;
          batch = [];
          parser.pause();
          flush(toInsert)
            .then(() => {
              if (parsed % 20000 < BATCH_SIZE)
                console.log(`  ...${parsed} parsed, ${inserted} inserted`);
              parser.resume();
            })
            .catch(reject);
        }
      },
      complete: () => {
        flush(batch).then(resolve).catch(reject);
      },
      error: reject,
    });
  });

  console.log(`Medicine catalogue: ${inserted} inserted (${seen.size} unique).`);
  return inserted;
}
