# Đặc tả Dự án RASora (Tổng hợp từ Phiếu ĐK & Mainflow)

## 1. Tác nhân hệ thống (Actors)
1. **Customer (C – Khách hàng):**
   - Đăng ký / đăng nhập tài khoản.
   - Tạo yêu cầu xây dựng hệ thống RAS thông qua form tương tác với AI.
   - Xem bản thiết kế được phát hành (2D/3D, mô phỏng, tóm tắt chất lượng, mô tả vấn đề hệ thống giải quyết).
   - Phản hồi điều chỉnh theo thực tế hoặc xác nhận đồng ý (kèm xác nhận Policy).
   - Mua linh kiện/thiết bị đề xuất (nếu còn hàng trong kho), thanh toán, chọn tự nhận hàng hoặc giao hàng (theo dõi shipper).
2. **Designer (D – Người thiết kế):**
   - Quản lý thư viện "Mô hình của tôi" (tạo mới, nhân bản, đổi tên, lưu trữ, khôi phục, nhập/xuất JSON & CSV, sao lưu `.rasvault`).
   - Tiếp nhận yêu cầu thiết kế đã được AI phân tích từ Customer.
   - Thiết kế hệ thống RAS (2D/3D): xử lý nước, tách phân/cặn, lọc vi sinh, cấp oxy/khử khí, bơm & đường ống.
   - Lưu nháp (Draft) để thiết kế tiếp hoặc Xác nhận gửi AI kiểm tra chất lượng.
   - Sửa lỗi theo báo cáo AI, giải trình cảnh báo (Warning) và phát hành phiên bản bất biến cho Customer; tiếp nhận feedback để tạo phiên bản mới (A1 -> A2...).
3. **Admin (AD – Quản trị viên):**
   - Quản lý tài khoản đám mây và phân quyền.
   - Quản lý danh mục thiết bị mẫu (9 nhóm), kịch bản mẫu, bộ quy tắc kiểm tra (có phiên bản) và cấu hình dịch vụ AI.
   - **Quản lý kho linh kiện (Warehouse):** nhận cảnh báo từ hệ thống khi thiết bị/component hết hàng để nhập hàng bổ sung.
   - Xem nhật ký quản trị và thống kê tổng hợp.
4. **AI System / AI Design Verifier:**
   - **Intake Assistant:** Hỗ trợ Customer điền đủ requirement qua form, phân tích yêu cầu và chuyển thành brief kỹ thuật cho Designer.
   - **AI Design Verifier:** Kiểm tra chất lượng thiết kế (dựa trên bộ quy tắc nội bộ + mô phỏng các tình huống xấu như tắt bơm, mất điện, dừng lọc cặn, suy giảm vi sinh), giải thích lỗi có dẫn chứng ID đối tượng/bằng chứng và đề xuất hướng sửa cho Designer.
   - Không tự sửa mô hình, không bỏ qua lỗi chặn (Blocking issue), không tự phát hành thay Designer.

---

## 2. Mainflow Nghiệp vụ Chi tiết

### Happy Case
1. **Đăng nhập & Khởi tạo yêu cầu:**
   - `C` đăng ký / đăng nhập vào nền tảng.
   - `C` tạo yêu cầu build hệ thống RAS thông qua **form tương tác với AI** (mặt bằng, loại cá, quy mô nuôi, ngân sách dự kiến, ghi chú).
   - `AI` kiểm tra tính đầy đủ của requirement -> phân tích và gửi yêu cầu thiết kế cho `D`.
2. **Thiết kế & Kiểm tra chất lượng:**
   - `D` nhận yêu cầu và thiết kế hệ thống lọc nước (xử lý nước, tách phân/cặn, lọc vi sinh, oxy/khử khí, thủy lực).
   - `D` có thể **Lưu nháp (Draft)** để tiếp tục chỉnh sửa sau, hoặc **Xác nhận (Submit/Verify)** để kiểm tra.
   - `AI` kiểm tra chất lượng hệ thống, bao gồm chạy/đối chiếu các **tình huống xấu (worst-case scenarios)** -> trả danh sách phát hiện (Blocking / Warning / Suggestion / Unable to verify) cho `D` sửa và kiểm tra lại đến khi đạt điều kiện phát hành.
