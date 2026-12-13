import { describe, expect, test } from "bun:test";
import { isDeveloperEmail } from "../developer-access";

describe("isDeveloperEmail", () => {
  test("matches configured emails without case or surrounding-space differences", () => {
    expect(
      isDeveloperEmail(
        "  Dev@Example.com ",
        "other@example.com, dev@example.com"
      )
    ).toBe(true);
  });

  test("denies missing emails and missing or non-matching allowlists", () => {
    expect(isDeveloperEmail(undefined, "dev@example.com")).toBe(false);
    expect(isDeveloperEmail("dev@example.com", undefined)).toBe(false);
    expect(isDeveloperEmail("dev@example.com", " ")).toBe(false);
    expect(isDeveloperEmail("user@example.com", "dev@example.com")).toBe(false);
  });
});