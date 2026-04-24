<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import grapesjs from 'grapesjs'
import AiBuildDialog from './AiBuildDialog.vue'
import {
  type AiNavigationItem,
  type AiThemeDefinition,
  type AiSelectedBlock,
  generateAiSite,
} from '../api/ai'
import {
  AI_STYLE,
  BLOCK_LIBRARY,
  ICON_CATALOG,
  buildThemeStyle,
  CANVAS_STYLE,
  DEFAULT_THEME,
  EMPTY_COMPONENTS,
  extractEditableBlockState,
  getBlockDefinition,
  getBlockVariantOptions,
  mergeThemeStyle,
  renderAiSiteResult,
  renderAiBlock,
  resolveThemePreset,
  STARTER_COMPONENTS,
} from '../lib/blockLibrary'
import {
  DEFAULT_INDUSTRY_PROFILE_ID,
  INDUSTRY_PROFILES,
  getIndustryProfile,
  type IndustryProfileEntry,
} from '../lib/industryProfiles'
import 'grapesjs/dist/css/grapes.min.css'

const editorCanvas = ref<HTMLDivElement | null>(null)
const blocksPanel = ref<HTMLDivElement | null>(null)
const stylesPanel = ref<HTMLDivElement | null>(null)
const layersPanel = ref<HTMLDivElement | null>(null)
const traitsPanel = ref<HTMLDivElement | null>(null)

const devices = [
  { name: 'Desktop', label: '桌面' },
  { name: 'Tablet', label: '平板' },
  { name: 'Mobile portrait', label: '手机' },
] as const

type DeviceName = (typeof devices)[number]['name']
type GrapesEditorInstance = ReturnType<typeof grapesjs.init>
type GrapesComponentLike = {
  getAttributes?: () => Record<string, string>
  parent?: () => GrapesComponentLike | null
  toHTML?: () => string
  replaceWith?: (markup: string) => unknown
}

const STORAGE_KEY = 'ai-website-builder-grapesjs-block-driven-v3'
const THEME_STORAGE_KEY = `${STORAGE_KEY}:theme`
const PROFILE_OVERRIDE_STORAGE_KEY = `${STORAGE_KEY}:profile-override`
const PROFILE_CONTEXT_STORAGE_KEY = `${STORAGE_KEY}:profile-context`

type ResolvedProfileContext = {
  resolvedIndustry?: string
  resolvedProfileId?: string
  siteType?: string
  primaryGoal?: string
}

type BlockEditorDraft = {
  title: string
  body: string
  itemsText: string
  primaryAction: string
  secondaryAction: string
  icon: string
  imageSrc: string
  imageAlt: string
  imageHint: string
}

type BlockEditorConfig = {
  title?: boolean
  body?: boolean
  items?: boolean
  primaryAction?: boolean
  secondaryAction?: boolean
  icon?: boolean
  image?: boolean
  titleLabel?: string
  bodyLabel?: string
  itemsLabel?: string
  itemsPlaceholder?: string
  primaryActionLabel?: string
  secondaryActionLabel?: string
  iconLabel?: string
}

const blockEditorConfigs: Partial<Record<AiSelectedBlock['type'], BlockEditorConfig>> = {
  'heading-only': { title: true, titleLabel: '标题' },
  'paragraph-only': { body: true, bodyLabel: '正文' },
  'single-image': { body: true, bodyLabel: '图片说明', image: true },
  'image-text-stack': { title: true, body: true, image: true },
  'button-group': {
    items: true,
    itemsLabel: '按钮文案',
    itemsPlaceholder: '每行一个按钮',
    primaryAction: true,
    secondaryAction: true,
    primaryActionLabel: '主按钮',
    secondaryActionLabel: '次按钮',
  },
  button: {
    primaryAction: true,
    body: true,
    primaryActionLabel: '按钮文案',
    bodyLabel: '链接地址',
  },
  'icon-button': {
    primaryAction: true,
    body: true,
    icon: true,
    primaryActionLabel: '按钮文案',
    bodyLabel: '链接地址',
    iconLabel: '按钮图标',
  },
  'link-inline': {
    primaryAction: true,
    body: true,
    primaryActionLabel: '链接文案',
    bodyLabel: '链接地址',
  },
  'layout-2col': {
    body: true,
    bodyLabel: '空容器提示',
    items: true,
    itemsLabel: '列标题',
    itemsPlaceholder: '每行一个列标题',
  },
  'layout-3col': {
    body: true,
    bodyLabel: '空容器提示',
    items: true,
    itemsLabel: '列标题',
    itemsPlaceholder: '每行一个列标题',
  },
  'card-basic': { title: true, body: true, primaryAction: true, image: true },
  quote: { title: true, titleLabel: '署名', body: true, bodyLabel: '引言' },
  'list-block': {
    title: true,
    body: true,
    items: true,
    itemsLabel: '列表项',
    itemsPlaceholder: '每行一个列表项',
  },
  'gallery-grid': {
    title: true,
    body: true,
    items: true,
    itemsLabel: '图片说明',
    itemsPlaceholder: '每行一个图片说明',
  },
  'form-basic': {
    title: true,
    body: true,
    items: true,
    itemsLabel: '字段标签',
    itemsPlaceholder: '每行一个字段',
    primaryAction: true,
    primaryActionLabel: '提交按钮',
  },
  'contact-info': {
    title: true,
    body: true,
    items: true,
    itemsLabel: '联系信息',
    itemsPlaceholder: '每行一条联系信息',
  },
  'map-block': {
    title: true,
    body: true,
    image: true,
  },
  'stat-basic': {
    title: true,
    titleLabel: '数值',
    body: true,
    bodyLabel: '说明',
  },
}

const activeDevice = ref<DeviceName>('Desktop')
const isPreviewMode = ref(false)
const exportCode = ref('')
const showAiBuildDialog = ref(false)
const aiPrompt = ref('')
const aiBuildError = ref('')
const isAiGenerating = ref(false)
const copyLabel = ref('复制代码')
const aiSelectionSummary = ref('')
const selectedAiBlocks = ref<AiSelectedBlock[]>([])
const currentTheme = ref<AiThemeDefinition>(loadStoredTheme())
const manualProfileOverride = ref(loadStoredProfileOverride())
const resolvedProfileContext = ref<ResolvedProfileContext>(loadStoredProfileContext())
const aiSelectedThemeName = ref(currentTheme.value.name)
const hasStoredTheme = ref(
  typeof window !== 'undefined' &&
  Boolean(window.localStorage.getItem(THEME_STORAGE_KEY)),
)
const selectedEditableBlock = ref<AiSelectedBlock | null>(null)
const selectedVariantOptions = ref<
  Array<{ id: string; label: string; description: string }>
>([])
const navigationDraft = ref('')
const navigationDraftError = ref('')
const isNavigationDraftFocused = ref(false)
const blockEditorDraft = ref<BlockEditorDraft>({
  title: '',
  body: '',
  itemsText: '',
  primaryAction: '',
  secondaryAction: '',
  icon: '',
  imageSrc: '',
  imageAlt: '',
  imageHint: '',
})
const blockEditorError = ref('')
const isBlockEditorFocused = ref(false)

const effectiveIndustryProfile = computed<IndustryProfileEntry>(() => {
  const resolvedProfile =
    getIndustryProfile(manualProfileOverride.value) ??
    getIndustryProfile(resolvedProfileContext.value.resolvedProfileId) ??
    getIndustryProfile(DEFAULT_INDUSTRY_PROFILE_ID)

  return resolvedProfile as IndustryProfileEntry
})

const effectiveIndustryLabel = computed(
  () =>
    resolvedProfileContext.value.resolvedIndustry ??
    effectiveIndustryProfile.value.fitIndustries[0] ??
    effectiveIndustryProfile.value.label,
)

