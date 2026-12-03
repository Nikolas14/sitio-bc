import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { ToastProvider } from "@/components/Toast/Toast";
import { ConfiguracoesProvider } from "@/hooks/useConfiguracoes";
import { UsuarioProvider } from "@/hooks/useUsuario";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Sitio BC",
  description: "Controle de estoque",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-br">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <ToastProvider>
          <UsuarioProvider>
            <ConfiguracoesProvider>{children}</ConfiguracoesProvider>
          </UsuarioProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
