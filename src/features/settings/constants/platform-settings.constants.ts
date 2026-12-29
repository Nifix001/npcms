export const PLATFORM_SETTING_KEYS = {

  GENERAL: "general",

} as const;


export const PLATFORM_SETTINGS_LIMITS = {

  PLATFORM_NAME_MIN: 3,

  PLATFORM_NAME_MAX: 150,

  SHORT_NAME_MIN: 2,

  SHORT_NAME_MAX: 20,

  ORGANIZATION_NAME_MIN: 3,

  ORGANIZATION_NAME_MAX: 150,

  EMAIL_MAX: 254,

  MAX_VERSION: 2147483647,

} as const;


export const PLATFORM_TIMEZONES = [

  "Africa/Lagos",

] as const;


export const PLATFORM_LOCALES = [

  "en-NG",

] as const;


export const PLATFORM_SETTINGS_DEFAULTS = {

  platformName:
    "National Principal Cup Management System",

  platformShortName:
    "NPCMS",

  organizationName:
    "National Principal Cup",

  supportEmail:
    null,

  supportPhone:
    null,

  timezone:
    "Africa/Lagos",

  locale:
    "en-NG",

} as const;


export const PLATFORM_SETTINGS_ROUTES = {

  ROOT: "/settings",

  PROFILE: "/profile",

} as const;


export const PLATFORM_SETTINGS_MESSAGES = {

  ACCESS_DENIED:
    "You are not authorized to access platform settings.",

  UPDATE_DENIED:
    "Only super administrators can update platform settings.",

  LOAD_FAILED:
    "Unable to retrieve platform settings.",

  UPDATE_FAILED:
    "Unable to update platform settings.",

  UPDATE_SUCCESS:
    "Platform settings updated successfully.",

  NO_CHANGES:
    "No changes were made to platform settings.",

  VERSION_CONFLICT:
    "Platform settings have changed. Refresh the page and try again.",

  REQUEST_CONFLICT:
    "This settings request conflicts with an earlier request.",

  INVALID_SETTINGS:
    "The supplied platform settings are invalid.",

} as const;