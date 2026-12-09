import { beforeEach, describe, expect, it } from "vitest";

import { mockScanner } from "./mock-scanner";

describe("MockFingerprintScanner", () => {
  beforeEach(async () => {
    if (mockScanner.isConnected()) {
      await mockScanner.disconnect();
    }
  });

  it("starts disconnected", () => {
    expect(mockScanner.isConnected()).toBe(false);
  });

  it("connects and identifies itself as simulated", async () => {
    const device = await mockScanner.connect();

    expect(mockScanner.isConnected()).toBe(true);
    expect(device).toMatchObject({
      id: "NPCMS-DEMO-SCANNER-001",
      name: "NPCMS Demo Scanner",
      manufacturer: "NPCMS",
      model: "DEMO-001",
      source: "SIMULATED",
      capabilities: {
        supportedPositions: ["LEFT", "RIGHT"],
        qualityScoring: true,
      },
    });
  });

  it("captures simulated left and right thumb metadata", async () => {
    await mockScanner.connect();

    for (const position of ["LEFT", "RIGHT"] as const) {
      const result = await mockScanner.capture(position);

      expect(result).toMatchObject({
        position,
        deviceId: "NPCMS-DEMO-SCANNER-001",
        source: "SIMULATED",
      });

      expect(result.id).toBeTruthy();
      expect(result.quality).toBeGreaterThanOrEqual(85);
      expect(result.quality).toBeLessThanOrEqual(100);
      expect(Number.isNaN(Date.parse(result.capturedAt))).toBe(false);
    }
  });

  it("rejects capture when disconnected", async () => {
    await expect(
      mockScanner.capture("LEFT")
    ).rejects.toThrow("Connect the fingerprint scanner first.");
  });

  it("disconnects successfully", async () => {
    await mockScanner.connect();
    await mockScanner.disconnect();

    expect(mockScanner.isConnected()).toBe(false);
  });

  it("rejects capture if disconnected during capture", async () => {
    await mockScanner.connect();

    const capturePromise = mockScanner.capture("LEFT");

    await mockScanner.disconnect();

    await expect(capturePromise).rejects.toThrow(
      "Scanner disconnected during capture."
    );
  });

});
