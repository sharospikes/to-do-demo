import "./globals.css";
import { ReactNode } from "react";

export const metadata = {
  title: "Smart To-Do",
  description: "Priority-aware to-do app MVP"
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
