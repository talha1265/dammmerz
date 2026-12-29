import type { Metadata, Viewport } from "next";
import { Inter, Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-sans",
  display: "swap",
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
  variable: "--font-display",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "DAMMERZ | AI-Powered Business Management Application",
  description:
    "AI-Powered Business Operations & ERP/CRM — Business Management Application for Indian product, manufacturing, retail, and project-based enterprises with GST billing, multi-warehouse inventory, workforce payroll, daily site reporting, and WhatsApp executive control.",
  manifest: "/manifest.json",
  icons: {
    icon: "/icon.svg",
    apple: "/icon.svg",
  },
  openGraph: {
    title: "DAMMERZ — AI-Powered Business Management Application",
    description:
      "AI-Powered Business Operations & ERP/CRM. Business Management Application unifying GST invoicing, multi-branch inventory, workforce attendance & payroll, daily site reporting, and WhatsApp executive approvals.",
    siteName: "DAMMERZ",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "DAMMERZ — AI-Powered Business Management Application",
    description:
      "AI-Powered Business Operations & ERP/CRM — Business Management Application for Indian product, retail, manufacturing & project enterprises.",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "DAMMERZ",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
  themeColor: "#0f172a",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${plusJakarta.variable} ${jetbrainsMono.variable}`}>
      <body className="min-h-[100dvh] bg-[#fbfbfc] font-sans text-slate-900 antialiased selection:bg-slate-900 selection:text-white">
        {children}
      </body>
    </html>
  );
}