const recommendedProfileBlocks = computed(() =>
  effectiveIndustryProfile.value.preferredBlocks
    .map((blockId) => getBlockDefinition(blockId)?.label ?? blockId)
    .slice(0, 6),
)

const currentBlockEditorConfig = computed<BlockEditorConfig | null>(() => {
  if (!selectedEditableBlock.value) {
    return null
  }

  return blockEditorConfigs[selectedEditableBlock.value.type] ?? null
})

let editor: GrapesEditorInstance | null = null
let selectedBlockComponent: GrapesComponentLike | null = null
let selectedSyncTimer: number | undefined

function loadStoredTheme(): AiThemeDefinition {
  if (typeof window === 'undefined') {
    return { ...DEFAULT_THEME }
  }

  try {
    const rawTheme = window.localStorage.getItem(THEME_STORAGE_KEY)
    if (!rawTheme) {
      return { ...DEFAULT_THEME }
    }

    return {
      ...DEFAULT_THEME,
      ...(JSON.parse(rawTheme) as Partial<AiThemeDefinition>),
    }
  } catch {
    return { ...DEFAULT_THEME }
  }
}

function loadStoredProfileOverride(): string {
  if (typeof window === 'undefined') {
    return ''
  }

  return window.localStorage.getItem(PROFILE_OVERRIDE_STORAGE_KEY) ?? ''
}

function persistProfileOverride(profileId: string) {
  if (typeof window === 'undefined') {
    return
  }

  if (!profileId) {
    window.localStorage.removeItem(PROFILE_OVERRIDE_STORAGE_KEY)
    return
  }

  window.localStorage.setItem(PROFILE_OVERRIDE_STORAGE_KEY, profileId)
}

function loadStoredProfileContext(): ResolvedProfileContext {
  if (typeof window === 'undefined') {
    return {}
  }

  try {
    const rawContext = window.localStorage.getItem(PROFILE_CONTEXT_STORAGE_KEY)
    return rawContext ? (JSON.parse(rawContext) as ResolvedProfileContext) : {}
  } catch {
    return {}
  }
}

function persistProfileContext(context: ResolvedProfileContext) {
  if (typeof window === 'undefined') {
    return
  }

  window.localStorage.setItem(PROFILE_CONTEXT_STORAGE_KEY, JSON.stringify(context))
}

function persistTheme(theme: AiThemeDefinition) {
  if (typeof window === 'undefined') {
    return
  }

  window.localStorage.setItem(THEME_STORAGE_KEY, JSON.stringify(theme))
  hasStoredTheme.value = true
}

function replaceTheme(theme: AiThemeDefinition) {
  currentTheme.value = { ...theme }
  aiSelectedThemeName.value = theme.name
  persistTheme(theme)

  if (!editor) {
    return
  }

  editor.setStyle(buildThemeStyle(theme))
}

function mergeTheme(theme: AiThemeDefinition) {
  currentTheme.value = { ...theme }
  aiSelectedThemeName.value = theme.name
  persistTheme(theme)

  if (!editor) {
    return
  }

  editor.setStyle(mergeThemeStyle(theme, editor.getCss()))
}

function applyProfileTheme(profile: IndustryProfileEntry | undefined) {
  if (!profile) {
    replaceTheme({ ...DEFAULT_THEME })
    return
  }

  replaceTheme(resolveThemePreset(profile.themePreset))
}

function handleProfileOverrideChange(nextProfileId: string) {
  manualProfileOverride.value = nextProfileId
  persistProfileOverride(nextProfileId)
  applyProfileTheme(
    getIndustryProfile(nextProfileId) ??
      getIndustryProfile(resolvedProfileContext.value.resolvedProfileId) ??
      getIndustryProfile(DEFAULT_INDUSTRY_PROFILE_ID),
  )
}

function registerBlocks(editorInstance: GrapesEditorInstance) {
  const blockManager = editorInstance.BlockManager

  BLOCK_LIBRARY.forEach((block) => {
    blockManager.add(block.id, {
      label: block.label,
      category: block.category,
      content: block.content,
    })
  })
}

function registerCanvasComponentTypes(editorInstance: GrapesEditorInstance) {
  const domComponents = (editorInstance as unknown as {
    DomComponents?: { addType?: (type: string, options: unknown) => void }
  }).DomComponents

  domComponents?.addType?.('ai-layout-block', {
    model: {
      defaults: {
        droppable: false,
      },
    },
  })

  domComponents?.addType?.('ai-layout-slot', {
    model: {
      defaults: {
        droppable: true,
        draggable: false,
        copyable: false,
        stylable: [
          'background',
          'background-color',
          'border',
          'border-radius',
          'padding',
          'margin',
          'min-height',
          'gap',
        ],
      },
    },
  })

  domComponents?.addType?.('ai-layout-slot-placeholder', {
    model: {
      defaults: {
        droppable: false,
        draggable: false,
        selectable: false,
        hoverable: false,
        copyable: false,
        removable: false,
        editable: false,
        badgable: false,
        highlightable: false,
        layerable: false,
      },
    },
  })
}

function resetAiSelection() {
  aiSelectionSummary.value = ''
  selectedAiBlocks.value = []
  aiSelectedThemeName.value = currentTheme.value.name
}

function resetVariantSelection() {
  selectedEditableBlock.value = null
  selectedVariantOptions.value = []
  selectedBlockComponent = null
  navigationDraft.value = ''
  navigationDraftError.value = ''
  isNavigationDraftFocused.value = false
  blockEditorDraft.value = buildBlockEditorDraft({
    type: '',
    order: 0,
    label: '',
    category: '',
    description: '',
    reason: '',
    variant: '',
    density: '',
    title: '',
    body: '',
    items: [],
    itemImages: [],
  } as AiSelectedBlock)
  blockEditorError.value = ''
  isBlockEditorFocused.value = false
}

function setStarterContent() {
  if (!editor) {
    return
  }

  editor.setComponents(STARTER_COMPONENTS)
  applyProfileTheme(effectiveIndustryProfile.value)
  exportCode.value = ''
  copyLabel.value = '复制代码'
  resetAiSelection()
  void editor.store()
}

function setEmptyContent() {
  if (!editor) {
    return
  }

  editor.setComponents(EMPTY_COMPONENTS)
  applyProfileTheme(effectiveIndustryProfile.value)
  exportCode.value = ''
  copyLabel.value = '复制代码'
  resetAiSelection()
  void editor.store()
}

function setDevice(deviceName: DeviceName) {
  if (!editor) {
    return
  }

  editor.setDevice(deviceName)
  activeDevice.value = deviceName
}

function togglePreview() {
  if (!editor) {
    return
  }

  if (isPreviewMode.value) {
    editor.stopCommand('preview')
  } else {
    editor.runCommand('preview')
  }
}

function captureExport() {
  if (!editor) {
    return
  }

  const css = mergeThemeStyle(currentTheme.value, editor.getCss())
  const html = editor.getHtml()
  exportCode.value = `<style>\n${css}\n</style>\n${html}`
  copyLabel.value = '复制代码'
}

function updateThemeField<Key extends keyof AiThemeDefinition>(
  key: Key,
  value: AiThemeDefinition[Key],
) {
  mergeTheme({
    ...currentTheme.value,
    [key]: value,
  })
}

async function copyExport() {
  if (!exportCode.value || !navigator.clipboard) {
    copyLabel.value = '复制失败'
    return
  }

  try {
    await navigator.clipboard.writeText(exportCode.value)
    copyLabel.value = '已复制'
  } catch {
    copyLabel.value = '复制失败'
  }
}

function openAiBuildDialog() {
  aiBuildError.value = ''
  showAiBuildDialog.value = true
}

