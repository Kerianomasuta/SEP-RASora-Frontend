# RASora Web Frontend – Feature-Based Architecture & AI Coding Guidelines

> **BẮT BUỘC DÀNH CHO AI & DEVELOPER:**  
> Mọi thay đổi liên quan đến **gọi API (tích hợp Backend)**, **thêm tính năng mới**, hoặc **chỉnh sửa UI** trong thư mục `web/` **PHẢI** tuân thủ tuyệt đối kiến trúc **Feature-Based** và các quy tắc trong tài liệu này.

---

## 1. Thông tin kỹ thuật nhanh

- **Framework:** Next.js 16 (App Router) + React 19 + TypeScript (`strict: true`)
- **Styling:** Tailwind CSS v4 (`src/app/globals.css`) + CSS Modules khi cần
- **3D Engine:** Three.js (`src/components/ras-viewer/three/`)
- **Cổng chạy mặc định:** **`5000`**
- **Lệnh thao tác (chạy bên trong `web/`):**
  ```powershell
  cd web
  npm run dev      # http://localhost:5000
  npm test         # node --test "tests/*.test.mjs"
  npx tsc --noEmit # Kiểm tra TypeScript
  npm run build    # Build production
  ```

---

## 2. Cấu trúc thư mục chuẩn (Feature-Based)

```text
web/
├── public/                     # Tài nguyên tĩnh (images, videos, icons)
├── tests/                      # Unit test (*.test.mjs)
└── src/
    ├── app/                    # [ROUTING LAYER ONLY] App Router pages, layout, globals.css
    │   ├── layout.tsx          # Layout gốc (font, metadata, WorkspaceProvider, AccountSecurityModalHost)
    │   ├── page.tsx            # Trang giới thiệu sản phẩm (/)
    │   ├── globals.css
    │   ├── api/auth/session/route.ts # BFF đọc HttpOnly JWT cookie trả metadata phiên an toàn
    │   ├── login/page.tsx      # Đăng nhập / Đăng ký (/login)
    │   ├── auth/google/callback/page.tsx # Nhận callback Google OAuth2 (/auth/google/callback)
    │   ├── reset-password/page.tsx # Đặt lại mật khẩu từ link email (/reset-password?uuid=...)
    │   ├── customer/page.tsx   # Cổng Khách hàng (/customer)
    │   ├── designer/page.tsx   # Không gian thiết kế 2D/3D (/designer)
    │   ├── lead/page.tsx       # Không gian Lead Designer (/lead)
    │   └── admin/page.tsx      # Bảng quản trị Admin (/admin)
    │
    ├── features/               # [CORE] Tổ chức theo từng nghiệp vụ (Feature)
    │   ├── landing/            # Trang giới thiệu RASora 3D & ước tính quy mô
    │   ├── auth/               # Đăng ký, đăng nhập, OTP, OAuth2, đổi mật khẩu
    │   ├── customer/           # Tạo yêu cầu RAS, xem bản vẽ, duyệt Policy, đơn hàng
    │   ├── designer/           # Không gian thiết kế, quản lý mô hình, mô phỏng, AI Verifier
    │   ├── lead-designer/      # Phân công job (< 3 slot), cổng duyệt AI QA, đối chiếu BOM delta
    │   ├── admin/              # Quản lý user, kho/shop, đơn hàng, doanh thu, cảnh báo nhập kho
    │   └── <feature-name>/     # Cấu trúc chuẩn cho MỖI feature mới/mở rộng:
    │       ├── api/            # Hàm gọi HTTP API thuần (không dùng React hook)
    │       ├── hooks/          # Custom hooks (quản lý loading/error/data, mutation, form)
    │       ├── components/     # UI component nội bộ chỉ thuộc feature này
    │       ├── tabs/           # Các màn hình/tab lớn của feature (nếu có)
    │       ├── types/          # Interface/DTO riêng của feature (hoặc file types.ts)
    │       ├── utils/          # Mapper (DTO -> ViewModel), validator, formatter thuần
    │       └── index.ts        # Public API (barrel file) export ra ngoài
    │
    ├── components/             # [SHARED UI] Component dùng chung giữa >= 2 features
    │   ├── common/             # Modal, ProfileModal, RasoraLogo...
    │   ├── workspace/          # WorkspaceProvider, RoleLayoutShell, AppHeader
    │   └── ras-viewer/         # Bộ hiển thị RAS 2D/3D dùng chung (Canvas2D, Viewport3D, three/)
    │
    ├── lib/                    # [INFRASTRUCTURE & DOMAIN ENGINES] Không gắn với UI cụ thể
    │   ├── api/                # HTTP client dùng chung (client.ts, error.ts, endpoints.ts)
    │   ├── accounts.ts
    │   ├── autoFix.ts
    │   ├── orderQuote.ts
    │   ├── rasEngine.ts
    │   └── storage.ts
    │
    ├── types/                  # [SHARED TYPES] Domain models dùng xuyên suốt app (ras.ts, api.ts)
    └── data/                   # Mock data & cấu hình tĩnh (chỉ dùng cho demo/fallback)
```

