import "./globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Reserva BM/RS",
  description: "Simulador de reserva para policiais militares do Rio Grande do Sul",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
