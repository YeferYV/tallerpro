import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { ToastHost } from "@/components/ui/toast-host";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "TallerPro · Sistema de Gestión Automotriz",
    template: "%s · TallerPro",
  },
  description:
    "Plataforma de gestión integral para talleres automotrices: órdenes de trabajo, clientes, almacén, personal, finanzas y reportes.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#f8fafc",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es" className={inter.variable}>
      <body className="min-h-screen bg-surface font-sans text-on-surface antialiased">
        {children}
        <ToastHost />
      </body>
    </html>
  );
}
