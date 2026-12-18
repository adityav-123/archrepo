export type MockInsight = {
  commits: number
  files: number
  activeDays: number
  contributors: number
  cadence: number[]
  languages: { name: string; percent: number }[]
  heatmap: number[]
}

const samples: Record<string, Omit<MockInsight, 'heatmap'> & { seed: number }> = {
  'atlas-ui': {
    commits: 128, files: 214, activeDays: 21, contributors: 6,
    cadence: [32, 40, 36, 52, 49, 57, 48, 62, 69, 61, 75, 82],
    languages: [{ name: 'TypeScript', percent: 64 }, { name: 'CSS', percent: 23 }, { name: 'Other', percent: 13 }],
    seed: 3,
  },
  'platform-api': {
    commits: 96, files: 187, activeDays: 18, contributors: 4,
    cadence: [45, 38, 42, 49, 35, 44, 58, 51, 61, 57, 65, 70],
    languages: [{ name: 'Go', percent: 72 }, { name: 'SQL', percent: 17 }, { name: 'Other', percent: 11 }],
    seed: 7,
  },
  'docs-starter': {
    commits: 54, files: 92, activeDays: 13, contributors: 3,
    cadence: [21, 29, 25, 35, 32, 27, 43, 39, 46, 41, 52, 48],
    languages: [{ name: 'JavaScript', percent: 58 }, { name: 'Markdown', percent: 34 }, { name: 'Other', percent: 8 }],
    seed: 11,
  },
  'orbit-cli': {
    commits: 81, files: 146, activeDays: 16, contributors: 5,
    cadence: [28, 33, 39, 36, 47, 52, 44, 57, 54, 66, 63, 72],
    languages: [{ name: 'Rust', percent: 79 }, { name: 'Shell', percent: 12 }, { name: 'Other', percent: 9 }],
    seed: 17,
  },
}

function makeHeatmap(seed: number): number[] {
  return Array.from({ length: 16 * 7 }, (_, index) => {
    const week = Math.floor(index / 7)
    const day = index % 7
    if (day === 0 && week % 3 === 0) return 0
    const wave = Math.sin((week + seed) * 0.8) + Math.cos((day + seed) * 1.5)
    return Math.max(0, Math.min(4, Math.round(1.8 + wave + ((week * 3 + day + seed) % 4) * 0.28)))
  })
}

export const mockInsights: Record<string, MockInsight> = Object.fromEntries(
  Object.entries(samples).map(([id, sample]) => {
    const { seed, ...values } = sample
    return [id, { ...values, heatmap: makeHeatmap(seed) }]
  }),
)

export function getMockInsight(repoId: string): MockInsight {
  return mockInsights[repoId] ?? mockInsights['atlas-ui']
}
