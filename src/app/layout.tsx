import type { Metadata } from "next";
import "./globals.css";
import { publicBaseUrl } from "@/lib/baseUrl";

export const metadata: Metadata = {
  // Absolute base for canonical / og:image URLs (WhatsApp needs absolute ones).
  metadataBase: new URL(publicBaseUrl()),
  title: "MediStore Compliance",
  description:
    "FSDA-compliant public websites for medical stores in Uttar Pradesh.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased">
        {children}
      </body>
    </html>
  );
}
