import type { Artifact } from '../../domain/artifact/artifact.js'
import type { ArtifactRepository } from '../../domain/artifact/artifact-repository.js'
import type { ReadmeTranslationRepository } from '../../domain/artifact/readme-translation.js'
import type { SummaryTranslationRepository } from '../../domain/artifact/summary-translation.js'
import { DomainError } from '../../domain/shared/error.js'
import { slug } from '../../domain/shared/slug.js'
import type { ArtifactDetailDto, InstallPlanDto } from '../dto/artifact-dto.js'
import { toDetailDto } from '../dto/artifact-dto.js'
import { translatedReadme, translatedSummary } from '../lib/localized-prose.js'
import { previewInstallPlan } from '../lib/preview-install-plan.js'

export class GetArtifactDetail {
  constructor(
    private readonly artifacts: ArtifactRepository,
    private readonly readmeTranslations: ReadmeTranslationRepository,
    private readonly summaryTranslations: SummaryTranslationRepository,
    private readonly askEnabled = false,
  ) {}

  async execute(artifactId: string, locale?: string): Promise<ArtifactDetailDto> {
    return this.localize(await this.load(artifactId), locale)
  }

  /** A document's provenance and its read-only plan must describe the same revision. */
  async preview(
    artifactId: string,
    locale: string,
    profile?: string,
  ): Promise<{ artifact: ArtifactDetailDto; plan: InstallPlanDto }> {
    const artifact = await this.load(artifactId)
    const plan = previewInstallPlan(artifact, profile)
    return { artifact: await this.localize(artifact, locale), plan }
  }

  private async load(artifactId: string): Promise<Artifact> {
    const artifact = await this.artifacts.findById(slug(artifactId))
    if (!artifact) {
      throw DomainError.notFound('No such artifact.', { artifactId })
    }
    return artifact
  }

  private async localize(artifact: Artifact, locale?: string): Promise<ArtifactDetailDto> {
    const [availability, translation, summaryTranslation] = await Promise.all([
      this.artifacts.listAvailableLocales?.(artifact.id) ?? [],
      locale === undefined ? undefined : this.readmeTranslations.find(artifact.id, locale),
      locale === undefined ? undefined : this.summaryTranslations.find(artifact.id, locale),
    ])
    const availableLocales = [...new Set(['en', ...availability.map((entry) => entry.locale)])]

    return toDetailDto(
      artifact,
      translatedReadme(translation),
      translatedSummary(summaryTranslation),
      this.askEnabled,
      availableLocales,
    )
  }
}
