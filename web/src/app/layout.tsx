/**
 * [Root Layout] Layout gốc của ứng dụng Next.js
 * Mục đích: Khai báo font chữ (Plus Jakarta Sans, JetBrains Mono), metadata SEO và nạp CSS toàn cục cho toàn bộ hệ thống.
 */

import type { Metadata } from "next";
import { Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import { WorkspaceProvider } from "@/components/workspace/WorkspaceProvider";
import NotificationHost from "@/components/workspace/NotificationHost";
import { AccountSecurityModalHost } from "@/features/auth";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin", "vietnamese"],
  variable: "--font-plus-jakarta",
  weight: ["400", "500", "600", "700", "800"],
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin", "vietnamese"],
  variable: "--font-jetbrains-mono",
  weight: ["400", "600", "700"],
});

export const metadata: Metadata = {
  title: "RASora – Hệ thống Lọc Nước Tuần Hoàn RAS & Nền tảng Thiết kế 2D/3D",
  description:
    "Khám phá cấu tạo 6 công đoạn hệ thống lọc nước tuần hoàn RAS cho nuôi trồng thủy sản nước ngọt, tiêu chí giá thành theo quy mô bể 10–90m³ và nền tảng thiết kế mô phỏng AI RASora.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="vi"
      className={`${plusJakarta.variable} ${jetbrainsMono.variable}`}
    >
      <body className="font-sans antialiased">
        <WorkspaceProvider>
          {children}
          <AccountSecurityModalHost />
          <NotificationHost />
        </WorkspaceProvider>
      </body>
    </html>
  );
}

