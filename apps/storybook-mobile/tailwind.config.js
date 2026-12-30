const buttonTheme = require('@repo/shared/design/button-theme.cjs')

module.exports = {
  content: [
    './App.tsx',
    './index.tsx',
    './src/**/*.{js,jsx,ts,tsx}',
    '../../packages/shared/src/*.ts',
    '../../packages/ui-native/src/**/*.tsx',
  ],
  presets: [require('nativewind/preset')],
  theme: { extend: buttonTheme('mobile') },
}
