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
  getBrandingAssets,
} from "./branding-assets.service";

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
      assets,
    ] = await Promise.all([
      getGeneralPlatformSettings(),
      getCurrentChampionship(),
      getBrandingSettings(),
      getBrandingAssets(),
    ]);

    return {
      ...toPlatformIdentity(record.settings),

      championshipYear:
        championship?.year ?? null,

      primaryColor:
        branding.settings.primaryColor,

      secondaryColor:
        branding.settings.secondaryColor,

      logoUrl: assets.settings.logoPath
        ? `/api/platform-assets/logo?v=${assets.version}`
        : null,
    };
  }
);