---

## 3. Quy tắc phụ thuộc (Dependency Rules — KHÔNG ĐƯỢC VI PHẠM)

Luồng import chỉ được đi **một chiều**:

```text
src/app/  ──▶  src/features/<feature>  ──▶  src/components/common/
                                       ──▶  src/lib/
                                       ──▶  src/types/
```

1. **`src/app/` chỉ làm nhiệm vụ routing:** `page.tsx` chỉ lắp ghép component từ `src/features/` hoặc `src/components/`. **CẤM** viết `fetch()`, state phức tạp hay business logic trực tiếp trong `src/app/`.
2. **Cô lập giữa các features:** `features/A` **KHÔNG** import sâu vào nội bộ `features/B/components/...` hay `features/B/api/...`. Nếu cần dùng chéo:
   - Chỉ import qua `features/B/index.ts`, **hoặc**
   - Đưa phần dùng chung xuống `src/components/common/`, `src/lib/`, hoặc `src/types/`.
3. **Không import ngược:** `src/components/common/`, `src/lib/`, `src/types/` **CẤM** import từ `src/features/` hay `src/app/`.
4. **Giữ `WorkspaceProvider` mỏng:** Khi thêm tính năng hay tích hợp API mới, đặt state/handler vào đúng `src/features/<feature>/` thay vì nhồi thêm logic nghiệp vụ riêng của từng role vào `WorkspaceProvider.tsx`.

---

## 4. Quy chuẩn gọi API (Bắt buộc khi prompt AI tích hợp Backend)

### 4.1. Dùng duy nhất 1 HTTP Client (`src/lib/api/client.ts`)
- **CẤM** gọi `fetch("http://localhost:3000/...")` rải rác trong component.
- Base URL luôn đọc từ biến môi trường: `process.env.NEXT_PUBLIC_API_URL` (khai báo mẫu trong `web/.env.example`, không hardcode domain/secret).
- Mọi request đi qua `apiClient` trong `src/lib/api/client.ts` để thống nhất:
  - Header `Content-Type: application/json` và `Authorization: Bearer <token>` (hoặc `credentials: "include"` theo cơ chế Auth của BE).
  - Bắt lỗi HTTP (`4xx`/`5xx`) và ném ra `ApiError` có cấu trúc `{ status, code, message, details }`.
  - Hỗ trợ `AbortSignal` khi hủy request lúc unmount/chuyển tab.

### 4.2. Tách rõ 4 lớp cho MỖI API flow
Khi tích hợp 1 endpoint mới cho feature `<feature>`, AI **phải** tách thành 4 phần:

1. **Types / DTO (`src/features/<feature>/types.ts` hoặc `types/`):**
   - Định nghĩa rõ `RequestDto`, `ResponseDto` (khớp đúng schema Backend) và `ViewModel` (nếu UI cần định dạng khác).
2. **API Service thuần (`src/features/<feature>/api/<domain>.api.ts`):**
   - Chỉ chứa các hàm `async` gọi `apiClient` và trả về dữ liệu typed.
   - **KHÔNG** gọi React hooks, `useState`, `toast`, `router`, hay `localStorage` UI ở lớp này.
3. **Custom Hook (`src/features/<feature>/hooks/use<Action>.ts`):**
   - Quản lý `data`, `isLoading`, `error` và hàm thực thi (`execute` / `mutate` / `refetch`).
   - Gọi hàm từ `api/` và mapper từ `utils/` (nếu cần chuyển đổi DTO → UI model).
4. **UI Component (`src/features/<feature>/components/` hoặc `tabs/`):**
   - Chỉ gọi custom hook và render đủ **4 trạng thái**: **Loading**, **Error** (có nút thử lại nếu là GET), **Empty**, và **Success**.

### 4.3. Mẫu code chuẩn khi gọi API

