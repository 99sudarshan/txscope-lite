import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "TXScope — Transaction Debugger",
  description: "Inspect Ethereum and Base transaction fundamentals.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="flex min-h-full flex-col bg-[#08111f] font-sans text-[#e6edf7]">
        {children}
      </body>
    </html>
  );
}
