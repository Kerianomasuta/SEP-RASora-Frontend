/**
 * [Route Page] Trang làm việc Lead Designer (/lead)
 * Mục đích: File định tuyến App Router hiển thị màn hình điều phối LeadDesignerConsole; chỉ định nghĩa metadata và routing.
 */

import type { Metadata } from "next";
import { LeadDesignerConsole } from "@/features/lead-designer";

export const metadata: Metadata = {
  title: "RASora – Lead Designer Console",
  description:
    "Không gian điều phối job, kiểm duyệt bản vẽ RAS theo báo cáo AI, đối chiếu linh kiện phát sinh và quản lý tải Designer.",
};

export default function LeadDesignerPage() {
  return <LeadDesignerConsole />;
}