function closeAiBuildDialog() {
  if (isAiGenerating.value) {
    return
  }

  aiBuildError.value = ''
  showAiBuildDialog.value = false
}

function handleAiDialogOpenChange(nextOpen: boolean) {
  if (nextOpen) {
    showAiBuildDialog.value = true
    return
  }

  closeAiBuildDialog()
}

function getSelectedVariantDescription(): string {
  if (!selectedEditableBlock.value) {
    return ''
  }

  return (
    selectedVariantOptions.value.find(
      (variant) => variant.id === selectedEditableBlock.value?.variant,
    )?.description ?? ''
  )
}

function buildBlockEditorDraft(block: AiSelectedBlock): BlockEditorDraft {
  return {
    title: block.title ?? '',
    body: block.body ?? '',
    itemsText: (block.items ?? []).join('\n'),
    primaryAction: block.primaryAction ?? '',
    secondaryAction: block.secondaryAction ?? '',
    icon: block.icon ?? '',
    imageSrc: block.image?.src ?? '',
    imageAlt: block.image?.alt ?? '',
    imageHint: block.image?.hint ?? '',
  }
}

function syncBlockEditorDraft(block: AiSelectedBlock | null) {
  if (!block || !currentBlockEditorConfig.value || isBlockEditorFocused.value) {
    return
  }

  blockEditorDraft.value = buildBlockEditorDraft(block)
  blockEditorError.value = ''
}

function parseDraftItems(value: string): string[] {
  return value
    .split(/\r?\n/)
    .map((item) => item.trim())
    .filter(Boolean)
}

function applyBlockEditorDraft() {
  if (!selectedEditableBlock.value || !currentBlockEditorConfig.value) {
    return
  }

  const config = currentBlockEditorConfig.value
  const draft = blockEditorDraft.value
  const nextItems = config.items ? parseDraftItems(draft.itemsText) : selectedEditableBlock.value.items

  const nextImage =
    config.image
      ? draft.imageAlt.trim() || draft.imageSrc.trim() || draft.imageHint.trim()
        ? {
            src: draft.imageSrc.trim() || null,
            alt: draft.imageAlt.trim() || selectedEditableBlock.value.title || 'Block image',
            hint: draft.imageHint.trim() || null,
          }
        : null
      : selectedEditableBlock.value.image ?? null

  blockEditorError.value = ''

  replaceSelectedBlock({
    ...selectedEditableBlock.value,
    title: config.title ? draft.title.trim() || selectedEditableBlock.value.title : selectedEditableBlock.value.title,
    body: config.body ? draft.body.trim() : selectedEditableBlock.value.body,
    items: nextItems,
    primaryAction: config.primaryAction
      ? draft.primaryAction.trim() || null
      : selectedEditableBlock.value.primaryAction ?? null,
    secondaryAction: config.secondaryAction
      ? draft.secondaryAction.trim() || null
      : selectedEditableBlock.value.secondaryAction ?? null,
    icon: config.icon ? draft.icon || null : selectedEditableBlock.value.icon ?? null,
    image: nextImage,
  })
}

function handleBlockEditorFocus(visible: boolean) {
  isBlockEditorFocused.value = visible
}

function handleBlockEditorFocusOut(event: FocusEvent) {
  const currentTarget = event.currentTarget as Node | null
  const nextTarget = event.relatedTarget as Node | null

  if (!currentTarget || !nextTarget || !currentTarget.contains(nextTarget)) {
    isBlockEditorFocused.value = false
  }
}

function buildFallbackNavigationItems(items: string[]): AiNavigationItem[] {
  return items
    .filter((item) => item.trim())
    .map((item) => ({
      label: item.trim(),
      href: '#',
      children: [],
    }))
}

function formatNavigationDraft(
  navigationItems: AiNavigationItem[] | undefined,
  fallbackItems: string[],
): string {
  const source =
    navigationItems && navigationItems.length > 0
      ? navigationItems
      : buildFallbackNavigationItems(fallbackItems)

  return source
    .flatMap((item) => {
      const topLine = `${item.label}${item.href ? ` | ${item.href}` : ''}`
      const childLines = (item.children ?? []).map(
        (child) => `  ${child.label}${child.href ? ` | ${child.href}` : ''}`,
      )
      return [topLine, ...childLines]
    })
    .join('\n')
}

function parseNavigationDraft(value: string): AiNavigationItem[] {
  const lines = value
    .split(/\r?\n/)
    .map((line) => line.replace(/\u00a0/g, ''))
    .filter((line) => line.trim())

  const items: AiNavigationItem[] = []
  let currentTopLevel: AiNavigationItem | null = null

  lines.forEach((line) => {
    const isChild = /^\s/.test(line)
    const normalized = line.trim().replace(/^[-*]\s*/, '')
    const [rawLabel, rawHref] = normalized.split('|').map((part) => part?.trim() ?? '')

    if (!rawLabel) {
      throw new Error('导航项标题不能为空。')
    }

    const nextItem: AiNavigationItem = {
      label: rawLabel,
      href: rawHref || '#',
      children: [],
    }

    if (isChild) {
      if (!currentTopLevel) {
        throw new Error('二级导航前面必须先有一个一级导航。')
      }

      currentTopLevel.children = [...(currentTopLevel.children ?? []), nextItem]
      return
    }

    items.push(nextItem)
    currentTopLevel = nextItem
  })

  return items.slice(0, 6).map((item) => ({
    ...item,
    children: (item.children ?? []).slice(0, 6),
  }))
}

function replaceSelectedBlock(updatedBlock: AiSelectedBlock) {
  if (!editor || !selectedBlockComponent) {
    return
  }

  const currentHtml = selectedBlockComponent.toHTML?.() ?? ''
  const replacement = selectedBlockComponent.replaceWith?.(
    renderAiBlock(updatedBlock, {
      preserveHtml: currentHtml,
    }),
  )
  const newComponent = Array.isArray(replacement) ? replacement[0] : replacement

  syncAiSelectionVariant(updatedBlock)
  selectedEditableBlock.value = updatedBlock
  syncBlockEditorDraft(updatedBlock)

  if (updatedBlock.type === 'site-header' && !isNavigationDraftFocused.value) {
    navigationDraft.value = formatNavigationDraft(
      updatedBlock.navigationItems,
      updatedBlock.items,
    )
    navigationDraftError.value = ''
  }

  if (newComponent) {
    editor.select(newComponent as never)
    syncSelectedEditableBlock(newComponent as GrapesComponentLike)
  } else {
    syncSelectedEditableBlock(selectedBlockComponent)
  }
}

function applyNavigationDraft() {
  if (!selectedEditableBlock.value || selectedEditableBlock.value.type !== 'site-header') {
    return
  }

  try {
    const navigationItems = parseNavigationDraft(navigationDraft.value)
    navigationDraftError.value = ''

    replaceSelectedBlock({
      ...selectedEditableBlock.value,
      navigationItems,
      items: navigationItems.map((item) => item.label),
    })
  } catch (error) {
    navigationDraftError.value =
      error instanceof Error ? error.message : '导航结构格式不正确。'
  }
}

