import industryProfiles from '../../../shared/industry-profiles.json'

export type IndustryProfileEntry = {
  id: string
  label: string
  description: string
  matchKeywords: string[]
  fitIndustries: string[]
  themePreset: string
  iconDensity: 'full' | 'minimal' | 'none' | string
  preferredBlocks: string[]
  avoidBlocks: string[]
  preferredVariants: Record<string, string[]>
  avoidVariants: Record<string, string[]>
  ctaLexicon: string[]
  imageHints: string[]
}

export const DEFAULT_INDUSTRY_PROFILE_ID = 'b2b-solution'

export const INDUSTRY_PROFILES = industryProfiles as unknown as IndustryProfileEntry[]

export function getIndustryProfile(
  profileId: string | null | undefined,
): IndustryProfileEntry | undefined {
  if (!profileId) {
    return undefined
  }

  return INDUSTRY_PROFILES.find((profile) => profile.id === profileId)
}
