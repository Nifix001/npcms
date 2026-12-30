import "server-only";

import { cache } from "react";

import {
  getGeneralPlatformSettings,
} from "./platform-settings.service";

import {
  getCurrentChampionship,
} from "./championship-settings.service";

import {
  getBrandingSettings,
} from "./branding-settings.service";

import {
  toPlatformIdentity,
} from "../utils/general-settings-form.utils";

import type {
  PlatformIdentity,
} from "../types/general-settings-form.types";

export const getPlatformIdentity = cache(
  async (): Promise<PlatformIdentity> => {
    const [
      record,
      championship,
      branding,
    ] = await Promise.all([
      getGeneralPlatformSettings(),
      getCurrentChampionship(),
      getBrandingSettings(),
    ]);

    return {
      ...toPlatformIdentity(record.settings),

      championshipYear:
        championship?.year ?? null,

      primaryColor:
        branding.settings.primaryColor,

      secondaryColor:
        branding.settings.secondaryColor,
    };
  }
);