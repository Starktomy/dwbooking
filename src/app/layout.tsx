import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "网点预约系统",
  description: "Multi-branch appointment system",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
