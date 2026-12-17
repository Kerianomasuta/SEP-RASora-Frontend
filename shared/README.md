# `@rasora/shared` — Tầng API & Validation dùng chung cho Web (Next.js) và Mobile (React Native)

Thư mục này chỉ chứa **TypeScript thuần** (không phụ thuộc React, Next.js, DOM hay Native module) để cả `web/` và `mobile/` import chung 1 nguồn chuẩn duy nhất cho DTO, endpoint, HTTP client và validator.

## Cấu trúc

```text
shared/src/
├── api/
│   ├── client.ts       # createApiClient(), ApiError, mutex xoay vòng refreshToken 401
│   ├── endpoints.ts    # Danh sách hằng số /api/v1/auth/* và /api/v1/mail/*
│   ├── auth.api.ts     # createAuthApi(client) -> 9 API Authentication
│   └── mail.api.ts     # createMailApi(client) -> 3 API Mail
├── types/
│   └── auth.types.ts   # Toàn bộ Request/Response DTO khớp Swagger Backend
└── utils/
    └── authMapper.ts   # mapRole, validateNewPassword (8..72 UTF-8 bytes), OTP, SĐT, UUID v4
```

## Cách tích hợp nhanh cho Mobile (React Native / Expo)

1. **`mobile/metro.config.js`** — Cho phép Metro Bundler đọc thư mục `../shared`:
   ```js
   const path = require("path");
   const { getDefaultConfig } = require("expo/metro-config");

   const config = getDefaultConfig(__dirname);
   config.watchFolders = [path.resolve(__dirname, "../shared")];
   module.exports = config;
   ```

2. **`mobile/tsconfig.json`** — Khai báo alias `@shared`:
   ```json
   {
     "compilerOptions": {
       "paths": {
         "@shared": ["../shared/src/index.ts"],
         "@shared/*": ["../shared/src/*"]
       }
     }
   }
   ```

3. **Khởi tạo API client trong `mobile/src/lib/api.ts`:**
   ```ts
   import { createApiClient, createAuthApi, createMailApi } from "@shared";

   export const mobileApiClient = createApiClient({
     baseUrl: () => process.env.EXPO_PUBLIC_API_URL, // VD: http://192.168.1.10:3000
     // Tùy chọn nếu Mobile dùng Bearer token thay vì CookieJar:
     // getAuthHeaders: async () => ({ Authorization: `Bearer ${await getToken()}` }),
   });

   export const authApi = createAuthApi(mobileApiClient);
   export const mailApi = createMailApi(mobileApiClient);
   ```
