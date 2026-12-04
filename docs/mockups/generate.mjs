// Standalone mockup generator for the planned SVG output.
// This is not the app implementation; it is a reference rendering used in the mockups.
import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const __dirname = dirname(fileURLToPath(import.meta.url))

const PAGE_W = 210
const PAGE_H = 297
const MARGIN = 10
const GAP = 2.54
const GRID = 2.54
const PIN_FONT = 2.0
const TITLE_FONT = 1.8
const PAD = 0.5
const ROW_GAP = 0.35
const TITLE_GUTTER = 2.2
const DASH = 0.1

const BLACK = '#000000'
const RED = '#d00000'

const pin = (text, color = BLACK) => ({ text, color })

const labels = {
  nano: {
    id: 'nano',
    name: 'Arduino Nano',
    columns: 2,
    width: 12,
    gridStep: 2.54,
    textOrientation: 'horizontal',
    verticalTextDirection: 'up',
    nameSide: 'right',
    showName: true,
    // First half = left column top->bottom, second half = right column top->bottom.
    pins: [
      pin('VIN', RED), pin('GND'), pin('RST'), pin('5V', RED), pin('A7'),
      pin('A6'), pin('A5'), pin('A4'), pin('A3'), pin('A2'),
      pin('A1'), pin('A0'), pin('REF'), pin('3V3', RED), pin('D13'),
      pin('TX1'), pin('RX0'), pin('RST'), pin('GND'), pin('D2'),
      pin('D3'), pin('D4'), pin('D5'), pin('D6'), pin('D7'),
      pin('D8'), pin('D9'), pin('D10'), pin('D11'), pin('D12'),
    ],
  },
  pico: {
    id: 'pico',
    name: 'Pico',
    columns: 1,
    width: 12,
    gridStep: 2.54,
    textOrientation: 'horizontal',
    verticalTextDirection: 'up',
    nameSide: 'right',
    showName: true,
    pins: [
      pin('GP0'), pin('GP1'), pin('GND'), pin('GP2'), pin('GP3'),
      pin('GP4'), pin('GP5'), pin('GND'), pin('GP6'), pin('GP7'),
      pin('GP8'), pin('GP9'), pin('GND'), pin('GP10'), pin('GP11'),
      pin('GP12'), pin('GP13'), pin('GND'), pin('GP14'), pin('GP15'),
    ],
  },
  esp32: {
    id: 'esp32',
    name: 'ESP32-ETH01',
    columns: 1,
    width: 16,
    gridStep: 2.54,
    textOrientation: 'horizontal',
    verticalTextDirection: 'up',
    nameSide: 'right',
    showName: true,
    pins: [
      pin('5V', RED), pin('GND'), pin('3V3', RED), pin('EN'), pin('CFG'),
      pin('485EN'), pin('RXD'), pin('TXD'), pin('GND'), pin('LINK'),
      pin('IO0'), pin('IO2'), pin('GND'),
    ],
  },
  i2c: {
    id: 'i2c',
    name: 'I2C',
    columns: 1,
    width: 9,
    gridStep: 2.54,
    textOrientation: 'horizontal',
    verticalTextDirection: 'up',
    nameSide: 'right',
    showName: true,
    pins: [pin('VCC', RED), pin('GND'), pin('SDA'), pin('SCL')],
  },
  uart: {
    id: 'uart',
    name: 'UART',
    columns: 1,
    width: 9,
    gridStep: 2.54,
    textOrientation: 'vertical',
    verticalTextDirection: 'up',
    nameSide: 'right',
    showName: true,
    pins: [pin('5V', RED), pin('TX'), pin('RX'), pin('GND')],
  },
  servo: {
    id: 'servo',
    name: 'Servo',
    columns: 1,
    width: 9,
    gridStep: 2.0,
    textOrientation: 'horizontal',
    verticalTextDirection: 'up',
    nameSide: 'right',
    showName: true,
    pins: [pin('PWM'), pin('V+', RED), pin('GND')],
  },
}

const project = {
  name: 'Метеостанция v2',
  entries: [
    { labelId: 'nano', count: 1, mirrored: false },
    { labelId: 'nano', count: 1, mirrored: true },
    { labelId: 'pico', count: 2, mirrored: false },
    { labelId: 'esp32', count: 1, mirrored: false },
    { labelId: 'i2c', count: 3, mirrored: false },
    { labelId: 'uart', count: 1, mirrored: false },
  ],
}

const project2 = {
  name: 'Робот-манипулятор',
  entries: [
    { labelId: 'pico', count: 1, mirrored: false },
    { labelId: 'i2c', count: 2, mirrored: false },
    { labelId: 'uart', count: 1, mirrored: false },
    { labelId: 'servo', count: 3, mirrored: false },
  ],
}

const esc = (s) =>
  String(s)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')

