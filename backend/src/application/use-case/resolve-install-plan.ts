import type { ArtifactRepository } from '../../domain/artifact/artifact-repository.js'
import { DomainError } from '../../domain/shared/error.js'
import { slug } from '../../domain/shared/slug.js'
import type { InstallPlanDto } from '../dto/artifact-dto.js'
import { previewInstallPlan } from '../lib/preview-install-plan.js'

export interface ResolveInstallPlanInput {
  readonly artifactId: string
  readonly profile?: string
  /**
   * Whether this resolution is an actual install rather than a preview. The
   * website previews plans on every detail page view; only the plugin's real
   * install increments the counter, so the number stays a install count and
   * not a page-view count.
   */
  readonly recordInstall?: boolean
}

/**
 * Turn a catalog row into the steps that put it on a machine.
 *
 * The hub and CLI execute `steps`. The site uses the same read-only preview
 * builder for `manualCommands`, without a second repository lookup.
 */
export class ResolveInstallPlan {
  constructor(private readonly artifacts: ArtifactRepository) {}

  async execute(input: ResolveInstallPlanInput): Promise<InstallPlanDto> {
    const id = slug(input.artifactId)
    const artifact = await this.artifacts.findById(id)
    if (!artifact) {
      throw DomainError.notFound('No such artifact.', { artifactId: input.artifactId })
    }
    const plan = previewInstallPlan(artifact, input.profile)

    if (input.recordInstall === true) {
      await this.artifacts.incrementInstalls(id, 1)
    }

    return plan
  }
}
