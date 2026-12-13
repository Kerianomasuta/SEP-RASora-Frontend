import assert from "node:assert/strict";
import { test } from "node:test";
import {
  applyUserChange,
  isValidVnPhone,
  signIn,
  userChangeBlocker,
} from "../src/lib/accounts.ts";
import { INITIAL_ADMIN_USERS } from "../src/data/adminMockData.ts";

const login = (users, email, extra = {}) =>
  signIn(users, {
    email,
    name: "Khách mới",
    phone: "0908 111 222",
    address: "Củ Chi",
    role: "designer",
    provider: "local",
    register: false,
    ...extra,
  });

test("a known email signs in with its stored role, not the picked one", () => {
  const result = login(INITIAL_ADMIN_USERS, " Admin@RASora.vn ");
  assert.equal(result.ok, true);
  assert.equal(result.session.role, "admin");
  assert.equal(result.session.id, "USR-05");
});

test("a locked account cannot sign in", () => {
  const users = applyUserChange(INITIAL_ADMIN_USERS, "USR-01", { lock: true });
  const result = login(users, "quan.aquafarm@gmail.com");
  assert.equal(result.ok, false);
  assert.match(result.error, /khóa/);
});

test("a role change applies at the next sign-in", () => {
  const users = applyUserChange(INITIAL_ADMIN_USERS, "USR-03", {
    role: "customer",
  });
  assert.equal(login(users, "kiennt.designer@rasora.vn").session.role, "customer");
});

test("registering always makes a customer and refuses a taken email", () => {
  const created = login(INITIAL_ADMIN_USERS, "moi@trai.vn", {
    register: true,
    role: "admin",
  });
  assert.equal(created.session.role, "customer");
  assert.equal(created.users.length, INITIAL_ADMIN_USERS.length + 1);
  const taken = login(INITIAL_ADMIN_USERS, "admin@rasora.vn", { register: true });
  assert.equal(taken.ok, false);
});

test("an admin cannot lock or demote themself", () => {
  assert.ok(userChangeBlocker(INITIAL_ADMIN_USERS, "USR-05", "USR-05", { lock: true }));
  assert.ok(
    userChangeBlocker(INITIAL_ADMIN_USERS, "USR-05", "USR-05", { role: "customer" })
  );
});

test("the last active admin cannot be locked or demoted", () => {
  const promoted = applyUserChange(INITIAL_ADMIN_USERS, "USR-03", { role: "admin" });
  // USR-03 is now an admin too, so USR-05 may be demoted by USR-03...
  assert.equal(
    userChangeBlocker(promoted, "USR-03", "USR-05", { role: "designer" }),
    null
  );
  // ...but once USR-05 is locked, USR-03 is the last one left.
  const locked = applyUserChange(promoted, "USR-05", { lock: true });
  assert.ok(userChangeBlocker(locked, "USR-01", "USR-03", { lock: true }));
  assert.equal(userChangeBlocker(INITIAL_ADMIN_USERS, "USR-05", "USR-01", { lock: true }), null);
});

test("phone numbers must be 10 digits starting with 0", () => {
  assert.equal(isValidVnPhone("0908 552 119"), true);
  assert.equal(isValidVnPhone("abc"), false);
  assert.equal(isValidVnPhone("090855211"), false);
  assert.equal(isValidVnPhone("1908552119"), false);
});