async function handleAiBuild() {
  if (!editor || isAiGenerating.value) {
    return
  }

  const prompt = aiPrompt.value.trim()
  if (!prompt) {
    aiBuildError.value = '请输入建站需求。'
    return
  }

  const currentHtml = editor.getHtml()
  const currentCss = editor.getCss()

  if (currentHtml.trim() && !window.confirm('AI 生成会覆盖当前画布内容，是否继续？')) {
    return
  }

  aiBuildError.value = ''
  isAiGenerating.value = true

  try {
    const result = await generateAiSite({
      prompt,
      language: 'zh-CN',
      style: AI_STYLE,
      profileOverride: manualProfileOverride.value || undefined,
      currentHtml,
      currentCss,
    })

    console.log('[AI Site Builder] selected blocks:', result.blocks)
    console.log('[AI Site Builder] generated result:', result)

    const profileId =
      result.resolvedProfileId ?? (manualProfileOverride.value || null)
    const blocksWithProfile = result.blocks.map((block) => ({
      ...block,
      profileId,
    }))
    const rendered = renderAiSiteResult(result.theme, blocksWithProfile, {
      profileId,
    })

    editor.setComponents(rendered.html)
    currentTheme.value = { ...result.theme }
    persistTheme(currentTheme.value)
    resolvedProfileContext.value = {
      resolvedIndustry: result.resolvedIndustry,
      resolvedProfileId: result.resolvedProfileId,
      siteType: result.siteType,
      primaryGoal: result.primaryGoal,
    }
    persistProfileContext(resolvedProfileContext.value)
    editor.setStyle(rendered.css)
    exportCode.value = ''
    copyLabel.value = '复制代码'
    aiSelectionSummary.value = result.summary
    selectedAiBlocks.value = blocksWithProfile
    aiSelectedThemeName.value = result.theme.name
    resetVariantSelection()
    showAiBuildDialog.value = false
    aiBuildError.value = ''
    void editor.store()
  } catch (error) {
    console.error('[AI Site Builder] generation failed:', error)
    aiBuildError.value =
      error instanceof Error ? error.message : 'AI 建站失败，请稍后重试。'
  } finally {
    isAiGenerating.value = false
  }
}

function resolveBlockComponent(
  component: GrapesComponentLike | null | undefined,
): GrapesComponentLike | null {
  let current = component ?? null

  while (current) {
    const attributes = current.getAttributes?.() ?? {}
    if (attributes['data-block-type']) {
      return current
    }

    current = current.parent?.() ?? null
  }

  return null
}

function syncSelectedEditableBlock(component?: GrapesComponentLike | null) {
  const rootComponent = resolveBlockComponent(component)
  if (!rootComponent) {
    resetVariantSelection()
    return
  }

  const attributes = rootComponent.getAttributes?.() ?? {}
  const blockType = attributes['data-block-type']
  if (!blockType) {
    resetVariantSelection()
    return
  }

  const blockState = extractEditableBlockState(
    blockType,
    attributes,
    rootComponent.toHTML?.() ?? '',
  )

  if (!blockState) {
    resetVariantSelection()
    return
  }

  selectedEditableBlock.value = blockState
  selectedVariantOptions.value = getBlockVariantOptions(blockType)
  selectedBlockComponent = rootComponent
  syncBlockEditorDraft(blockState)

  if (blockState.type === 'site-header' && !isNavigationDraftFocused.value) {
    navigationDraft.value = formatNavigationDraft(
      blockState.navigationItems,
      blockState.items,
    )
    navigationDraftError.value = ''
  } else if (blockState.type !== 'site-header') {
    navigationDraft.value = ''
    navigationDraftError.value = ''
  }
}

function refreshSelectedBlockFromEditor() {
  if (!editor) {
    return
  }

  syncSelectedEditableBlock(editor.getSelected() as unknown as GrapesComponentLike)
}

function syncAiSelectionVariant(updatedBlock: AiSelectedBlock) {
  if (!selectedAiBlocks.value.length) {
    return
  }

  const matchIndex = selectedAiBlocks.value.findIndex(
    (block) =>
      block.type === updatedBlock.type && block.order === updatedBlock.order,
  )

  if (matchIndex === -1) {
    return
  }

  selectedAiBlocks.value = selectedAiBlocks.value.map((block, index) =>
    index === matchIndex ? updatedBlock : block,
  )
}

function handleVariantChange(nextVariant: string) {
  if (
    !selectedEditableBlock.value
  ) {
    return
  }

  const definition = getBlockDefinition(selectedEditableBlock.value.type)
  if (!definition) {
    return
  }

  const normalizedVariant = selectedVariantOptions.value.some(
    (variant) => variant.id === nextVariant,
  )
    ? nextVariant
    : definition.defaultVariant

  if (normalizedVariant === selectedEditableBlock.value.variant) {
    return
  }

  const updatedBlock: AiSelectedBlock = {
    ...selectedEditableBlock.value,
    variant: normalizedVariant,
  }
  replaceSelectedBlock(updatedBlock)
}

onMounted(() => {
  if (
    !editorCanvas.value ||
    !blocksPanel.value ||
    !stylesPanel.value ||
    !layersPanel.value ||
    !traitsPanel.value
  ) {
    return
  }

  editor = grapesjs.init({
    container: editorCanvas.value,
    height: '100%',
    width: 'auto',
    fromElement: false,
    noticeOnUnload: false,
    storageManager: {
      type: 'local',
      autosave: true,
      autoload: true,
      stepsBeforeSave: 1,
      options: {
        local: {
          key: STORAGE_KEY,
        },
      },
    },
    selectorManager: {
      componentFirst: true,
    },
    panels: {
      defaults: [],
    },
    blockManager: {
      appendTo: blocksPanel.value,
    },
    layerManager: {
      appendTo: layersPanel.value,
    },
    traitManager: {
      appendTo: traitsPanel.value,
    },
    styleManager: {
      appendTo: stylesPanel.value,
      sectors: [
        {
          name: '排版',
          open: true,
          buildProps: [
            'font-family',
            'font-size',
            'font-weight',
            'letter-spacing',
            'color',
            'line-height',
            'text-align',
          ],
        },
        {
          name: '尺寸',
          open: false,
          buildProps: [
            'width',
            'min-height',
            'padding',
            'margin',
            'display',
            'gap',
          ],
        },
        {
          name: '装饰',
          open: false,
          buildProps: [
            'background',
            'background-color',
            'border',
            'border-radius',
            'box-shadow',
            'opacity',
          ],
        },
      ],
    },
    deviceManager: {
      devices: [
        {
          id: 'desktop',
          name: 'Desktop',
          width: '',
        },
        {
          id: 'tablet',
          name: 'Tablet',
          width: '768px',
          widthMedia: '992px',
        },
        {
          id: 'mobile',
          name: 'Mobile portrait',
          width: '390px',
          widthMedia: '480px',
        },
      ],
    },
    canvas: {
      styles: [
        'https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;500;600&family=IBM+Plex+Mono:wght@500;600&family=Rajdhani:wght@500;600;700&display=swap',
      ],
    },
    components: STARTER_COMPONENTS,
    style: CANVAS_STYLE,
  })

  registerCanvasComponentTypes(editor)
  registerBlocks(editor)

  editor.on('load', () => {
    activeDevice.value = 'Desktop'
    if (hasStoredTheme.value) {
      mergeTheme(currentTheme.value)
    }
    window.setTimeout(() => {
      const canvasDocument = (editor as unknown as {
        Canvas?: { getDocument?: () => Document | null }
      }).Canvas?.getDocument?.()

      canvasDocument?.addEventListener('click', () => {
        window.setTimeout(() => {
          refreshSelectedBlockFromEditor()
        }, 0)
      })
    }, 0)
  })

  editor.on('run:preview', () => {
    isPreviewMode.value = true
  })

  editor.on('stop:preview', () => {
    isPreviewMode.value = false
  })

  editor.on('component:selected', (component: GrapesComponentLike) => {
    window.setTimeout(() => {
      syncSelectedEditableBlock(component)
      refreshSelectedBlockFromEditor()
    }, 0)
  })

  editor.on('component:deselected', () => {
    window.setTimeout(() => {
      if (!editor?.getSelected?.()) {
        resetVariantSelection()
      } else {
        refreshSelectedBlockFromEditor()
      }
    }, 0)
  })

  selectedSyncTimer = window.setInterval(() => {
    refreshSelectedBlockFromEditor()
  }, 300)
})

