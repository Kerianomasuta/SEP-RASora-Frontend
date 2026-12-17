/**
 * [Route Page] Cổng Khách hàng (/customer)
 * Mục đích: File định tuyến App Router hiển thị không gian làm việc CustomerWorkspace; chỉ khai báo metadata và routing.
 */

import type { Metadata } from "next";
import { CustomerWorkspace } from "@/features/customer";

export const metadata: Metadata = {
  title: "RASora – Cổng Khách hàng",
  description:
    "Tạo yêu cầu thiết kế RAS, xem bản vẽ 2D/3D đã bàn giao và đặt mua thiết bị từ kho gần nhất.",
};

export default function CustomerPage() {
  return <CustomerWorkspace />;
}
