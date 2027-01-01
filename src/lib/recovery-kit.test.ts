import { describe, expect, it } from "vitest";
import { generateRecoveryKitPdf } from "./recovery-kit";

describe("recovery kit", () => {
  it("generates a PDF byte array", async () => {
    const bytes = await generateRecoveryKitPdf({
      accountEmail: "person@example.com",
      createdAt: "2026-12-31T00:00:00.000Z",
      recoveryCode: "TEST-CODE",
    });
    expect(bytes).toBeInstanceOf(Uint8Array);
    expect(bytes.length).toBeGreaterThan(1000);
    // PDF header
    expect(String.fromCharCode(...bytes.slice(0, 4))).toBe("%PDF");
  });
});
