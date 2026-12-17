/**
 * [Route Page] Trang đăng nhập & đăng ký (/login)
 * Mục đích: File định tuyến App Router hiển thị LoginView; chỉ đảm nhiệm tầng routing và metadata.
 */

import type { Metadata } from "next";
import { LoginView } from "@/features/auth";

export const metadata: Metadata = {
  title: "RASora – Đăng nhập",
  description:
    "Đăng nhập hoặc đăng ký tài khoản RASora bằng email/mật khẩu hoặc Google.",
};

export default function LoginPage() {
  return <LoginView />;
}
