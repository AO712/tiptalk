const { withNativeWind } = require("nativewind/metro");
const { getSentryExpoConfig } = require("@sentry/react-native/metro");

// Sentry's config adds debug IDs to bundles and source maps; the NativeWind
// wrapper stays outermost so the CSS pipeline is untouched.
const config = getSentryExpoConfig(__dirname);

module.exports = withNativeWind(config, { input: "./global.css" });
