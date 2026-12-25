import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AFT ToDo — Make room for what matters",
  description: "A simple, focused space to organise your tasks.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