onBeforeUnmount(() => {
  if (selectedSyncTimer) {
    window.clearInterval(selectedSyncTimer)
  }

  if (!editor) {
    return
  }

  editor.destroy()
  editor = null
})
</script>

<template>
  <section class="studio-shell surface-card">
    <header class="studio-toolbar">
      <div class="toolbar-group" role="group" aria-label="预览设备">
        <button
          v-for="device in devices"
          :key="device.name"
          :class="[
            'toolbar-button',
            { 'toolbar-button--active': activeDevice === device.name },
          ]"
          type="button"
          @click="setDevice(device.name)"
        >
          {{ device.label }}
        </button>
      </div>

      <div class="toolbar-group" role="group" aria-label="编辑操作">
        <button
          class="toolbar-button toolbar-button--primary"
          type="button"
          @click="openAiBuildDialog"
        >
          AI建站
        </button>
        <button class="toolbar-button" type="button" @click="setStarterContent">
          恢复示例
        </button>
        <button class="toolbar-button" type="button" @click="setEmptyContent">
          清空画布
        </button>
        <button class="toolbar-button" type="button" @click="togglePreview">
          {{ isPreviewMode ? '退出预览' : '预览页面' }}
        </button>
        <button class="toolbar-button" type="button" @click="captureExport">
          导出代码
        </button>
      </div>
    </header>

    <section v-if="selectedAiBlocks.length" class="ai-selection-panel">
      <div class="ai-selection-panel__head">
        <div>
          <p class="ai-selection-panel__eyebrow">AI Selection</p>
          <p class="ai-selection-panel__summary">
            {{ aiSelectionSummary }}
          </p>
        </div>
        <span class="ai-selection-panel__count">
          {{ selectedAiBlocks.length }} 个区块 · {{ aiSelectedThemeName }}
        </span>
      </div>

      <div class="ai-selection-grid">
        <article
          v-for="block in selectedAiBlocks"
          :key="block.type"
          class="ai-selection-card"
        >
          <div class="ai-selection-card__top">
            <span class="ai-selection-card__category">{{ block.category }}</span>
            <span class="ai-selection-card__type">{{ block.type }}</span>
          </div>
          <h4>{{ block.label }}</h4>
          <p class="ai-selection-card__meta">
            {{ block.variant }} · {{ block.density }}
          </p>
          <p class="ai-selection-card__description">{{ block.description }}</p>
          <p class="ai-selection-card__reason">{{ block.reason }}</p>
        </article>
      </div>
    </section>

    <div class="studio-layout">
      <aside class="editor-panel editor-panel--blocks">
        <div class="panel-head">
          <h3>区块</h3>
          <span>Blocks</span>
        </div>
        <div ref="blocksPanel" class="panel-body"></div>
      </aside>

      <div class="editor-main">
        <div class="editor-main__head">
          <strong>画布</strong>
          <span>{{ activeDevice }}</span>
        </div>
        <div ref="editorCanvas" class="editor-canvas"></div>
      </div>

      <aside class="editor-sidebar">
        <div class="editor-panel">
          <div class="panel-head">
            <h3>样式</h3>
            <span>Styles</span>
          </div>
          <div ref="stylesPanel" class="panel-body"></div>
        </div>

        <div class="editor-panel editor-panel--compact">
          <div class="panel-head">
            <h3>图层</h3>
            <span>Layers</span>
          </div>
          <div ref="layersPanel" class="panel-body"></div>
        </div>

        <div class="editor-panel editor-panel--compact">
          <div class="panel-head">
            <h3>属性</h3>
            <span>Traits</span>
          </div>
          <div class="panel-body panel-body--variant">
            <template v-if="selectedEditableBlock">
              <p class="variant-panel__eyebrow">
                {{ selectedEditableBlock.label }}
              </p>
              <p class="variant-panel__hint">
                {{ selectedEditableBlock.description }}
              </p>

              <label class="variant-panel__label" for="block-variant">
                布局变体
              </label>
              <select
                id="block-variant"
                class="variant-panel__select"
                :value="selectedEditableBlock.variant"
                @change="
                  handleVariantChange(
                    ($event.target as HTMLSelectElement).value,
                  )
                "
              >
                <option
                  v-for="variant in selectedVariantOptions"
                  :key="variant.id"
                  :value="variant.id"
                >
                  {{ variant.label }}
                </option>
              </select>

              <p class="variant-panel__description">
                {{ getSelectedVariantDescription() }}
              </p>

              <div
                v-if="selectedEditableBlock.type === 'site-header'"
                class="variant-panel__group"
              >
                <label class="variant-panel__label" for="header-navigation-draft">
                  导航结构
                </label>
                <textarea
                  id="header-navigation-draft"
                  class="variant-panel__textarea"
                  :value="navigationDraft"
                  rows="8"
                  @focus="isNavigationDraftFocused = true"
                  @blur="isNavigationDraftFocused = false"
                  @input="
                    navigationDraft = ($event.target as HTMLTextAreaElement).value
                  "
                />
                <p class="variant-panel__hint">
                  每行一个一级导航，格式为“标题 | 链接”；前面加两个空格表示二级项。
                </p>
                <button
                  class="variant-panel__button"
                  type="button"
                  @click="applyNavigationDraft"
                >
                  应用导航
                </button>
                <p v-if="navigationDraftError" class="variant-panel__error">
                  {{ navigationDraftError }}
                </p>
              </div>

              <div
                v-if="currentBlockEditorConfig"
                class="variant-panel__group"
                @focusin="handleBlockEditorFocus(true)"
                @focusout="handleBlockEditorFocusOut($event)"
              >
                <label
                  v-if="currentBlockEditorConfig.title"
                  class="variant-panel__label"
                  for="block-editor-title"
                >
                  {{ currentBlockEditorConfig.titleLabel ?? '标题' }}
                </label>
                <input
                  v-if="currentBlockEditorConfig.title"
                  id="block-editor-title"
                  class="variant-panel__input"
                  :value="blockEditorDraft.title"
                  type="text"
                  @input="
                    blockEditorDraft = {
                      ...blockEditorDraft,
                      title: ($event.target as HTMLInputElement).value,
                    }
                  "
                />

                <label
                  v-if="currentBlockEditorConfig.body"
                  class="variant-panel__label"
                  for="block-editor-body"
                >
                  {{ currentBlockEditorConfig.bodyLabel ?? '正文' }}
                </label>
                <textarea
                  v-if="currentBlockEditorConfig.body"
                  id="block-editor-body"
                  class="variant-panel__textarea"
                  :value="blockEditorDraft.body"
                  rows="4"
                  @input="
                    blockEditorDraft = {
                      ...blockEditorDraft,
                      body: ($event.target as HTMLTextAreaElement).value,
                    }
                  "
                />

                <label
                  v-if="currentBlockEditorConfig.items"
                  class="variant-panel__label"
                  for="block-editor-items"
                >
                  {{ currentBlockEditorConfig.itemsLabel ?? '列表项' }}
                </label>
                <textarea
                  v-if="currentBlockEditorConfig.items"
                  id="block-editor-items"
                  class="variant-panel__textarea"
                  :value="blockEditorDraft.itemsText"
                  rows="5"
                  :placeholder="currentBlockEditorConfig.itemsPlaceholder ?? '每行一项'"
                  @input="
                    blockEditorDraft = {
                      ...blockEditorDraft,
                      itemsText: ($event.target as HTMLTextAreaElement).value,
                    }
                  "
                />

                <label
                  v-if="currentBlockEditorConfig.primaryAction"
                  class="variant-panel__label"
                  for="block-editor-primary"
                >
                  {{ currentBlockEditorConfig.primaryActionLabel ?? '主按钮文案' }}
                </label>
                <input
                  v-if="currentBlockEditorConfig.primaryAction"
                  id="block-editor-primary"
                  class="variant-panel__input"
                  :value="blockEditorDraft.primaryAction"
                  type="text"
                  @input="
                    blockEditorDraft = {
                      ...blockEditorDraft,
                      primaryAction: ($event.target as HTMLInputElement).value,
                    }
                  "
                />

                <label
                  v-if="currentBlockEditorConfig.secondaryAction"
                  class="variant-panel__label"
                  for="block-editor-secondary"
                >
                  {{ currentBlockEditorConfig.secondaryActionLabel ?? '次按钮文案' }}
                </label>
                <input
                  v-if="currentBlockEditorConfig.secondaryAction"
                  id="block-editor-secondary"
                  class="variant-panel__input"
                  :value="blockEditorDraft.secondaryAction"
                  type="text"
                  @input="
                    blockEditorDraft = {
                      ...blockEditorDraft,
                      secondaryAction: ($event.target as HTMLInputElement).value,
                    }
                  "
                />

                <template v-if="currentBlockEditorConfig.image">
                  <label class="variant-panel__label" for="block-editor-image-src">
                    图片 URL
                  </label>
                  <input
                    id="block-editor-image-src"
                    class="variant-panel__input"
                    :value="blockEditorDraft.imageSrc"
                    type="text"
                    @input="
                      blockEditorDraft = {
                        ...blockEditorDraft,
                        imageSrc: ($event.target as HTMLInputElement).value,
                      }
                    "
                  />

                  <label class="variant-panel__label" for="block-editor-image-alt">
                    图片 Alt
                  </label>
                  <input
                    id="block-editor-image-alt"
                    class="variant-panel__input"
                    :value="blockEditorDraft.imageAlt"
                    type="text"
                    @input="
                      blockEditorDraft = {
                        ...blockEditorDraft,
                        imageAlt: ($event.target as HTMLInputElement).value,
                      }
                    "
                  />

                  <label class="variant-panel__label" for="block-editor-image-hint">
                    图片说明
                  </label>
                  <textarea
                    id="block-editor-image-hint"
                    class="variant-panel__textarea"
                    :value="blockEditorDraft.imageHint"
                    rows="3"
                    @input="
                      blockEditorDraft = {
                        ...blockEditorDraft,
                        imageHint: ($event.target as HTMLTextAreaElement).value,
                      }
                    "
                  />
                </template>

                <label
                  v-if="currentBlockEditorConfig.icon"
                  class="variant-panel__label"
                  for="block-editor-icon"
                >
                  {{ currentBlockEditorConfig.iconLabel ?? '图标' }}
                </label>
                <select
                  v-if="currentBlockEditorConfig.icon"
                  id="block-editor-icon"
                  class="variant-panel__select"
                  :value="blockEditorDraft.icon"
                  @change="
                    blockEditorDraft = {
                      ...blockEditorDraft,
                      icon: ($event.target as HTMLSelectElement).value,
                    }
                  "
                >
                  <option value="">无图标</option>
                  <option
                    v-for="icon in ICON_CATALOG"
                    :key="icon.id"
                    :value="icon.id"
                  >
                    {{ icon.label }}
                  </option>
                </select>

                <button
                  class="variant-panel__button"
                  type="button"
                  @click="applyBlockEditorDraft"
                >
                  应用内容
                </button>

                <p v-if="blockEditorError" class="variant-panel__error">
                  {{ blockEditorError }}
                </p>
              </div>
            </template>

            <p v-else class="variant-panel__empty">
              选中一个区块后，可以在这里切换布局变体。
            </p>

            <div ref="traitsPanel" class="panel-body panel-body--traits"></div>
          </div>
        </div>

        <div class="editor-panel editor-panel--compact">
          <div class="panel-head">
            <h3>主题</h3>
            <span>Theme</span>
          </div>
          <div class="panel-body panel-body--theme">
            <section class="profile-panel">
              <div class="profile-panel__head">
                <div>
                  <p class="profile-panel__eyebrow">Industry Profile</p>
                  <h4>{{ effectiveIndustryProfile.label }}</h4>
                </div>
                <span class="profile-panel__badge">
                  {{ manualProfileOverride ? 'Manual' : 'Auto' }}
                </span>
              </div>

              <p class="profile-panel__description">
                {{ effectiveIndustryProfile.description }}
              </p>

              <div class="profile-panel__meta">
                <div class="profile-panel__meta-item">
                  <span>识别行业</span>
                  <strong>{{ effectiveIndustryLabel }}</strong>
                </div>
                <div class="profile-panel__meta-item">
                  <span>站点类型</span>
                  <strong>{{ resolvedProfileContext.siteType ?? 'website' }}</strong>
                </div>
                <div class="profile-panel__meta-item">
                  <span>主要目标</span>
                  <strong>{{ resolvedProfileContext.primaryGoal ?? 'consultation' }}</strong>
                </div>
              </div>

              <label class="theme-panel__field">
                <span class="theme-panel__label">原型覆盖</span>
                <select
                  class="theme-panel__input"
                  :value="manualProfileOverride"
                  @change="
                    handleProfileOverrideChange(
                      ($event.target as HTMLSelectElement).value,
                    )
                  "
                >
                  <option value="">自动识别</option>
                  <option
                    v-for="profile in INDUSTRY_PROFILES"
                    :key="profile.id"
                    :value="profile.id"
                  >
                    {{ profile.label }}
                  </option>
                </select>
              </label>

              <p class="profile-panel__hint">
                切换原型后会立即应用对应主题预设，并在下一次 AI 建站时作为强约束。
              </p>

              <div class="profile-panel__chips">
                <span
                  v-for="blockLabel in recommendedProfileBlocks"
                  :key="blockLabel"
                  class="profile-panel__chip"
                >
                  {{ blockLabel }}
                </span>
              </div>
            </section>

            <label class="theme-panel__field">
              <span class="theme-panel__label">主题名称</span>
              <input
                class="theme-panel__input"
                :value="currentTheme.name"
                type="text"
                @input="updateThemeField('name', ($event.target as HTMLInputElement).value)"
              />
            </label>

            <div class="theme-panel__grid">
              <label class="theme-panel__field">
                <span class="theme-panel__label">主色</span>
                <input
                  class="theme-panel__color"
                  :value="currentTheme.primaryColor"
                  type="color"
                  @input="updateThemeField('primaryColor', ($event.target as HTMLInputElement).value)"
                />
              </label>

              <label class="theme-panel__field">
                <span class="theme-panel__label">按钮文字</span>
                <input
                  class="theme-panel__color"
                  :value="currentTheme.primaryTextColor"
                  type="color"
                  @input="updateThemeField('primaryTextColor', ($event.target as HTMLInputElement).value)"
                />
              </label>

              <label class="theme-panel__field">
                <span class="theme-panel__label">页面背景</span>
                <input
                  class="theme-panel__color"
                  :value="currentTheme.backgroundColor"
                  type="color"
                  @input="updateThemeField('backgroundColor', ($event.target as HTMLInputElement).value)"
                />
              </label>

              <label class="theme-panel__field">
                <span class="theme-panel__label">卡片背景</span>
                <input
                  class="theme-panel__color"
                  :value="currentTheme.surfaceColor"
                  type="color"
                  @input="updateThemeField('surfaceColor', ($event.target as HTMLInputElement).value)"
                />
              </label>

              <label class="theme-panel__field">
                <span class="theme-panel__label">弱背景</span>
                <input
                  class="theme-panel__color"
                  :value="currentTheme.surfaceMutedColor"
                  type="color"
                  @input="updateThemeField('surfaceMutedColor', ($event.target as HTMLInputElement).value)"
                />
              </label>

              <label class="theme-panel__field">
                <span class="theme-panel__label">标题文字</span>
                <input
                  class="theme-panel__color"
                  :value="currentTheme.textColor"
                  type="color"
                  @input="updateThemeField('textColor', ($event.target as HTMLInputElement).value)"
                />
              </label>

              <label class="theme-panel__field">
                <span class="theme-panel__label">辅助文字</span>
                <input
                  class="theme-panel__color"
                  :value="currentTheme.textMutedColor"
                  type="color"
                  @input="updateThemeField('textMutedColor', ($event.target as HTMLInputElement).value)"
                />
              </label>

              <label class="theme-panel__field">
                <span class="theme-panel__label">边框色</span>
                <input
                  class="theme-panel__input"
                  :value="currentTheme.borderColor"
                  type="text"
                  @input="updateThemeField('borderColor', ($event.target as HTMLInputElement).value)"
                />
              </label>
            </div>

            <label class="theme-panel__field">
              <span class="theme-panel__label">密度</span>
              <select
                class="theme-panel__input"
                :value="currentTheme.density"
                @change="updateThemeField('density', ($event.target as HTMLSelectElement).value)"
              >
                <option value="compact">紧凑</option>
                <option value="comfortable">舒适</option>
                <option value="airy">疏朗</option>
              </select>
            </label>
          </div>
        </div>

      </aside>
    </div>

    <section v-if="exportCode" class="export-panel">
      <div class="export-panel__head">
        <strong>导出代码</strong>
        <button class="toolbar-button" type="button" @click="copyExport">
          {{ copyLabel }}
        </button>
      </div>
      <pre class="export-code"><code>{{ exportCode }}</code></pre>
    </section>

    <AiBuildDialog
      :open="showAiBuildDialog"
      :prompt="aiPrompt"
      :loading="isAiGenerating"
      :error-message="aiBuildError"
      @update:open="handleAiDialogOpenChange"
      @update:prompt="aiPrompt = $event"
      @submit="handleAiBuild"
    />
  </section>
