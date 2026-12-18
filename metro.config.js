const { getDefaultConfig } = require('expo/metro-config');
const { withNativeWind } = require('nativewind/metro');

const config = getDefaultConfig(__dirname);
config.transformer.babelTransformerPath = require.resolve('react-native-svg-transformer/expo');
config.resolver.assetExts = config.resolver.assetExts.filter((ext) => ext !== 'svg');
config.resolver.sourceExts.push('svg');

const nativeWindConfig = withNativeWind(config, { input: './global.css' });
if (process.env.ADVENTURE_DEV_AUTH_PROXY === '1') {
  const { withAuthProxy } = require('./scripts/dev-auth-proxy');
  const enhance = nativeWindConfig.server.enhanceMiddleware;
  nativeWindConfig.server.enhanceMiddleware = (middleware, server) =>
    withAuthProxy(enhance ? enhance(middleware, server) : middleware);
}

module.exports = nativeWindConfig;
