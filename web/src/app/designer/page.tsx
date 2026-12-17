/**
 * [Route Page] Không gian thiết kế Designer (/designer)
 * Mục đích: File định tuyến App Router hiển thị không gian làm việc DesignerWorkspace; chỉ khai báo metadata và routing.
 */

import type { Metadata } from "next";
import { DesignerWorkspace } from "@/features/designer";

export const metadata: Metadata = {
  title: "RASora – Designer Workspace",
  description:
    "Thiết kế mặt bằng RAS 2D/3D, chạy mô phỏng 6 kịch bản sự cố, kiểm định AI Verifier và phát hành phiên bản.",
};

export default function DesignerPage() {
  return <DesignerWorkspace />;
}