</template>

<style scoped>
.studio-shell {
  display: flex;
  flex-direction: column;
  gap: 12px;
  height: 100dvh;
  padding: 12px;
  border-radius: 0;
  border: 0;
  background: #0b1220;
}

.studio-toolbar {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 12px;
  flex-shrink: 0;
}

.toolbar-group {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.toolbar-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 44px;
  padding: 0 16px;
  border: 1px solid rgba(148, 163, 184, 0.18);
  background: #101a2d;
  color: var(--headline);
  box-shadow: var(--shadow-soft);
  cursor: pointer;
  font-family: var(--font-mono);
  font-size: 0.78rem;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  transition:
    transform 0.18s ease,
    border-color 0.18s ease,
    background-color 0.18s ease,
    color 0.18s ease;
}

.toolbar-button:hover {
  transform: translateY(-1px);
  border-color: rgba(96, 165, 250, 0.42);
  color: #93c5fd;
}

.toolbar-button:focus-visible {
  outline: 2px solid rgba(37, 99, 235, 0.8);
  outline-offset: 2px;
}

.toolbar-button--active,
.toolbar-button--primary {
  color: #eff6ff;
  background: var(--accent);
  border-color: transparent;
}

.ai-selection-panel {
  border: 1px solid rgba(148, 163, 184, 0.16);
  background: #101a2d;
  box-shadow: 0 16px 30px rgba(2, 6, 23, 0.28);
}

