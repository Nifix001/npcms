import "server-only";

import { cache } from "react";

import {
  getGeneralPlatformSettings,
} from "./platform-settings.service";

import {
  toPlatformIdentity,
} from "../utils/general-settings-form.utils";

import type {
  PlatformIdentity,
} from "../types/general-settings-form.types";

export const getPlatformIdentity = cache(
  async (): Promise<PlatformIdentity> => {
    const record =
      await getGeneralPlatformSettings();

    return toPlatformIdentity(
      record.settings
    );
  }
);