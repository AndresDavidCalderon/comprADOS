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

const toHsl = (hex) => {
  const match = /^#?([0-9a-f]{6})$/i.exec(hex)
  if (!match) return null

  const [red, green, blue] = match[1].match(/.{2}/g).map(
    (channel) => Number.parseInt(channel, 16) / 255,
  )
  const max = Math.max(red, green, blue)
  const min = Math.min(red, green, blue)
  const lightness = (max + min) / 2
  const delta = max - min

  let hue = 0
  let saturation = 0
  if (delta !== 0) {
    saturation = delta / (1 - Math.abs(2 * lightness - 1))
    if (max === red) {
      hue = ((green - blue) / delta) % 6
    } else if (max === green) {
      hue = (blue - red) / delta + 2
    } else {
      hue = (red - green) / delta + 4
    }
    hue *= 60
    if (hue < 0) hue += 360
  }

  return { hue, saturation, lightness }
}

// Nombre básico de color (en español) a partir del hex, derivado de HSL.
const basicColorName = (hex) => {
  const hsl = toHsl(hex)
  if (!hsl) return null
  const { hue, saturation, lightness } = hsl

  // Acromáticos: decididos por luminosidad y saturación, no por tono.
  if (lightness <= 0.08) return 'negro'
  if (lightness >= 0.92 && saturation <= 0.15) return 'blanco'
  if (saturation <= 0.12) return 'gris'

  // Marrón: naranjas/rojos apagados y oscuros (café).
  if (hue < 45 && lightness < 0.4 && saturation >= 0.15) return 'marrón'

  if (hue < 15 || hue >= 345) return 'rojo'
  if (hue < 45) return 'naranja'
  if (hue < 70) return 'amarillo'
  if (hue < 170) return 'verde'
  if (hue < 200) return 'turquesa'
  if (hue < 255) return 'azul'
  if (hue < 315) return 'morado'
  return 'rosa'
}

// Palabras que ya implican el color básico, de modo que no se antepone.
// Cada categoría agrupa su nombre básico y sinónimos comunes en español.
const basicColorSynonyms = {
  negro: ['negro'],
  blanco: ['blanco'],
  gris: ['gris'],
  marrón: ['marrón', 'marron', 'café', 'cafe'],
  rojo: ['rojo'],
  naranja: ['naranja', 'anaranjado'],
  amarillo: ['amarillo'],
  verde: ['verde'],
  turquesa: ['turquesa', 'verde', 'azul'],
  azul: ['azul'],
  morado: ['morado', 'púrpura', 'purpura', 'violeta', 'violáceo', 'violaceo'],
  rosa: ['rosa', 'rosado'],
}

const normalize = (value) => value
  .toLowerCase()
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')

// Cualquier palabra que denote un color básico, en cualquier categoría.
const allBasicColorWords = [...new Set(
  Object.values(basicColorSynonyms).flat().map(normalize),
)]

const withBasicColorName = (hex, specificName) => {
  const basic = basicColorName(hex)
  if (!basic) return specificName

  // No se antepone si el nombre de la librería ya incluye algún color básico
  // en cualquier parte (p. ej. "Blanco Puro", "Palo Rosa"), aunque no sea el
  // de la categoría detectada por tono.
  const normalizedName = normalize(specificName)
  const alreadyNamed = allBasicColorWords.some(
    (word) => new RegExp(`\\b${word}\\b`).test(normalizedName),
  )
  if (alreadyNamed) return specificName

  // "menta" -> "verde menta": se antepone el color básico en minúscula,
  // preservando el nombre específico tal cual lo entrega la librería.
  return `${basic} ${specificName.toLowerCase()}`
}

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

  return withBasicColorName(hex, closest.name)
}
