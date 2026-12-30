import type { Artifact } from '../../domain/artifact/artifact.js'
import { buildInstallPlan, installTarget } from '../../domain/artifact/install-plan.js'
import { toInstallPlanDto, type InstallPlanDto } from '../dto/artifact-dto.js'

/** Shared by the document preview and the install endpoint. Only the latter can record an install. */
export function previewInstallPlan(artifact: Artifact, profile = 'web'): InstallPlanDto {
  return toInstallPlanDto(buildInstallPlan(artifact, installTarget(profile)))
}
