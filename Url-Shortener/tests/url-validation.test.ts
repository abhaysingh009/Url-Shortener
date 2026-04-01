import { describe, expect, it } from "vitest";
import { validateAndNormalizeUrl } from "../src/lib/url-validation";

describe("validateAndNormalizeUrl", () => {
  it("accepts a valid https URL", () => {
    const result = validateAndNormalizeUrl("https://example.com/path?a=1");
    expect(result.normalizedUrl).toBe("https://example.com/path?a=1");
    expect(result.hostname).toBe("example.com");
  });

  it("rejects unsupported scheme", () => {
    expect(() => validateAndNormalizeUrl("ftp://example.com")).toThrow("Only HTTP and HTTPS URLs are supported.");
  });

  it("rejects malformed percent-encoding", () => {
    expect(() => validateAndNormalizeUrl("https://example.com/%ZZ")).toThrow("invalid percent encoding");
  });

  it("rejects URL credentials", () => {
    expect(() => validateAndNormalizeUrl("https://user:pass@example.com")).toThrow("credentials");
  });

  it("rejects localhost", () => {
    expect(() => validateAndNormalizeUrl("http://localhost:3000/path")).toThrow("Local hostnames");
  });

  it("rejects private ipv4 host", () => {
    expect(() => validateAndNormalizeUrl("http://192.168.1.10")).toThrow("Private IPv4");
  });
});
