import assert from "node:assert/strict";
import { test } from "node:test";
import {
  getUtf8ByteLength,
  isValidBackendPhone,
  isValidOtpCode,
  isValidUuidV4,
  mapBackendRoleToUserRole,
  validateNewPassword,
} from "../../shared/src/utils/authMapper.ts";

test("maps uppercase backend roles to lowercase frontend UserRole", () => {
  assert.equal(mapBackendRoleToUserRole("ADMIN"), "admin");
  assert.equal(mapBackendRoleToUserRole("DESIGNER"), "designer");
  assert.equal(mapBackendRoleToUserRole("CUSTOMER"), "customer");
  assert.equal(mapBackendRoleToUserRole("unknown"), "customer");
});

test("validates password minimum characters and maximum 72 UTF-8 bytes", () => {
  assert.notEqual(validateNewPassword("short7"), null);
  assert.equal(validateNewPassword("validPass123"), null);

  // 25 Vietnamese accented chars (3 bytes each = 75 bytes > 72 bytes)
  const over72Bytes = "ệ".repeat(25);
  assert.equal(getUtf8ByteLength(over72Bytes), 75);
  assert.notEqual(validateNewPassword(over72Bytes), null);

  const exact72Bytes = "a".repeat(72);
  assert.equal(validateNewPassword(exact72Bytes), null);
});

test("validates backend phone regex, 6-digit OTP, and UUID v4", () => {
  assert.equal(isValidBackendPhone("0912 345 678"), true);
  assert.equal(isValidBackendPhone("+84912345678"), true);
  assert.equal(isValidBackendPhone("0912-abc"), false);

  assert.equal(isValidOtpCode("012345"), true);
  assert.equal(isValidOtpCode("12345"), false);
  assert.equal(isValidOtpCode("12a456"), false);

  assert.equal(
    isValidUuidV4("550e8400-e29b-41d4-a716-446655440000"),
    true,
  );
  assert.equal(isValidUuidV4("not-a-uuid"), false);
});
