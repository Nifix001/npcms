import type {
  FingerprintDevice,
  FingerprintScanResult,
  FingerprintScanner,
} from "./fingerprint-scanner";

import type { ThumbPosition } from "../types/biometric.types";

const DEVICE_ID = "NPCMS-DEMO-SCANNER-001";

const delay = (milliseconds: number) =>
  new Promise<void>((resolve) =>
    setTimeout(resolve, milliseconds)
  );

class MockFingerprintScanner implements FingerprintScanner {
  private connected = false;

  async connect(): Promise<FingerprintDevice> {
    await delay(700);

    this.connected = true;

    return {
      id: DEVICE_ID,
      name: "NPCMS Demo Scanner",
      manufacturer: "NPCMS",
      model: "DEMO-001",
      source: "SIMULATED",
      capabilities: {
        supportedPositions: ["LEFT", "RIGHT"],
        qualityScoring: true,
      },
    };
  }

  async disconnect(): Promise<void> {
    this.connected = false;
  }

  isConnected(): boolean {
    return this.connected;
  }

  async capture(
    position: ThumbPosition
  ): Promise<FingerprintScanResult> {
    if (!this.connected) {
      throw new Error("Connect the fingerprint scanner first.");
    }

    await delay(1500);

    if (!this.connected) {
      throw new Error("Scanner disconnected during capture.");
    }

    return {
      id: crypto.randomUUID(),
      position,
      quality: Math.floor(Math.random() * 16) + 85,
      capturedAt: new Date().toISOString(),
      deviceId: DEVICE_ID,
      source: "SIMULATED",
    };
  }
}

export const mockScanner = new MockFingerprintScanner();
