/**
 * [Route Page] Server Route Handler đọc thông tin phiên từ HttpOnly cookie (GET /api/auth/session)
 * Mục đích: Đọc cookie accessToken/refreshToken phía server Next.js, giải mã payload JWT (userId, deviceId, fullName, role, exp) và trả metadata phiên an toàn mà không lộ chuỗi JWT ra trình duyệt.
 */

import { cookies } from "next/headers";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

interface DecodedAccessPayload {
  userId?: unknown;
  deviceId?: unknown;
  fullName?: unknown;
  email?: unknown;
  phone?: unknown;
  role?: unknown;
  exp?: unknown;
}

function decodeJwtPayload(token: string): DecodedAccessPayload | null {
  const parts = token.split(".");
  if (parts.length !== 3 || !parts[1]) return null;
  try {
    const json = Buffer.from(parts[1], "base64url").toString("utf8");
    const parsed: unknown = JSON.parse(json);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return null;
    }
    return parsed as DecodedAccessPayload;
  } catch {
    return null;
  }
}

export async function GET() {
  const cookieStore = await cookies();
  const accessToken = cookieStore.get("accessToken")?.value;
  const hasRefreshToken = Boolean(cookieStore.get("refreshToken")?.value);

  const headers = { "Cache-Control": "no-store" };

  if (!accessToken) {
    return NextResponse.json(
      { authenticated: false, hasRefreshToken, user: null },
      { status: 200, headers },
    );
  }

  const payload = decodeJwtPayload(accessToken);
  const exp = typeof payload?.exp === "number" ? payload.exp : 0;
  const isExpired = exp > 0 && exp * 1000 <= Date.now() + 5_000;

  if (
    !payload ||
    isExpired ||
    typeof payload.userId !== "string" ||
    typeof payload.deviceId !== "string" ||
    typeof payload.fullName !== "string" ||
    typeof payload.role !== "string"
  ) {
    return NextResponse.json(
      { authenticated: false, hasRefreshToken, user: null },
      { status: 200, headers },
    );
  }

  return NextResponse.json(
    {
      authenticated: true,
      hasRefreshToken,
      user: {
        userId: payload.userId,
        deviceId: payload.deviceId,
        fullName: payload.fullName,
        email: typeof payload.email === "string" ? payload.email : undefined,
        phone: typeof payload.phone === "string" ? payload.phone : undefined,
        role: payload.role,
        exp,
      },
    },
    { status: 200, headers },
  );
}
