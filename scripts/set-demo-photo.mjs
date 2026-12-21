// Dev-only helper: sets a tiny test image on the demo pharmacist so the
// photo-serving route and checklist can be verified without an OS file dialog.
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

// 1x1 PNG
const b64 =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";
const bytes = Buffer.from(b64, "base64");

const store = await prisma.store.findUnique({ where: { slug: "sunrise-medical" } });
if (!store) {
  console.error("Demo store not found — run `npm run db:seed` first.");
  process.exit(1);
}

const existing = await prisma.pharmacist.findFirst({
  where: { storeId: store.id },
  orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
});

const pharmacist = existing
  ? await prisma.pharmacist.update({
      where: { id: existing.id },
      data: { photoData: bytes, photoMime: "image/png" },
    })
  : await prisma.pharmacist.create({
      data: { storeId: store.id, name: "Anita Verma", regNumber: "UPSPC-45678", photoData: bytes, photoMime: "image/png" },
    });

console.log(`Set test photo on pharmacist ${pharmacist.id} for store ${store.id} (${bytes.length} bytes).`);
console.log(`Photo URL: /api/pharmacist-photo/${pharmacist.id} (legacy: /api/photo/${store.id})`);
await prisma.$disconnect();
