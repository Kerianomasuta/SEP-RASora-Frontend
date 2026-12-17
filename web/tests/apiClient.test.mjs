import assert from "node:assert/strict";
import { test } from "node:test";
import {
  ApiError,
  createApiClient,
  getApiErrorMessage,
} from "../../shared/src/api/client.ts";

function jsonResponse(status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

test("apiClient joins NestJS ValidationPipe array error messages into ApiError", async () => {
  const client = createApiClient({
    fetchImpl: async () =>
      jsonResponse(400, {
        statusCode: 400,
        message: ["email must be an email", "Password has at least 8 characters!"],
        error: "Bad Request",
      }),
  });

  await assert.rejects(
    () => client.post("/api/v1/auth/register", { email: "bad" }),
    (err) => {
      assert.ok(err instanceof ApiError);
      assert.equal(err.status, 400);
      assert.equal(err.messages.length, 2);
      assert.match(err.message, /email must be an email/);
      return true;
    },
  );
});

test("apiClient deduplicates concurrent 401 refresh calls via single mutex and retries both requests", async () => {
  let refreshCalls = 0;
  let refreshed = false;

  const client = createApiClient({
    fetchImpl: async (input, init) => {
      const url = String(input);
      assert.equal(init?.credentials, "include");

      if (url === "/api/v1/auth/refreshToken") {
        refreshCalls += 1;
        await new Promise((r) => setTimeout(r, 15));
        refreshed = true;
        return jsonResponse(200, { status: 200, message: "refresh token successfully!" });
      }

      if (!refreshed) {
        return jsonResponse(401, { statusCode: 401, message: "Invalid or expired access token" });
      }
      return jsonResponse(200, { ok: true, path: url });
    },
  });

  const [res1, res2] = await Promise.all([
    client.post("/api/v1/mail/send-otp"),
    client.patch("/api/v1/auth/update-user", { full_name: "New Name" }),
  ]);

  assert.equal(refreshCalls, 1);
  assert.deepEqual(res1, { ok: true, path: "/api/v1/mail/send-otp" });
  assert.deepEqual(res2, { ok: true, path: "/api/v1/auth/update-user" });
});

test("apiClient does not attempt refreshToken when /login returns 401 and supports React Native baseUrl + getAuthHeaders", async () => {
  let refreshCalls = 0;
  let capturedUrl = "";
  let capturedAuthHeader = "";

  const client = createApiClient({
    baseUrl: "https://api.rasora.vn",
    getAuthHeaders: () => ({ Authorization: "Bearer rn-token-123" }),
    fetchImpl: async (input, init) => {
      capturedUrl = String(input);
      capturedAuthHeader =
        (init?.headers &&
          typeof init.headers === "object" &&
          !Array.isArray(init.headers) &&
          "Authorization" in init.headers
          ? String(init.headers.Authorization)
          : "") || "";
      if (capturedUrl.endsWith("/api/v1/auth/refreshToken")) {
        refreshCalls += 1;
        return jsonResponse(200, {});
      }
      return jsonResponse(401, { statusCode: 401, message: "Invalid email or password" });
    },
  });

  await assert.rejects(
    () => client.post("/api/v1/auth/login", { email: "a@b.com", password: "wrong" }),
    (err) =>
      err instanceof ApiError &&
      err.status === 401 &&
      err.message === "Invalid email or password",
  );
  assert.equal(refreshCalls, 0);
  assert.equal(capturedUrl, "https://api.rasora.vn/api/v1/auth/login");
  assert.equal(capturedAuthHeader, "Bearer rn-token-123");
});

test("getApiErrorMessage translates NestJS and Backend auth/mail errors to Vietnamese", () => {
  assert.equal(
    getApiErrorMessage(
      new ApiError({ status: 401, message: "Invalid email or password" }),
    ),
    "Email hoặc mật khẩu không đúng.",
  );
  assert.equal(
    getApiErrorMessage(
      new ApiError({
        status: 429,
        message: "Wait 60 seconds before requesting another OTP",
      }),
    ),
    "Vui lòng đợi 60 giây trước khi yêu cầu mã OTP mới.",
  );
  assert.equal(
    getApiErrorMessage(
      new ApiError({
        status: 400,
        message: "email must be an email; Password has at least 8 characters!",
        messages: [
          "email must be an email",
          "Password has at least 8 characters!",
        ],
      }),
    ),
    "Địa chỉ email không đúng định dạng. Mật khẩu phải có ít nhất 8 ký tự.",
  );
});
