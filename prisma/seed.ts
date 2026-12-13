import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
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
      licenceHolder: "Rajesh Kumar",
      address: "12 Hazratganj, Lucknow, Uttar Pradesh 226001",
      phone: "+91 98765 43210",
      isHospital: false,
      published: true,
      stockUpdatedAt: new Date(),
      pharmacist: {
        create: { name: "Anita Verma", regNumber: "UPSPC-45678", photoUrl: "" },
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
    },
  });

  const password = await bcrypt.hash("demo1234", 10);
  await prisma.user.create({ data: { email, password, storeId: store.id } });

  console.log("Seeded demo store:");
  console.log("  Public page: /s/sunrise-medical");
  console.log("  Login:       demo@medistore.in / demo1234");
}

async function main() {
  await seedMedicineCatalogue(prisma);
  await seedDemoStore();
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
