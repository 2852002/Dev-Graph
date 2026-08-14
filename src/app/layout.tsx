import type { Metadata } from "next";
import { Nav } from "@/components/Nav";
import "./globals.css";

export const metadata: Metadata = {
  title: "SupplyLens — Open-Source Supply Chain Explorer",
  description:
    "Explore package dependencies, maintainer bus-factor risk, vulnerability blast radius and circular dependencies as a graph, backed by CognoDB.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Nav />
        <main className="mx-auto max-w-6xl px-6 py-8">{children}</main>
        <footer className="mx-auto max-w-6xl px-6 py-10 text-xs text-[var(--color-text-faint)]">
          SupplyLens — a graph-database demo built on CognoDB.
        </footer>
      </body>
    </html>
  );
}
