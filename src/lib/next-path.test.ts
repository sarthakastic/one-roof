import { expect, it } from "vitest";

import { safeNextPath, withNext } from "./next-path";

it.each(["/invite/abc", "/w/123/settings", "/flats?x=1"])("keeps %s", (path) => {
  expect(safeNextPath(path)).toBe(path);
});

it.each([
  null,
  "",
  "invite/abc",
  "https://evil.com",
  "//evil.com",
  "/\\evil.com",
  "/\t/evil.com",
  "/.//evil.com",
  "javascript:alert(1)",
  "/login",
  "/login?next=/login",
])("sends %j home", (path) => {
  expect(safeNextPath(path)).toBe("/");
});

it("only adds next when there is somewhere to return to", () => {
  expect(withNext("/login", "/")).toBe("/login");
  expect(withNext("/login", "/invite/abc")).toBe("/login?next=%2Finvite%2Fabc");
});
