import type { ThumbPosition } from "../types/biometric.types";

export type FingerprintScannerSource =
  | "HARDWARE"
  | "SIMULATED";


export interface FingerprintScannerCapabilities {
  supportedPositions: readonly ThumbPosition[];
  qualityScoring: boolean;
}

export interface FingerprintDevice {
  id: string;
  name: string;
  manufacturer: string;
  model: string;
  source: FingerprintScannerSource;
  capabilities: FingerprintScannerCapabilities;
}

export interface FingerprintScanResult {
  id: string;
  position: ThumbPosition;
  quality: number;
  capturedAt: string;
  deviceId: string;
  source: FingerprintScannerSource;
}

export interface FingerprintScanner {
  connect(): Promise<FingerprintDevice>;
  disconnect(): Promise<void>;
  isConnected(): boolean;

  capture(
    position: ThumbPosition
  ): Promise<FingerprintScanResult>;
}