```ts
// 1. src/features/customer/types.ts
export interface CreateRasRequestDto {
  fishSpecies: string;
  scaleKg: number;
  areaDimensions: string;
  budget: number;
  notes?: string;
}

export interface RasRequestResponseDto {
  id: string;
  status: "awaiting_deposit" | "deposit_paid" | "in_design";
  designFeeTotal: number;
}
```

```ts
// 2. src/features/customer/api/request.api.ts
import { apiClient } from "@/lib/api/client";
import type { CreateRasRequestDto, RasRequestResponseDto } from "../types";

export function createRasRequest(
  payload: CreateRasRequestDto,
  signal?: AbortSignal,
) {
  return apiClient.post<RasRequestResponseDto>("/api/v1/ras-requests", payload, {
    signal,
  });
}
```

```ts
// 3. src/features/customer/hooks/useCreateRasRequest.ts
"use client";

import { useState } from "react";
import { createRasRequest } from "../api/request.api";
import type { CreateRasRequestDto, RasRequestResponseDto } from "../types";

export function useCreateRasRequest() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (
    payload: CreateRasRequestDto,
  ): Promise<RasRequestResponseDto | null> => {
    setIsLoading(true);
    setError(null);
    try {
      return await createRasRequest(payload);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể gửi yêu cầu.");
      return null;
    } finally {
      setIsLoading(false);
    }
  };

  return { submit, isLoading, error };
}
```

### 4.4. Quy tắc chuyển đổi từ Mock Data sang Real API
- Không xóa đột ngột dữ liệu trong `src/data/` nếu các màn hình khác còn đang dùng để demo.
- Nếu cần chạy song song mock & real API, tách adapter ngay trong `src/features/<feature>/api/` theo cờ `process.env.NEXT_PUBLIC_USE_MOCK === "true"`.

---

## 5. Quy chuẩn chỉnh sửa & xây dựng UI

1. **Tôn trọng Design System hiện có:**
   - Luôn kiểm tra token màu sắc, font chữ, spacing trong `design-system/` và `web/src/app/globals.css` (palette `aqua-*`, surface, typography) trước khi viết class Tailwind mới.
   - Không tự chế màu hex tùy tiện nếu hệ thống đã có token tương ứng.
2. **Server Component vs Client Component:**
   - Mặc định trang trong `src/app/` là Server Component.
   - Chỉ gắn `"use client"` tại component tương tác ở tầng lá trong `src/features/<feature>/` hoặc `src/components/`.
3. **Giữ Component gọn và dễ bảo trì:**
   - Mỗi component UI chỉ làm 1 trách nhiệm rõ ràng (nên giữ dưới ~250 dòng).
   - Nếu 1 tab/form có nhiều khối phức tạp → tách các khối con vào `src/features/<feature>/components/` và đưa logic xử lý sang `hooks/` hoặc `utils/`.
   - Không viết logic tính toán nghiệp vụ (tính giá, kiểm tra RAS, validate phức tạp) trực tiếp trong JSX; đưa vào `utils/` hoặc `src/lib/`.
4. **Trải nghiệm & Accessibility cơ bản:**
   - Nút bấm không submit form luôn có `type="button"`; nút chỉ có icon luôn có `aria-label`.
   - Disable nút submit và hiển thị trạng thái đang xử lý khi `isLoading === true` để tránh bấm đúp gửi 2 request.
   - Đảm bảo responsive trên cả màn hình desktop và mobile (`sm:`, `md:`, `lg:`).

---

## 6. Quy ước đặt tên (Naming Conventions)

| Loại file / đối tượng | Quy ước | Ví dụ |
| --- | --- | --- |
| Thư mục feature | `kebab-case` | `features/customer/`, `features/order-checkout/` |
| React Component | `PascalCase.tsx` | `OrderSummaryCard.tsx`, `CreateRequestTab.tsx` |
| API service | `<domain>.api.ts` | `auth.api.ts`, `orders.api.ts` |
| Custom Hook | `use<Name>.ts` | `useCustomerOrders.ts`, `useCreateRasRequest.ts` |
| Utils / Mappers | `camelCase.ts` | `orderMapper.ts`, `validators.ts` |
| Types | `types.ts` hoặc `<domain>.types.ts` | `features/customer/types.ts` |
| Unit tests | `<module>.test.mjs` | `web/tests/orderQuote.test.mjs` |

### 6.1. Quy tắc bắt buộc ghi chú đầu file (File-Purpose Header Note)

