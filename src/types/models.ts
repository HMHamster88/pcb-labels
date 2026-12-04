export type Locale = 'ru' | 'en'
export type TextOrientation = 'horizontal' | 'vertical'
export type VerticalTextDirection = 'up' | 'down'
export type Rotation = 0 | 90 | 180 | 270
export type PageSize = 'A4'

export interface Pin {
  id: string
  text: string
  color: string
}

export interface LabelDefinition {
  id: string
  name: string
  columns: 1 | 2
  width: number
  gridStep: number
  textOrientation: TextOrientation
  verticalTextDirection: VerticalTextDirection
  showName: boolean
  pins: Pin[]
  createdAt: string
  updatedAt: string
}

export type LabelInput = Omit<LabelDefinition, 'id' | 'createdAt' | 'updatedAt'>

export interface ProjectLabelEntry {
  id: string
  labelId: string
  count: number
  mirrorX: boolean
  mirrorY: boolean
  rotation: Rotation
}

export interface ProjectPageSettings {
  size: PageSize
  margin: number
  gap: number
}

export interface Project {
  id: string
  name: string
  page: ProjectPageSettings
  labels: ProjectLabelEntry[]
  createdAt: string
  updatedAt: string
}

export interface AppSettings {
  activeProjectId?: string
}

export interface AppData {
  version: number
  labels: LabelDefinition[]
  projects: Project[]
  settings: AppSettings
}

export interface LabelLayout {
  width: number
  height: number
  inner: string
  titleFontSize: number
  pinFontSizes: number[]
  minPinFontSize: number
}

export interface PlacedLabel {
  entryId: string
  label: LabelDefinition
  mirrorX: boolean
  mirrorY: boolean
  rotation: Rotation
  x: number
  y: number
  width: number
  height: number
  inner: string
}

export interface SheetPage {
  index: number
  placements: PlacedLabel[]
}

export interface ProjectSheets {
  pages: string[]
  pageCount: number
  instanceCount: number
}
