import "server-only";

import { cache } from "react";

import {
  getGeneralPlatformSettings,
} from "./platform-settings.service";

import {
  getCurrentChampionship,
} from "./championship-settings.service";

import {
  toPlatformIdentity,
} from "../utils/general-settings-form.utils";

import type {
  PlatformIdentity,
} from "../types/general-settings-form.types";

export const getPlatformIdentity = cache(
  async (): Promise<PlatformIdentity> => {
    const [record, championship] =
      await Promise.all([
        getGeneralPlatformSettings(),
        getCurrentChampionship(),
      ]);

    return {
      ...toPlatformIdentity(record.settings),
      championshipYear:
        championship?.year ?? null,
    };
  }
);