const n = (v) => {
  const s = Number(v).toFixed(3)
  return s.replace(/\.?0+$/, '')
}

// Rough width estimate for the reference mockup only.
// The real app will measure text with Canvas before generating the SVG.
const textWidth = (text, fontSize) => [...text].length * fontSize * 0.6

// maxWidth / maxHeight are in mm. The returned font size is chosen so the
// text box (after the optional -90В° rotation) fits the cell.
function fitSize(text, maxWidth, maxHeight, preferred, rotated) {
  const w1 = Math.max(0.15, textWidth(text, 1))
  const byWidth = rotated ? maxWidth : maxWidth / w1
  const byHeight = rotated ? maxHeight / w1 : maxHeight
  return Math.max(0.25, Math.min(preferred, byWidth, byHeight))
}

function textElement({ text, color, size, x, y, anchor, rotateAround, angle = -90 }) {
  const common = `font-family="Arial, Helvetica, sans-serif" font-size="${n(size)}" fill="${color}" dominant-baseline="central"`
  if (rotateAround) {
    return `<g transform="translate(${n(rotateAround.x)} ${n(rotateAround.y)}) rotate(${n(angle)})"><text x="0" y="0" text-anchor="${anchor}" ${common}>${esc(text)}</text></g>`
  }
  return `<text x="${n(x)}" y="${n(y)}" text-anchor="${anchor}" ${common}>${esc(text)}</text>`
}

function layoutLabel(label, mirrored) {
  const W = label.width
  const gridStep = label.gridStep ?? 2.54
  const columns = label.columns
  const rotatedText = label.textOrientation === 'vertical'
  const angle = label.verticalTextDirection === 'down' ? 90 : -90
  const nameSide = label.nameSide ?? 'right'
  let left = []
  let right = []
  let rows = 0

  if (columns === 2) {
    const half = Math.ceil(label.pins.length / 2)
    left = label.pins.slice(0, half)
    right = label.pins.slice(half)
    if (mirrored) [left, right] = [right, left]
    rows = Math.max(left.length, right.length)
  } else {
    left = [...label.pins]
    rows = left.length
  }

  const H = rows * gridStep
  const parts = []

  // Cut outline
  parts.push(
    `<rect x="0" y="0" width="${n(W)}" height="${n(H)}" fill="none" stroke="${BLACK}" stroke-width="${DASH}" stroke-dasharray="0.6 0.6"/>`
  )

  const gutter = label.showName ? TITLE_GUTTER : 0
  const pinAreaW = Math.max(0.6, W - gutter - 2 * PAD)
  const columnW = columns === 2 ? pinAreaW / 2 : pinAreaW
  // Rotated text uses its length along the row, so keep a bigger gap between rows.
  const cellH = Math.max(0.6, gridStep - (rotatedText ? 0.7 : ROW_GAP))
  const pinStartX = columns === 1 && nameSide === 'left' ? gutter + PAD : PAD

  // Title: vertical in the center for 2 columns, vertical on the chosen side for 1 column.
  if (label.showName) {
    const nameW1 = Math.max(0.15, textWidth(label.name, 1))
    const titleSize = Math.max(
      0.25,
      Math.min(TITLE_FONT, Math.max(0.6, gutter - 0.3), (H - 2 * PAD) / nameW1)
    )
    const titleX = columns === 2 ? W / 2 : nameSide === 'left' ? gutter / 2 : W - gutter / 2
    parts.push(
      textElement({
        text: label.name,
        color: BLACK,
        size: titleSize,
        anchor: 'middle',
        rotateAround: { x: titleX, y: H / 2 },
        angle,
      })
    )
  }

  for (let i = 0; i < rows; i++) {
    const cy = (i + 0.5) * gridStep
    const leftPin = left[i]
    const rightPin = right[i]

    if (leftPin) {
      const size = fitSize(leftPin.text, columnW, cellH, PIN_FONT, rotatedText)
      if (rotatedText) {
        const cx = pinStartX + columnW / 2
        parts.push(textElement({ text: leftPin.text, color: leftPin.color, size, anchor: 'middle', rotateAround: { x: cx, y: cy }, angle }))
      } else {
        parts.push(textElement({ text: leftPin.text, color: leftPin.color, size, x: pinStartX, y: cy, anchor: 'start' }))
      }
    }

    if (rightPin) {
      const size = fitSize(rightPin.text, columnW, cellH, PIN_FONT, rotatedText)
      if (rotatedText) {
        const cx = W - PAD - columnW / 2
        parts.push(textElement({ text: rightPin.text, color: rightPin.color, size, anchor: 'middle', rotateAround: { x: cx, y: cy }, angle }))
      } else {
        parts.push(textElement({ text: rightPin.text, color: rightPin.color, size, x: W - PAD, y: cy, anchor: 'end' }))
      }
    }
  }

  return {
    width: W,
    height: H,
    inner: `<g class="label" data-label="${esc(label.name)}">${parts.join('')}</g>`,
  }
}

