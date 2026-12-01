import type { Metadata } from "next";
import "./globals.css";
import Navigation from "@/components/ui/Navigation";
import Footer from "@/components/ui/Footer";

export const metadata: Metadata = {
  title: "Select Group (Pty) Ltd | Civil & Structural Engineering Consultants",
  description: "Select Group is a premier Consulting Civil and Structural Engineering firm based in Nelspruit, Mpumalanga. Registered with ECSA and NHBRC, providing professional engineering solutions across Mpumalanga, KwaZulu-Natal, Gauteng, and Limpopo.",
  keywords: "civil engineering, structural engineering, consulting engineer, ECSA registered, Nelspruit, Mpumalanga, engineering consultancy, Select Group",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-[var(--warm-cream)]">
        <Navigation />
        <main className="flex-1">{children}</main>
        <Footer />
      </body>
    </html>
  );
}