.ai-selection-panel__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  padding: 18px 20px 0;
}

.ai-selection-panel__eyebrow {
  margin: 0 0 8px;
  color: #2563eb;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}

.ai-selection-panel__summary {
  margin: 0;
  color: #cbd5e1;
  line-height: 1.7;
}

.ai-selection-panel__count {
  display: inline-flex;
  align-items: center;
  min-height: 30px;
  padding: 0 12px;
  border: 1px solid rgba(96, 165, 250, 0.24);
  background: rgba(37, 99, 235, 0.16);
  color: #2563eb;
  font-family: var(--font-mono);
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.ai-selection-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
  padding: 18px 20px 20px;
}

.ai-selection-card {
  border: 1px solid rgba(148, 163, 184, 0.14);
  background: #162338;
  padding: 14px;
}

.ai-selection-card__top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.ai-selection-card__category,
.ai-selection-card__type {
  display: inline-flex;
  align-items: center;
  min-height: 26px;
  padding: 0 10px;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.ai-selection-card__category {
  border: 1px solid rgba(96, 165, 250, 0.24);
  background: rgba(37, 99, 235, 0.16);
  color: #93c5fd;
}

.ai-selection-card__type {
  color: #94a3b8;
  font-family: var(--font-mono);
}

.ai-selection-card h4 {
  margin: 14px 0 0;
  color: #f8fafc;
  font-size: 22px;
  line-height: 1;
  text-transform: uppercase;
}

.ai-selection-card__description,
.ai-selection-card__meta,
.ai-selection-card__reason {
  margin: 12px 0 0;
  line-height: 1.6;
}

.ai-selection-card__meta {
  color: #2563eb;
  font-family: var(--font-mono);
  font-size: 12px;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

.ai-selection-card__description {
  color: #94a3b8;
}

.ai-selection-card__reason {
  color: #e2e8f0;
  font-weight: 600;
}

.studio-layout {
  display: grid;
  grid-template-columns: 272px minmax(0, 1fr) 328px;
  gap: 12px;
  flex: 1;
  min-height: 0;
}

.editor-main,
.editor-panel,
.editor-sidebar {
  min-height: 0;
}

.editor-main {
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border: 1px solid rgba(148, 163, 184, 0.16);
  background: #101a2d;
  box-shadow: 0 18px 36px rgba(2, 6, 23, 0.32);
}

.editor-main__head,
.panel-head,
.export-panel__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-height: 56px;
  padding: 0 16px;
  border-bottom: 1px solid rgba(148, 163, 184, 0.12);
  background: #162338;
  flex-shrink: 0;
}

.editor-main__head strong,
.panel-head h3,
.export-panel__head strong {
  margin: 0;
  color: var(--headline);
  font-family: var(--font-display);
  font-size: 1.1rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.editor-main__head span,
.panel-head span {
  display: inline-flex;
  align-items: center;
  min-height: 28px;
  padding: 0 10px;
  border: 1px solid rgba(96, 165, 250, 0.2);
  background: rgba(37, 99, 235, 0.14);
  color: #93c5fd;
  font-family: var(--font-mono);
  font-size: 0.72rem;
  font-weight: 600;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}

.editor-canvas {
  flex: 1;
  min-height: 0;
  position: relative;
  overflow: hidden;
}

.editor-sidebar {
  display: grid;
  grid-template-rows: minmax(0, 1fr) 220px 380px 320px;
  gap: 12px;
}

.editor-panel,
.export-panel {
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border: 1px solid rgba(148, 163, 184, 0.16);
  background: #101a2d;
  box-shadow: 0 16px 30px rgba(2, 6, 23, 0.28);
}

.panel-body {
  flex: 1;
  min-height: 0;
  overflow: auto;
  padding: 12px;
}

.panel-body--variant {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.panel-body--traits {
  min-height: 180px;
  padding: 0;
  border-top: 1px solid rgba(148, 163, 184, 0.12);
}

.panel-body--theme {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.profile-panel {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 14px;
  border: 1px solid rgba(59, 130, 246, 0.16);
  background:
    linear-gradient(180deg, rgba(37, 99, 235, 0.08), rgba(15, 23, 42, 0))
    #0f172a;
}

.profile-panel__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.profile-panel__eyebrow {
  margin: 0 0 6px;
  color: #93c5fd;
  font-family: var(--font-mono);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}

.profile-panel h4 {
  margin: 0;
  color: #f8fafc;
  font-size: 18px;
  line-height: 1.2;
}

.profile-panel__badge,
.profile-panel__chip {
  display: inline-flex;
  align-items: center;
  min-height: 28px;
  padding: 0 10px;
  border: 1px solid rgba(96, 165, 250, 0.2);
  background: rgba(37, 99, 235, 0.12);
  color: #dbeafe;
  font-family: var(--font-mono);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

.profile-panel__description,
.profile-panel__hint {
  margin: 0;
  color: #94a3b8;
  line-height: 1.6;
}

.profile-panel__meta {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
}

.profile-panel__meta-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 10px;
  border: 1px solid rgba(148, 163, 184, 0.1);
  background: rgba(15, 23, 42, 0.74);
}

.profile-panel__meta-item span {
  color: #64748b;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.profile-panel__meta-item strong {
  color: #f8fafc;
  font-size: 12px;
  line-height: 1.4;
}

.profile-panel__chips {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.theme-panel__grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.theme-panel__field {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.theme-panel__label {
  color: #94a3b8;
  font-family: var(--font-mono);
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

.theme-panel__input,
.theme-panel__color {
  width: 100%;
  min-height: 42px;
  border: 1px solid rgba(148, 163, 184, 0.18);
  background: #0f172a;
  color: #e2e8f0;
}

.theme-panel__input {
  padding: 0 14px;
}

.theme-panel__color {
  padding: 6px;
}

.theme-panel__input:focus-visible,
.theme-panel__color:focus-visible {
  outline: 2px solid rgba(96, 165, 250, 0.8);
  outline-offset: 2px;
}

.variant-panel__eyebrow {
  margin: 0;
  color: #93c5fd;
  font-family: var(--font-mono);
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.variant-panel__hint,
.variant-panel__description,
.variant-panel__empty {
  margin: 0;
  color: #94a3b8;
  line-height: 1.6;
}

.variant-panel__label {
  display: block;
  color: #e2e8f0;
  font-size: 13px;
  font-weight: 700;
}

.variant-panel__select {
  width: 100%;
  min-height: 42px;
  padding: 0 14px;
  border: 1px solid rgba(148, 163, 184, 0.18);
  background: #0f172a;
  color: #e2e8f0;
}

.variant-panel__input {
  width: 100%;
  min-height: 42px;
  padding: 0 14px;
  border: 1px solid rgba(148, 163, 184, 0.18);
  background: #0f172a;
  color: #e2e8f0;
}

.variant-panel__input::placeholder,
.variant-panel__textarea::placeholder {
  color: #64748b;
}

.variant-panel__input:focus-visible,
.variant-panel__select:focus-visible {
  outline: 2px solid rgba(96, 165, 250, 0.8);
  outline-offset: 2px;
}

.variant-panel__group {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.variant-panel__textarea {
  width: 100%;
  min-height: 168px;
  padding: 12px 14px;
  border: 1px solid rgba(148, 163, 184, 0.18);
  background: #0f172a;
  color: #e2e8f0;
  resize: vertical;
  line-height: 1.6;
}

.variant-panel__textarea:focus-visible {
  outline: 2px solid rgba(96, 165, 250, 0.8);
  outline-offset: 2px;
}

.variant-panel__button {
  min-height: 40px;
  border: 1px solid rgba(59, 130, 246, 0.34);
  background: rgba(37, 99, 235, 0.18);
  color: #dbeafe;
  font-weight: 700;
  cursor: pointer;
}

.variant-panel__button:hover {
  background: rgba(37, 99, 235, 0.28);
}

.variant-panel__error {
  margin: 0;
  color: #fca5a5;
  line-height: 1.5;
}

.export-panel {
  flex-shrink: 0;
}

.export-code {
  margin: 0;
  max-height: 240px;
  overflow: auto;
  padding: 16px;
  color: #cbd5e1;
  background: #0f172a;
  font-family: var(--font-mono);
  font-size: 0.82rem;
  line-height: 1.7;
}

:deep(.gjs-editor),
:deep(.gjs-editor-cont) {
  height: 100%;
  min-height: 0;
  --gjs-left-width: 0px;
  --gjs-canvas-top: 0px;
}

:deep(.gjs-one-bg) {
  background: transparent;
}

:deep(.gjs-two-color),
:deep(.gjs-three-color),
:deep(.gjs-four-color),
:deep(.gjs-color-main) {
  color: #cbd5e1;
}

:deep(.gjs-pn-views-container),
:deep(.gjs-blocks-cs),
:deep(.gjs-sm-sector),
:deep(.gjs-clm-tags) {
  background: transparent;
}

:deep(.gjs-block) {
  width: 100%;
  min-height: 74px;
  padding: 14px;
  border: 1px solid rgba(148, 163, 184, 0.14);
  background: #162338;
  color: #e2e8f0;
}

:deep(.gjs-block:hover) {
  border-color: rgba(96, 165, 250, 0.32);
  background: #1d2c44;
}

:deep(.gjs-category-title),
:deep(.gjs-sm-sector-title) {
  background: #162338;
  color: #93c5fd;
  border: 1px solid rgba(148, 163, 184, 0.12);
  font-family: var(--font-mono);
  font-size: 0.74rem;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

:deep(.gjs-sm-sector) {
  margin-bottom: 12px;
  border: 1px solid rgba(148, 163, 184, 0.12);
  background: #101a2d;
}

:deep(.gjs-field),
:deep(.gjs-sm-field),
:deep(.gjs-input-holder input),
:deep(.gjs-input-holder select),
:deep(.gjs-clm-select input) {
  border-color: rgba(148, 163, 184, 0.18);
  background: #0f172a;
  color: #e2e8f0;
  border-radius: 0;
}

:deep(.gjs-label) {
  color: #94a3b8;
  font-family: var(--font-mono);
  font-size: 0.72rem;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

:deep(.gjs-clm-tag-status),
:deep(.gjs-layer-count),
:deep(.gjs-sm-icon) {
  color: #2563eb;
}

:deep(.gjs-mdl-container),
:deep(.gjs-am-assets-cont) {
  font-family: var(--font-body);
}

:deep(.gjs-cv-canvas) {
  background: #0b1220;
  width: 100%;
  height: 100%;
  top: 0;
  left: 0;
}

:deep(.gjs-cv-canvas__frames),
:deep(.gjs-frame-wrapper) {
  width: 100%;
  height: 100%;
}

:deep(.gjs-frame-wrapper) {
  box-shadow: 0 0 0 1px rgba(51, 65, 85, 0.08);
}

:deep(.gjs-frame) {
  width: 100%;
  height: 100%;
  background: #0f172a;
}

:deep(.gjs-selected) {
  outline-color: rgba(37, 99, 235, 0.9) !important;
}

@media (max-width: 1280px) {
  .studio-shell {
    height: auto;
    min-height: 100dvh;
  }

  .ai-selection-grid,
  .studio-layout {
    grid-template-columns: 1fr;
  }

  .editor-main {
    min-height: 640px;
  }

  .editor-sidebar {
    grid-template-rows: minmax(320px, auto) 240px 420px 320px;
  }

  .editor-panel--blocks,
  .editor-panel,
  .editor-sidebar {
    min-height: 320px;
  }
}

@media (max-width: 720px) {
  .studio-shell {
    padding: 10px;
  }

  .studio-toolbar,
  .ai-selection-panel__head {
    flex-direction: column;
    align-items: stretch;
  }

  .toolbar-group {
    width: 100%;
  }

  .toolbar-button {
    flex: 1 1 auto;
  }

  .theme-panel__grid {
    grid-template-columns: 1fr;
  }

  .profile-panel__meta {
    grid-template-columns: 1fr;
  }
}
</style>