3. **Bàn giao & Xác nhận Policy:**
   - `D` phát hành bản final (bất biến) gửi `C`, kèm **mô tả hệ thống giải quyết được vấn đề gì** và tóm tắt chất lượng.
   - Nếu `C` **đồng ý**: bắt buộc xác nhận **Policy** (đảm bảo `C` đã đọc kỹ thông số, giới hạn và không khiếu nại vô căn cứ khi vận hành thực tế).
4. **Báo giá, Kiểm tra kho & Thanh toán / Giao hàng:**
   - Hệ thống tính tiền và đề xuất bán các **components (thiết bị/vật tư)** thuộc bản thiết kế. `C` có quyền chọn mua hoặc không mua.
   - **(1.2) Nếu `C` mua components:** Hệ thống kiểm tra **Warehouse (Kho)**:
     - Còn hàng -> đề xuất/tiến hành đặt mua.
     - Hết hàng -> không đề xuất bán món hết / báo trạng thái hết hàng, đồng thời **(3) gửi cảnh báo cho `AD` nhập hàng**.
   - `C` đồng ý đơn hàng -> tiến hành **Payment (Thanh toán)** và chọn **Shipping**:
     - Tự nhận hàng (Self-pickup), hoặc
     - Giao hàng (Shipping) -> hỗ trợ **Tracking shipper (optional)**.

### Nhánh rẽ (2) – Khách hàng không đồng ý
- `C` gửi **feedback** chi tiết các điểm cần thay đổi dựa trên tình hình thực tế của khách hàng (gắn với đúng phiên bản đã gửi, không làm thay đổi lịch sử bản cũ).
- `D` tiếp nhận feedback -> chỉnh sửa trên bản nháp mới -> lặp lại quy trình kiểm tra chất lượng bằng `AI` -> phát hành phiên bản mới bàn giao lại cho `C`.

---

## 3. Các Mô-đun Kỹ thuật Cốt lõi (Theo Phiếu ĐK)
- **9 nhóm thiết bị chuẩn:**
  1. Bể tròn (Round Tank)
  2. Bể chữ nhật (Rectangular Tank)
  3. Bể lắng (Settling Basin)
  4. Drum Filter (Lọc trống / lọc cặn cơ học)
  5. Lọc vi sinh (Biofilter)
  6. Bồn bơm (Pump Sump)
  7. Bơm nước (Water Pump)
  8. Máy sục khí (Aerator / Blower)
  9. Tháp khử khí (Degassing Tower)
- **Editor 2D/3D đồng bộ:** 2D (SVG, kéo thả, lưới, xoay, nhân bản, chỉnh thông số) <-> 3D (Three.js, chỉnh cao độ).
- **Bộ tính toán (Calculator):** Thể tích nước, sinh khối, thức ăn, tải TAN-N, năng lực xử lý giá thể, nhu cầu/cấp oxy (DO), cột áp & tổn thất đường ống (tự chảy, có áp, khí, xả), điểm làm việc bơm, điện năng & chi phí điện.
- **Mô phỏng vận hành (Web Worker):** Bình thường, tắt bơm, tắt khí, mất điện, dừng lọc cặn, giảm khả năng vi sinh; theo dõi mực nước, DO, TAN-N, cặn, hoạt tính vi sinh; phát hiện tràn/cạn/dòng ngược/vượt ngưỡng.
- **Lưu trữ & Bảo mật:** Chế độ cục bộ mã hóa (IndexedDB + AES-256-GCM + PBKDF2-SHA256, file `.rasvault`, JSON/CSV) và chế độ đám mây (Firebase Auth / Firestore + Backend).

> **Lưu ý đối chiếu phạm vi:** Trong Phiếu ĐK gốc, phần thanh toán và kho hàng được ghi ngoài phạm vi ban đầu, nhưng đã được bổ sung vào Mainflow mới (báo giá linh kiện, kiểm tra warehouse, cảnh báo Admin nhập hàng, thanh toán & shipping/tracking). Khi dựng bản web demo & mock data, chúng ta sẽ hỗ trợ đầy đủ cả phần thiết kế/mô phỏng/AI Verifier lẫn luồng Warehouse + Checkout/Shipping để phục vụ demo trọn vẹn.

