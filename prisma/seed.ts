import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { randomBytes } from "node:crypto";
import { seedMedicineCatalogue } from "./medicines";

const prisma = new PrismaClient();

async function seedDemoStore() {
  const email = "demo@medistore.in";
  const existing = await prisma.user.findUnique({ where: { email } });

  if (existing?.storeId) {
    // Keep the demo store's stock looking fresh after schema changes.
    await prisma.store.update({
      where: { id: existing.storeId },
      data: { stockUpdatedAt: new Date() },
    });
    console.log("Demo store already exists — refreshed stockUpdatedAt.");
    return;
  }

  const store = await prisma.store.create({
    data: {
      slug: "sunrise-medical",
      name: "Sunrise Medical Store",
      licenceNumbers: "Form 20B: 20B/UP/2024/1234 | Form 21B: 21B/UP/2024/1234",
      licenceValidTill: "31/12/2028",
      licenceHolder: "Rajesh Kumar",
      address: "12 Hazratganj, Lucknow, Uttar Pradesh 226001",
      phone: "+91 98765 43210",
      isHospital: false,
      published: true,
      stockUpdatedAt: new Date(),
      pharmacists: {
        create: [{ name: "Anita Verma", qualification: "B.Pharm", regNumber: "UPSPC-45678", photoUrl: "" }],
      },
      stockItems: {
        create: [
          { name: "Paracetamol 650mg Tablet", manufacturer: "Micro Labs", brand: "Dolo 650", generic: "Paracetamol", mrp: 31.5, quantity: 240, unit: "strips" },
          { name: "Amoxicillin 500mg Capsule", manufacturer: "Cipla", brand: "Mox 500", generic: "Amoxicillin", mrp: 85.0, quantity: 120, unit: "strips" },
          { name: "Cetirizine 10mg Tablet", manufacturer: "Dr Reddy's", brand: "Cetzine", generic: "Cetirizine", mrp: 28.0, quantity: 90, unit: "strips" },
          { name: "Pantoprazole 40mg Tablet", manufacturer: "Sun Pharma", brand: "Pan 40", generic: "Pantoprazole", mrp: 112.0, quantity: 60, unit: "strips" },
          { name: "ORS Powder Sachet", manufacturer: "FDC", brand: "Electral", generic: "Oral Rehydration Salts", mrp: 22.0, quantity: 150, unit: "sachets" },
        ],
      },
      products: {
        create: [
          { category: "Joint Pain", name: "Tendiser Tablets for Cartilage Development", sellingPrice: 150, mrp: 190, description: "Chondroitin Sulphate + Collagen Peptides Type-1.", outOfStock: true },
          { category: "Joint Pain", name: "Vithoba Stay Active Pain Relief Oil", sellingPrice: 115, mrp: 131, description: "Ayurvedic roll-on for joint, muscle & back pain." },
          { category: "Joint Pain", name: "Magtronium Ultra Tablets", sellingPrice: 450, mrp: 590, description: "5-in-1 magnesium formula with Vitamin D3 & K2-7." },
          { category: "Protein Powder", name: "Whey Protein Isolate 1kg", sellingPrice: 1899, mrp: 2499, description: "24g protein per scoop, chocolate." },
          { category: "Protein Powder", name: "Plant Protein 500g", sellingPrice: 849, mrp: 999 },
          { category: "Diabetic Care", name: "Sugar-Free Health Drink 400g", sellingPrice: 320, mrp: 399, description: "No added sugar; for diabetic diets." },
        ],
      },
    },
  });

  // Never a fixed, published password: the demo store is a live showcase, so a
  // known login would let anyone edit it. Use DEMO_PASSWORD or a random one.
  const rawPassword = process.env.DEMO_PASSWORD || randomBytes(12).toString("base64url");
  const password = await bcrypt.hash(rawPassword, 10);
  await prisma.user.create({ data: { email, password, storeId: store.id } });

  console.log("Seeded demo store:");
  console.log("  Public page: /s/sunrise-medical");
  console.log(`  Login:       ${email}` + (process.env.DEMO_PASSWORD ? " (password from DEMO_PASSWORD)" : ` / ${rawPassword}`));
}

/**
 * Create (or refresh the password of) the single admin account. The admin owns
 * no store and reaches /admin. Credentials come from env so they're never in the
 * repo: ADMIN_EMAIL (default harkesh99916@gmail.com) + ADMIN_PASSWORD.
 */
async function seedAdmin() {
  const email = (process.env.ADMIN_EMAIL || "harkesh99916@gmail.com").trim().toLowerCase();
  const rawPassword = process.env.ADMIN_PASSWORD;

  if (!rawPassword) {
    console.log("ADMIN_PASSWORD not set — skipping admin seed. Set ADMIN_EMAIL/ADMIN_PASSWORD to create the admin.");
    return;
  }

  const password = await bcrypt.hash(rawPassword, 10);
  await prisma.user.upsert({
    where: { email },
    update: { password, isAdmin: true, storeId: null, passwordChangedAt: new Date() },
    create: { email, password, isAdmin: true },
  });
  console.log(`Admin account ready: ${email}`);
}

async function main() {
  await seedMedicineCatalogue(prisma);
  await seedDemoStore();
  await seedAdmin();
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
