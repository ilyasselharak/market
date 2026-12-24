import { describe, expect, it } from "vitest";
import { forbiddenUserField, trustedOriginsFrom } from "../convex/lib/roleGuard";

describe("forbiddenUserField", () => {
  it("refuses a role sent at sign-up", () => {
    expect(forbiddenUserField("/sign-up/email", { email: "a@b.c", password: "x", name: "A", role: "ADMIN" })).toBe("role");
  });
  it("refuses a role sent to update-user, whatever its case", () => {
    expect(forbiddenUserField("/update-user", { name: "A", Role: "ADMIN" })).toBe("role");
  });
  it("refuses other server-only fields", () => {
    expect(forbiddenUserField("/sign-up/email", { emailVerified: true })).toBe("emailVerified");
  });
  it("lets a normal sign-up and profile update through", () => {
    expect(forbiddenUserField("/sign-up/email", { email: "a@b.c", password: "secret123", name: "A" })).toBeNull();
    expect(forbiddenUserField("/update-user", { name: "B" })).toBeNull();
  });
  it("ignores other paths and empty bodies", () => {
    expect(forbiddenUserField("/sign-in/email", { email: "a@b.c", role: "ADMIN" })).toBeNull();
    expect(forbiddenUserField("/sign-up/email", undefined)).toBeNull();
    expect(forbiddenUserField("/sign-up/email", "role")).toBeNull();
  });
});

describe("trustedOriginsFrom", () => {
  it("uses SITE_URL plus the extra origins, without duplicates or trailing slashes", () => {
    expect(trustedOriginsFrom("https://www.market-electro.ma/", "https://market-electro.ma, https://www.market-electro.ma")).toEqual(["https://www.market-electro.ma", "https://market-electro.ma"]);
  });
  it("drops empty or malformed values", () => {
    expect(trustedOriginsFrom(undefined, " ,not a url,https://ok.ma/path")).toEqual([]);
    expect(trustedOriginsFrom("http://localhost:3600", undefined)).toEqual(["http://localhost:3600"]);
  });
});
