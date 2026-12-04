import assert from "node:assert/strict";
import test from "node:test";
import { isAllowedEmail, isAllowedGithubLogin, parseCsv } from "../worker/lib/auth.ts";

test("parseCsv trims, lowercases and drops empty entries", () => {
  assert.deepEqual(parseCsv(" A@x.com , b@x.com ,,"), ["a@x.com", "b@x.com"]);
  assert.deepEqual(parseCsv(""), []);
  assert.deepEqual(parseCsv(undefined), []);
});

test("empty allowlist rejects everyone", () => {
  assert.equal(isAllowedEmail("dev@meark.cn", ""), false);
  assert.equal(isAllowedGithubLogin("meark97", ""), false);
});

test("email allowlist is case and whitespace insensitive", () => {
  assert.equal(isAllowedEmail(" Dev@Meark.cn ", "dev@meark.cn"), true);
  assert.equal(isAllowedEmail("evil@meark.cn", "dev@meark.cn"), false);
  assert.equal(isAllowedEmail("", "dev@meark.cn"), false);
});

test("github allowlist matches exact logins only", () => {
  assert.equal(isAllowedGithubLogin("meark97", "meark97, other"), true);
  assert.equal(isAllowedGithubLogin("meark", "meark97"), false);
  assert.equal(isAllowedGithubLogin("meark97evil", "meark97"), false);
});
