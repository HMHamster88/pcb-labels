import type { LabelDefinition, Pin, Project } from '@/types/models'
import { DEFAULT_GAP, DEFAULT_GRID_STEP, DEFAULT_MARGIN } from './constants'
import { nowIso } from './format'
import { createId } from './id'

function pin(text: string, color = '#000000'): Pin {
  return { id: createId('pin'), text, color }
}

function label(
  name: string,
  columns: 1 | 2,
  width: number,
  gridStep: number,
  pins: Pin[],
  extra: Partial<LabelDefinition> = {},
): LabelDefinition {
  const timestamp = nowIso()
  return {
    id: createId('lbl'),
    name,
    columns,
    width,
    gridStep,
    textOrientation: 'horizontal',
    verticalTextDirection: 'up',
    showName: true,
    pins,
    createdAt: timestamp,
    updatedAt: timestamp,
    ...extra,
  }
}

export function createDemoData(names?: {
  weather?: string
  robot?: string
}): { labels: LabelDefinition[]; projects: Project[] } {
  const nano = label(
    'Arduino Nano',
    2,
    12,
    DEFAULT_GRID_STEP,
    [
      pin('VIN', '#d00000'), pin('GND'), pin('RST'), pin('5V', '#d00000'), pin('A7'),
      pin('A6'), pin('A5'), pin('A4'), pin('A3'), pin('A2'),
      pin('A1'), pin('A0'), pin('REF'), pin('3V3', '#d00000'), pin('D13'),
      pin('TX1'), pin('RX0'), pin('RST'), pin('GND'), pin('D2'),
      pin('D3'), pin('D4'), pin('D5'), pin('D6'), pin('D7'),
      pin('D8'), pin('D9'), pin('D10'), pin('D11'), pin('D12'),
    ],
  )

  const pico = label(
    'Pico',
    1,
    12,
    DEFAULT_GRID_STEP,
    [
      pin('GP0'), pin('GP1'), pin('GND'), pin('GP2'), pin('GP3'),
      pin('GP4'), pin('GP5'), pin('GND'), pin('GP6'), pin('GP7'),
      pin('GP8'), pin('GP9'), pin('GND'), pin('GP10'), pin('GP11'),
      pin('GP12'), pin('GP13'), pin('GND'), pin('GP14'), pin('GP15'),
    ],
  )

  const i2c = label('I2C', 1, 9, DEFAULT_GRID_STEP, [
    pin('VCC', '#d00000'),
    pin('GND'),
    pin('SDA'),
    pin('SCL'),
  ])

  const uart = label(
    'UART',
    1,
    9,
    DEFAULT_GRID_STEP,
    [pin('5V', '#d00000'), pin('TX'), pin('RX'), pin('GND')],
    { textOrientation: 'vertical' },
  )

  const servo = label('Servo', 1, 9, 2, [
    pin('PWM'),
    pin('V+', '#d00000'),
    pin('GND'),
  ])

  const labels = [nano, pico, i2c, uart, servo]
  const timestamp = nowIso()

  const weather: Project = {
    id: createId('prj'),
    name: names?.weather ?? 'Метеостанция v2',
    page: { size: 'A4', margin: DEFAULT_MARGIN, gap: DEFAULT_GAP },
    labels: [
      { id: createId('ple'), labelId: nano.id, count: 1, mirrorX: false, mirrorY: false, rotation: 0 },
      { id: createId('ple'), labelId: nano.id, count: 1, mirrorX: true, mirrorY: false, rotation: 0 },
      { id: createId('ple'), labelId: pico.id, count: 2, mirrorX: false, mirrorY: false, rotation: 0 },
      { id: createId('ple'), labelId: i2c.id, count: 3, mirrorX: false, mirrorY: false, rotation: 0 },
      { id: createId('ple'), labelId: uart.id, count: 1, mirrorX: false, mirrorY: false, rotation: 0 },
    ],
    createdAt: timestamp,
    updatedAt: timestamp,
  }

  const robot: Project = {
    id: createId('prj'),
    name: names?.robot ?? 'Робот-манипулятор',
    page: { size: 'A4', margin: DEFAULT_MARGIN, gap: DEFAULT_GAP },
    labels: [
      { id: createId('ple'), labelId: pico.id, count: 1, mirrorX: false, mirrorY: false, rotation: 0 },
      { id: createId('ple'), labelId: i2c.id, count: 2, mirrorX: false, mirrorY: false, rotation: 0 },
      { id: createId('ple'), labelId: uart.id, count: 1, mirrorX: false, mirrorY: false, rotation: 0 },
      { id: createId('ple'), labelId: servo.id, count: 3, mirrorX: false, mirrorY: false, rotation: 0 },
    ],
    createdAt: timestamp,
    updatedAt: timestamp,
  }

  return { labels, projects: [weather, robot] }
}
