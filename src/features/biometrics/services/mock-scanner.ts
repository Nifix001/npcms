
import type {
  FingerprintCapture,
  ThumbPosition,
} from "../types/biometric.types";

export interface FingerprintDevice {
  id: string;
  name: string;
  simulated: boolean;
}

export interface FingerprintScanner {
  connect(): Promise<FingerprintDevice>;
  disconnect(): Promise<void>;
  isConnected(): boolean;

  capture(
    position: ThumbPosition,
    adminId: string
  ): Promise<FingerprintCapture>;
}

const delay = (milliseconds: number) =>
  new Promise<void>((resolve) =>
    setTimeout(resolve, milliseconds)
  );

class MockFingerprintScanner
  implements FingerprintScanner
{
  private connected = false;

  async connect(): Promise<FingerprintDevice> {
    await delay(700);

    this.connected = true;

    return {
      id: "NPCMS-DEMO-SCANNER-001",
      name: "NPCMS Demo Scanner",
      simulated: true,
    };
  }

  async disconnect(): Promise<void> {
    this.connected = false;
  }

  isConnected(): boolean {
    return this.connected;
  }

  async capture(
    position: ThumbPosition,
    adminId: string
  ): Promise<FingerprintCapture> {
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
      capturedBy: adminId,

      deviceId: "NPCMS-DEMO-SCANNER-001",
      simulated: true,
    };
  }
}

export const mockScanner =
  new MockFingerprintScanner();
