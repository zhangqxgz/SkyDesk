import { describe, expect, it } from "vitest";
import { normalizeBaseUrl } from "./url";

describe("normalizeBaseUrl", () => {
  it("adds https when the scheme is missing", () => {
    expect(normalizeBaseUrl("example.com")).toBe("https://example.com");
  });

  it("keeps an explicit http scheme for local development", () => {
    expect(normalizeBaseUrl("http://127.0.0.1:8080/")).toBe(
      "http://127.0.0.1:8080",
    );
  });

  it("keeps a path prefix", () => {
    expect(normalizeBaseUrl("https://example.com/api/")).toBe(
      "https://example.com/api",
    );
  });

  it("rejects empty and unsupported values", () => {
    expect(normalizeBaseUrl("")).toBeNull();
    expect(normalizeBaseUrl("ftp://example.com")).toBeNull();
  });
});
