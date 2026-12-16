/**
 * [Route Page] Không gian Quản trị viên (/admin)
 * Mục đích: File định tuyến App Router hiển thị màn hình quản trị AdminWorkspace; chỉ khai báo metadata và routing.
 */

import type { Metadata } from "next";
import { AdminWorkspace } from "@/features/admin";

export const metadata: Metadata = {
  title: "RASora – Admin Console",
  description:
    "Quản lý tài khoản, kho thiết bị đối tác, đơn hàng và thống kê doanh thu hệ thống RASora.",
};

export default function AdminPage() {
  return <AdminWorkspace />;
}
