/// <reference types="vite/client" />

/**
 * True in debug builds (`bun run build`, tests), false in release builds
 * (`bun run build:release`). Code behind `if (BL_DEBUG)` is left out of a release build.
 */
declare const BL_DEBUG: boolean;
