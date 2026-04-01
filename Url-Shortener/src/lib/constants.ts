export const LINK_CODE_LENGTH = 7;
export const MAX_ALIAS_LENGTH = 32;
export const MIN_ALIAS_LENGTH = 4;
export const ALIAS_REGEX = /^[a-zA-Z0-9_-]+$/;

export const RESERVED_ALIASES = new Set([
  "api",
  "manage",
  "internal",
  "health",
  "www",
  "admin",
  "static",
  "_next",
  "favicon.ico"
]);

export const SHORTENER_HOST_CHAIN = new Set([
  "bit.ly",
  "t.co",
  "tinyurl.com",
  "rb.gy",
  "goo.gl",
  "is.gd",
  "ow.ly"
]);

export const DEFAULT_RATE_LIMIT = {
  windowSeconds: 60,
  maxRequests: 20
};

