const { getDefaultConfig } = require("expo/metro-config");
const { withNativeWind } = require("nativewind/metro");

// Sentry's `getSentryExpoConfig` is intentionally omitted for now: crash
// reporting is DSN-guarded and not enabled. Re-add it (plus the
// `@sentry/react-native` app.json plugin) when Sentry is turned on.
const config = getDefaultConfig(__dirname);

module.exports = withNativeWind(config, { input: "./global.css" });
