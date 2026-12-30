const colors = require('./colors.json')
const sizes = require('./sizing.json')
const {
  english: { button },
} = require('./typography.json')

module.exports = function buttonTheme(platform) {
  const native = platform === 'mobile'
  const { fontSize, lineHeight } = button[platform]
  return {
    colors,
    spacing: {
      'button-gap': sizes.space[8] + 'px',
      'button-pad': sizes.space[16] + 'px',
      'control-md': sizes.height.medium + 'px',
      'icon-md': sizes.icon.medium + 'px',
    },
    fontFamily: { button: native ? ['Inter_600SemiBold'] : [button.fontFamily, 'sans-serif'] },
    fontSize: { button: [fontSize + 'px', lineHeight + 'px'] },
    // On native the loaded font face already encodes the weight.
    ...(!native && { fontWeight: { action: String(button.fontWeight) } }),
  }
}
