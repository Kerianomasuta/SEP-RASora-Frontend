/**
 * [Route Page] Trang chủ mặc định (/)
 * Mục đích: File định tuyến App Router hiển thị trang giới thiệu RasLandingPage; không chứa logic nghiệp vụ hay gọi API.
 */

import { RasLandingPage } from "@/features/landing";

export default function HomePage() {
  return <RasLandingPage />;
}
