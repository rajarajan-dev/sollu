const { getDefaultConfig } = require('expo/metro-config')
const { withNativeWind } = require('nativewind/metro')
const path = require('path')

const projectRoot = __dirname
const monorepoRoot = path.resolve(projectRoot, '../..')

const config = getDefaultConfig(projectRoot)

// Watch all files in the monorepo so Metro picks up package changes
config.watchFolders = [monorepoRoot]

// Resolve packages: app first → root → pnpm virtual store
config.resolver.nodeModulesPaths = [
  path.resolve(projectRoot, 'node_modules'),
  path.resolve(monorepoRoot, 'node_modules'),
  // pnpm stores transitive deps (e.g. @expo/log-box) here
  path.resolve(monorepoRoot, 'node_modules/.pnpm/node_modules'),
]

// Force React to always resolve from the app — prevents duplicate instances
// (duplicate React = "Object is not a function" crash)
config.resolver.extraNodeModules = {
  react: path.resolve(projectRoot, 'node_modules/react'),
  'react-native': path.resolve(projectRoot, 'node_modules/react-native'),
}

// pnpm may provide separate peer contexts for NativeWind and the app.
// Register the generated stylesheet in the same runtime used by all JSX.
const resolveRequest = config.resolver.resolveRequest
config.resolver.resolveRequest = (context, name, platform) => {
  const resolve = resolveRequest ?? context.resolveRequest
  if (name === 'react-native-css-interop' || name.startsWith('react-native-css-interop/')) {
    return resolve({ ...context, originModulePath: path.join(__dirname, 'index.ts') }, name, platform)
  }
  return resolve(context, name, platform)
}

module.exports = withNativeWind(config, { input: './global.css' })
