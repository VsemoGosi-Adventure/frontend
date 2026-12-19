module.exports = ({ config }) => {
  const androidGoogleMapsApiKey = process.env.GOOGLE_MAPS_ANDROID_API_KEY?.trim();
  const googleServicesFile = process.env.GOOGLE_SERVICES_JSON?.trim();
  const projectId = process.env.EXPO_EAS_PROJECT_ID?.trim();

  return {
    ...config,
    android: googleServicesFile ? { ...config.android, googleServicesFile } : config.android,
    extra: projectId ? { ...config.extra, eas: { ...config.extra?.eas, projectId } } : config.extra,
    plugins: androidGoogleMapsApiKey ? [
      ...(config.plugins ?? []),
      ['react-native-maps', { androidGoogleMapsApiKey }],
    ] : config.plugins,
  };
};