function placeLabel(label, mirrored, x, y) {
  const local = layoutLabel(label, mirrored)
  return {
    ...local,
    body: `<g transform="translate(${n(x)} ${n(y)})">${local.inner}</g>`,
  }
}

function pack(project, labels) {
  const instances = []
  for (const entry of project.entries) {
    const label = labels[entry.labelId]
    if (!label) continue
    for (let i = 0; i < entry.count; i++) {
      const local = layoutLabel(label, entry.mirrored)
      instances.push({
        label,
        mirrored: entry.mirrored,
        width: local.width,
        height: local.height,
      })
    }
  }

  const pages = []
  let page = []
  let cursorX = MARGIN
  let cursorY = MARGIN
  let rowH = 0

  const newPage = () => {
    pages.push(page)
    page = []
    cursorX = MARGIN
    cursorY = MARGIN
    rowH = 0
  }

  for (const instance of instances) {
    if (cursorX + instance.width > PAGE_W - MARGIN + 0.0001) {
      cursorX = MARGIN
      cursorY += rowH + GAP
      rowH = 0
    }
    if (cursorY + instance.height > PAGE_H - MARGIN + 0.0001) {
      newPage()
    }
    page.push({ ...instance, x: cursorX, y: cursorY })
    cursorX += instance.width + GAP
    rowH = Math.max(rowH, instance.height)
  }
  if (page.length) pages.push(page)
  return pages
}

function render(project, labels) {
  const pages = pack(project, labels)
  const svgPages = pages.map((page, index) => {
    const content = page
      .map((item) => placeLabel(item.label, item.mirrored, item.x, item.y).body)
      .join('')
    return `<g id="page-${index + 1}">${content}</g>`
  })

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${PAGE_W}mm" height="${PAGE_H * pages.length}mm" viewBox="0 0 ${PAGE_W} ${PAGE_H * pages.length}" version="1.1" id="pcb-labels-sheet">
  <title>${esc(project.name)} — PCB labels</title>
  <desc>Generated example for the interface mockup. Units: mm. A4 pages stacked vertically.</desc>
  <rect x="0" y="0" width="${PAGE_W}" height="${PAGE_H * pages.length}" fill="#ffffff"/>
  ${svgPages.join('\n  ')}
</svg>
`
}

function renderLabelStandalone(label, mirrored) {
  const local = layoutLabel(label, mirrored)
  const pad = 2
  const w = local.width
  const h = local.height
  const gridStep = label.gridStep ?? 2.54
  const gridLines = []
  for (let x = 0; x <= w + 0.001; x += gridStep) {
    gridLines.push(`<line x1="${n(x)}" y1="0" x2="${n(x)}" y2="${n(h)}"/>`)
  }
  for (let y = 0; y <= h + 0.001; y += gridStep) {
    gridLines.push(`<line x1="0" y1="${n(y)}" x2="${n(w)}" y2="${n(y)}"/>`)
  }
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${n(w + pad * 2)}mm" height="${n(h + pad * 2)}mm" viewBox="0 0 ${n(w + pad * 2)} ${n(h + pad * 2)}" version="1.1">
  <title>${esc(label.name)}${mirrored ? ' (mirrored)' : ''}</title>
  <rect x="0" y="0" width="${n(w + pad * 2)}" height="${n(h + pad * 2)}" fill="#ffffff"/>
  <g transform="translate(${n(pad)} ${n(pad)})" stroke="#b9d4ff" stroke-width="0.05" opacity="0.85">${gridLines.join('')}</g>
  <g transform="translate(${n(pad)} ${n(pad)})">${local.inner}</g>
</svg>
`
}

const svg = render(project, labels)
writeFileSync(join(__dirname, 'example-output.svg'), svg, 'utf8')

// Also write single-page version for embedding in the UI mockup.
const page1 = render(project, labels).replace(
  /height="[\d.]+mm" viewBox="0 0 210 [\d.]+"/,
  'height="297mm" viewBox="0 0 210 297"'
)
writeFileSync(join(__dirname, 'example-output-page1.svg'), page1, 'utf8')

const robotSvg = render(project2, labels)
writeFileSync(join(__dirname, 'example-output-robot.svg'), robotSvg, 'utf8')

for (const [file, id, mirrored] of [
  ['label-nano.svg', 'nano', false],
  ['label-nano-mirrored.svg', 'nano', true],
  ['label-pico.svg', 'pico', false],
  ['label-uart.svg', 'uart', false],
  ['label-servo.svg', 'servo', false],
]) {
  writeFileSync(join(__dirname, file), renderLabelStandalone(labels[id], mirrored), 'utf8')
}

console.log('Wrote sheet and label previews')
console.log('Pages:', pack(project, labels).length)

