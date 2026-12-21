import colorNames from 'nombres-de-colores/colors.json' with { type: 'json' }

const toLab = (hex) => {
  const match = /^#?([0-9a-f]{6})$/i.exec(hex)
  if (!match) return null

  const channels = match[1].match(/.{2}/g).map((channel) => {
    const srgb = Number.parseInt(channel, 16) / 255
    return srgb <= 0.04045 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4
  })
  const [red, green, blue] = channels
  const x = (red * 0.4124564 + green * 0.3575761 + blue * 0.1804375) / 0.95047
  const y = red * 0.2126729 + green * 0.7151522 + blue * 0.072175
  const z = (red * 0.0193339 + green * 0.119192 + blue * 0.9503041) / 1.08883
  const transform = (value) => value > 216 / 24389
    ? Math.cbrt(value)
    : value / (3 * (6 / 29) ** 2) + 4 / 29
  const [xLab, yLab, zLab] = [x, y, z].map(transform)

  return [
    116 * yLab - 16,
    500 * (xLab - yLab),
    200 * (yLab - zLab),
  ]
}

const namedColors = colorNames.flatMap(({ name, hex }) => {
  const lab = toLab(hex)
  return lab ? [{ name, lab }] : []
})

export const closestSpanishColorName = (hex) => {
  const target = toLab(hex)
  if (!target) return null

  let closest = namedColors[0]
  let closestDistance = Number.POSITIVE_INFINITY

  for (const color of namedColors) {
    const distance = color.lab.reduce(
      (total, channel, index) => total + (channel - target[index]) ** 2,
      0,
    )
    if (distance < closestDistance) {
      closest = color
      closestDistance = distance
    }
  }

  return closest.name
}
