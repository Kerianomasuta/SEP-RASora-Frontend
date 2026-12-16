# RASora Mobile (React Native + Expo + TypeScript)

Ứng dụng di động dành cho Khách hàng của nền tảng **RASora**, đồng bộ trực tiếp kiểu dữ liệu (`src/models/ras.ts`), hệ thống thiết kế Aqua (`design-system/rasora/MASTER.md`), và engine hiển thị 3D Three.js (`web/src/features/designer/three/RasScene.ts`) từ Web Frontend.

## Cấu trúc thư mục

```text
mobile/
├── src/                  # SOURCE CODE CHÍNH
│   ├── screens/          # Các màn hình (Login, DrawingViewer, RequestSummary, OrdersBom, Account)
│   ├── components/       # Component tái sử dụng (Logo, Card, 2D/3D Viewport, Modals, Panels)
│   ├── navigation/       # Điều hướng (RootNavigator, CustomerTabNavigator)
│   ├── services/         # Gọi API & mock data (apiClient, authService, customerService)
│   ├── models/           # Kiểu dữ liệu TypeScript đồng bộ với web/src/types/ras.ts
│   ├── hooks/            # Custom hooks (useAuth, useCustomerWorkspace, useToast)
│   ├── utils/            # Hàm tiện ích (formatters, validators)
│   ├── assets/           # Hình ảnh, icon & bundle 3D WebGL (rasora3d/)
│   └── styles/           # Style dùng chung (tokens, theme, commonStyles)
├── tool/                 # Script build bundle 3D Three.js từ web/
├── App.tsx               # Component gốc
├── index.js              # Entry point
├── node_modules/         # Thư viện đã cài
├── package.json          # Dependencies, scripts
├── package-lock.json
├── tsconfig.json
└── app.json
```

## Hướng dẫn chạy

```bash
cd mobile
npm install
npm run start
```

- Nhấn `i` để mở iOS Simulator, `a` để mở Android Emulator, hoặc quét mã QR bằng **Expo Go**.
- Khi cần đồng bộ lại engine 3D Three.js từ `web/` sang `mobile/src/assets/rasora3d/`:

```bash
cd mobile
npm run build:3d
```

- Kiểm tra kiểu TypeScript:

```bash
cd mobile
npm run typecheck
```
