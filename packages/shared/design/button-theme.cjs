const colors = require('./colors.json')
const sizes = require('./sizing.json')
const {
  english: { button, label, h4, h5, 'body-small': field },
} = require('./typography.json')

module.exports = function buttonTheme(platform) {
  const native = platform === 'mobile'
  const { fontSize, lineHeight } = button[platform]
  return {
    colors,
    borderRadius: { card: sizes.radius.card + 'px', control: sizes.radius.control + 'px' },
    boxShadow: { card: `0 ${sizes.shadow.y}px ${sizes.shadow.blur}px ${colors.ink}1A` },
    spacing: {
      'brand-mark': sizes.space[40] + 'px',
      'card-pad': sizes.space[24] + 'px',
      'card-roomy': sizes.space[48] + 'px',
      'control-sm': sizes.height.small + 'px',
      'control-lg': sizes.height.large + 'px',
      'action-sm': sizes.buttonMinWidth.small + 'px',
      'action-md': sizes.buttonMinWidth.medium + 'px',
      'action-lg': sizes.buttonMinWidth.large + 'px',
      'button-gap': sizes.space[8] + 'px',
      'button-pad': sizes.space[16] + 'px',
      'control-md': sizes.height.medium + 'px',
      'icon-md': sizes.icon.medium + 'px',
    },
    fontFamily: {
      field: native ? ['Inter_400Regular'] : [field.fontFamily, 'sans-serif'],
      button: native ? ['Inter_600SemiBold'] : [button.fontFamily, 'sans-serif'],
    },
    fontSize: {
      'brand-mark': [h4.desktop.fontSize + 'px', h4.desktop.lineHeight + 'px'],
      'brand-name': [h5[platform].fontSize + 'px', h5[platform].lineHeight + 'px'],
      field: [field[platform].fontSize + 'px', field[platform].lineHeight + 'px'],
      'field-label': [label[platform].fontSize + 'px', label[platform].lineHeight + 'px'],
      button: [fontSize + 'px', lineHeight + 'px'],
    },
    // On native the loaded font face already encodes the weight.
    ...(!native && { fontWeight: { action: String(button.fontWeight) } }),
  }
}
