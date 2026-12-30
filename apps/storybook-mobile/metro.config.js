const { withNativeWind } = require('nativewind/metro')
const { getDefaultConfig } = require('expo/metro-config')
const { withStorybook } = require('@storybook/react-native/metro/withStorybook')

module.exports = withStorybook(
  withNativeWind(getDefaultConfig(__dirname), { input: './global.css' })
)
