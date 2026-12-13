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

await prisma.pharmacist.update({
  where: { storeId: store.id },
  data: { photoData: bytes, photoMime: "image/png" },
});

console.log(`Set test photo on store ${store.id} (${bytes.length} bytes).`);
console.log(`Photo URL: /api/photo/${store.id}`);
await prisma.$disconnect();
