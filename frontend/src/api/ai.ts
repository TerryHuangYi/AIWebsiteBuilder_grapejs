export interface AiSiteGenerateRequest {
  prompt: string
  language?: string
  style?: string
  profileOverride?: string
  currentHtml?: string
  currentCss?: string
}

export interface AiThemeDefinition {
  themeId: string
  name: string
  primaryColor: string
  primaryTextColor: string
  backgroundColor: string
  surfaceColor: string
  surfaceMutedColor: string
  textColor: string
  textMutedColor: string
  borderColor: string
  density: 'compact' | 'comfortable' | 'airy' | string
}

export interface AiMediaAsset {
  src?: string | null
  alt: string
  hint?: string | null
}

export interface AiNavigationItem {
  label: string
  href?: string | null
  children?: AiNavigationItem[]
}

export interface AiSelectedBlock {
  type: string
  order: number
  label: string
  category: string
  description: string
  reason: string
  variant: string
  density: string
  title: string
  body: string
  items: string[]
  profileId?: string | null
  navigationItems?: AiNavigationItem[]
  image?: AiMediaAsset | null
  itemImages: AiMediaAsset[]
  icon?: string | null
  itemIcons?: string[]
  primaryAction?: string | null
  secondaryAction?: string | null
}

export interface AiSiteGenerateResponse {
  title: string
  summary: string
  resolvedIndustry?: string
  resolvedProfileId?: string
  siteType?: string
  primaryGoal?: string
  theme: AiThemeDefinition
  source: string
  blocks: AiSelectedBlock[]
  generatedAtUtc: string
}

export async function generateAiSite(
  payload: AiSiteGenerateRequest,
): Promise<AiSiteGenerateResponse> {
  const response = await fetch('/api/ai/site/generate', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  })

  const contentType = response.headers.get('content-type') ?? ''
  const body = contentType.includes('application/json')
    ? await response.json()
    : await response.text()

  if (!response.ok) {
    throw new Error(extractApiError(body))
  }

  return body as AiSiteGenerateResponse
}

function extractApiError(body: unknown): string {
  if (typeof body === 'string' && body.trim()) {
    return body
  }

  if (body && typeof body === 'object') {
    const problem = body as {
      detail?: string
      title?: string
      errors?: Record<string, string[]>
    }

    if (problem.detail) {
      return problem.detail
    }

    if (problem.errors) {
      const firstEntry = Object.values(problem.errors)[0]
      if (firstEntry?.[0]) {
        return firstEntry[0]
      }
    }

    if (problem.title) {
      return problem.title
    }
  }

  return 'AI 建站失败，请稍后重试。'
}
