import { describe, expect, it } from "vitest";
import { isValidPhone } from "@/lib/forms/phone";

describe("isValidPhone", () => {
  it.each(["1234567", "123456789012345", "+968 9000 0000", "(+968) 2416-2626", "2416.2626"])("accepts %s", (v) =>
    expect(isValidPhone(v)).toBe(true));
  it.each(["", "123456", "1234567890123456", "call me", "2416 2626 ext 5", "2416/2626", "+() -."])("rejects %j", (v) =>
    expect(isValidPhone(v)).toBe(false));
});