Mọi file `.ts` / `.tsx` trong `web/src/` (khi tạo mới hoặc chỉnh sửa) **BẮT BUỘC** phải có khối comment ngắn ở đầu file nêu rõ **loại file** và **nhiệm vụ chính** để bất kỳ dev hoặc AI nào mở file lên đều biết ngay file đó dùng để làm gì (chứa UI component, gọi API, custom hook, định nghĩa type, hay xử lý logic):

- Nếu file có `"use client";` → giữ `"use client";` ở dòng 1, đặt khối chú thích ngay bên dưới.
- Nếu là file thuần Server / TS không có `"use client";` → đặt khối chú thích ngay từ dòng 1.
- Các nhãn `[Loại file]` chuẩn dùng thống nhất:
  - `[Route Page]` / `[Root Layout]` — File định tuyến / layout Next.js trong `src/app/`
  - `[UI Component]` — Component giao diện (shared, feature, tab, modal)
  - `[API Service]` / `[API / Mock Data]` — Hàm gọi HTTP API hoặc dữ liệu mẫu giả lập
  - `[Custom Hook]` — Hook quản lý state, gọi API, điều phối nghiệp vụ
  - `[Types / DTO]` — Khai báo interface, type, DTO
  - `[Utility / Helper]` — Hàm tiện ích thuần (format, validate, tính toán nhỏ)
  - `[Domain Engine]` — Logic nghiệp vụ lõi (mô phỏng RAS, Auto-Fix, báo giá, tài khoản, storage)
  - `[3D Scene]` — Module dựng hình & điều khiển cảnh 3D (Three.js)
  - `[Barrel Export]` — File `index.ts` gom export public của feature

**Mẫu chuẩn:**

```ts
"use client";

/**
 * [UI Component] Thanh tiêu đề khu vực Lead Designer
 * Mục đích: Hiển thị logo, thông tin tài khoản hiện tại và hộp thông báo của Lead Designer.
 */
```

```ts
/**
 * [API Service] Gọi API yêu cầu thiết kế RAS
 * Mục đích: Cung cấp các hàm async gọi apiClient để tạo mới và truy vấn danh sách yêu cầu RAS.
 */
```

---

## 7. Checklist AI bắt buộc kiểm tra trước khi báo xong

Trước khi kết thúc bất kỳ task nào (gọi API hoặc sửa UI), AI **phải** tự rà soát:

- [ ] File mới đã đặt đúng `src/features/<feature>/{api,hooks,components,tabs,types,utils}` chưa?
- [ ] Mọi file `.ts`/`.tsx` mới tạo hoặc vừa sửa trong `web/src/` đã có chú thích đầu file `[Loại file]` + `Mục đích` chưa?
- [ ] Không có lời gọi `fetch()` trực tiếp trong UI component hoặc trong `src/app/`?
- [ ] Không có import chéo trái chiều (không import sâu vào nội bộ feature khác; `lib/` và `components/common/` không import từ `features/`)?
- [ ] UI xử lý đủ trạng thái `loading` / `error` / `empty` / `success` và không dùng `any`?
- [ ] Đã chạy kiểm tra trong thư mục `web/`:
  - `npx tsc --noEmit` → **0 lỗi**
  - `npm test` → **pass 100%**
  - `npm run build` (khi có thay đổi lớn về routing/config/import) → **build thành công**

---

## 8. Mẫu Prompt gợi ý khi làm việc với AI

Copy nhanh một trong 2 mẫu dưới đây mỗi khi giao việc cho AI:

**Mẫu 1 – Khi gọi API / nối Backend:**
> Đọc kỹ và tuân thủ nghiêm ngặt `@web/README.md` (Feature-Based).  
> Tích hợp API `[METHOD] /api/v1/...` cho feature `[auth / customer / designer / admin]`.  
> Request: `{ ... }`, Response: `{ ... }`.  
> Tách đủ `types`, `api/`, `hooks/`, cập nhật UI đủ trạng thái loading/error/empty, sau đó chạy `npx tsc --noEmit` và `npm test` trong `web/`.

**Mẫu 2 – Khi sửa hoặc tạo mới UI:**
> Đọc kỹ và tuân thủ nghiêm ngặt `@web/README.md` (Feature-Based) và design token trong `web/src/app/globals.css`.  
> Sửa/tạo UI cho `[màn hình / tab]` trong feature `[tên feature]`: `[mô tả chi tiết]`.  
> Tách component con gọn gàng trong `features/<feature>/components/`, giữ `WorkspaceProvider.tsx` mỏng, chạy `npx tsc --noEmit` để kiểm tra.
