import { prisma } from "@/lib/db";
import type { TemplateData } from "@/app/s/[slug]/templates";

/**
 * Fallback sample store shown on the homepage example link and `/templates`
 * gallery when the demo store (`sunrise-medical`) has been deleted or
 * unpublished (as `DEPLOY.md` recommends before going live).
 */
export const DEMO_TEMPLATE_DATA: TemplateData = {
  name: "Sunrise Medical Store",
  slug: "sunrise-medical",
  address: "12 Hazratganj, Lucknow, Uttar Pradesh 226001",
  phone: "+91 98765 43210",
  isHospital: false,
  licenceNumbers: "Form 20B: 20B/UP/2024/1234 | Form 21B: 21B/UP/2024/1234",
  licenceValidTill: "31/12/2028",
  licenceHolder: "Rajesh Kumar",
  pharmacistName: "Anita Verma",
  pharmacistReg: "UPSPC-45678",
  pharmacists: [
    { id: "dp1", name: "Anita Verma", qualification: "B.Pharm", regNumber: "UPSPC-45678", photoSrc: null },
  ],
  photoSrc: null,
  shopImageSrc: "/demo-pharmacy.jpg",
  fresh: true,
  compliant: true,
  stockLabel: "Last updated today",
  whatsappDigits: "919876543210",
  stockItems: [
    { id: "d1", name: "Paracetamol 650mg Tablet", brand: "Dolo 650", manufacturer: "Micro Labs", generic: "Paracetamol", mrp: 31.5, ptr: null, ptc: null, quantity: 240 },
    { id: "d2", name: "Amoxicillin 500mg Capsule", brand: "Mox 500", manufacturer: "Cipla", generic: "Amoxicillin", mrp: 85.0, ptr: null, ptc: null, quantity: 120 },
    { id: "d3", name: "Cetirizine 10mg Tablet", brand: "Cetzine", manufacturer: "Dr Reddy's", generic: "Cetirizine", mrp: 28.0, ptr: null, ptc: null, quantity: 90 },
    { id: "d4", name: "Pantoprazole 40mg Tablet", brand: "Pan 40", manufacturer: "Sun Pharma", generic: "Pantoprazole", mrp: 112.0, ptr: null, ptc: null, quantity: 60 },
    { id: "d5", name: "ORS Powder Sachet", brand: "Electral", manufacturer: "FDC", generic: "Oral Rehydration Salts", mrp: 22.0, ptr: null, ptc: null, quantity: 150 },
  ],
  products: [
    { id: "p1", category: "Joint Pain", name: "Tendiser Tablets for Cartilage Development", sellingPrice: 150, mrp: 190, description: "Chondroitin Sulphate + Collagen Peptides Type-1.", outOfStock: true, imageMime: null, imageUrl: null, imageVersion: 0 },
    { id: "p2", category: "Joint Pain", name: "Vithoba Stay Active Pain Relief Oil", sellingPrice: 115, mrp: 131, description: "Ayurvedic roll-on for joint, muscle & back pain.", outOfStock: false, imageMime: null, imageUrl: null, imageVersion: 0 },
    { id: "p3", category: "Joint Pain", name: "Magtronium Ultra Tablets", sellingPrice: 450, mrp: 590, description: "5-in-1 magnesium formula with Vitamin D3 & K2-7.", outOfStock: false, imageMime: null, imageUrl: null, imageVersion: 0 },
    { id: "p4", category: "Protein Powder", name: "Whey Protein Isolate 1kg", sellingPrice: 1899, mrp: 2499, description: "24g protein per scoop, chocolate.", outOfStock: false, imageMime: null, imageUrl: null, imageVersion: 0 },
    { id: "p5", category: "Protein Powder", name: "Plant Protein 500g", sellingPrice: 849, mrp: 999, description: null, outOfStock: false, imageMime: null, imageUrl: null, imageVersion: 0 },
    { id: "p6", category: "Diabetic Care", name: "Sugar-Free Health Drink 400g", sellingPrice: 320, mrp: 399, description: "No added sugar; for diabetic diets.", outOfStock: false, imageMime: null, imageUrl: null, imageVersion: 0 },
  ],
};

/**
 * Slug of a live store to showcase on the homepage and design gallery: prefers
 * `sunrise-medical`, then the oldest published store, else `null` (callers fall
 * back to the static sample routes under `/templates/preview/[template]`).
 */
export async function findExampleStoreSlug(): Promise<string | null> {
  const demo = await prisma.store.findFirst({
    where: { slug: "sunrise-medical", published: true },
    select: { slug: true },
  });
  if (demo) return demo.slug;

  const anyPublished = await prisma.store.findFirst({
    where: { published: true },
    orderBy: { createdAt: "asc" },
    select: { slug: true },
  });
  return anyPublished?.slug ?? null;
}
