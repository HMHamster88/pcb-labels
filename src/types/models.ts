export type Locale = 'ru' | 'en'
export type TextOrientation = 'horizontal' | 'vertical'
export type VerticalTextDirection = 'up' | 'down'
export type NameSide = 'left' | 'right'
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
  nameSide: NameSide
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
  mirrored: boolean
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
  label: LabelDefinition
  mirrored: boolean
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
