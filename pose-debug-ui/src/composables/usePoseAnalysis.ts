import { angle } from '@/utils/math'
import { normalize, normalizeTemplate, type LandmarkMap } from '@/utils/normalize'
import { JOINT_DEFINITIONS } from '@/utils/skeleton'
import { findBestPoseMatch, type PoseMatchResult } from '@/utils/poseMatching'

const MIN_MATCH_LANDMARKS = 6
import type { PoseFrame, PoseTemplate, PoseAnalysisResult } from '@/types'

const VISIBILITY_THRESHOLD = 0.5

const REQUIRED_LANDMARKS = new Set([
  'left_shoulder', 'right_shoulder', 'left_elbow', 'right_elbow',
  'left_wrist', 'right_wrist', 'left_hip', 'right_hip',
  'left_knee', 'right_knee', 'left_ankle', 'right_ankle',
])

const ERROR_LABELS: Record<string, string> = {
  leftElbow: 'Left elbow bent',
  rightElbow: 'Right elbow bent',
  leftKnee: 'Left knee',
  rightKnee: 'Right knee',
}

const HINT_LABELS: Record<string, string> = {
  leftElbow: 'Straighten your left arm',
  rightElbow: 'Straighten your right arm',
  leftKnee: 'Bend your left knee more',
  rightKnee: 'Straighten your right leg',
}

interface JointAngleResult {
  jointName: string
  angleDegrees: number
  visibility: number
}

export interface DebugLogger {
  addLog: (step: string, status: 'info' | 'success' | 'warn' | 'error', message: string, payload?: unknown) => void
  setStep: (stepId: string) => void
  setStatus: (status: 'idle' | 'running' | 'error' | 'done') => void
}

function toKey(name: string): string {
  return name.toLowerCase().replace(/\s/g, '_')
}

function computeJointAngles(map: LandmarkMap): JointAngleResult[] {
  const results: JointAngleResult[] = []
  for (const joint of JOINT_DEFINITIONS) {
    const p = map[joint.proximal]
    const v = map[joint.vertex]
    const d = map[joint.distal]
    if (!p || !v || !d) continue

    const vis = Math.min(p.visibility, v.visibility, d.visibility)
    const deg = angle(p, v, d)
    results.push({
      jointName: joint.name,
      angleDegrees: deg,
      visibility: vis,
    })
  }
  return results
}

function errorAndHint(
  jointName: string,
  delta: number,
  target: number
): { error: string; hint: string } {
  const errLabel = ERROR_LABELS[jointName] ?? jointName
  const hintLabel = HINT_LABELS[jointName] ?? 'Adjust your pose'
  const isStraight = target > 150

  if (delta > 0) {
    if (isStraight) {
      return { error: `${errLabel} overextended`, hint: `Relax your ${jointName}` }
    }
    return { error: `${errLabel} not bent enough`, hint: hintLabel }
  } else {
    if (isStraight) {
      return { error: `${errLabel} bent`, hint: hintLabel }
    }
    return { error: `${errLabel} too bent`, hint: hintLabel }
  }
}

function computeScore(
  deltas: Record<string, number>,
  template: PoseTemplate,
  visibilityFlags: Record<string, number>
): number {
  let totalWeight = 0
  let earnedWeight = 0

  const requiredAngles = template.requiredAngles ?? {}
  for (const [jointName, delta] of Object.entries(deltas)) {
    const constraint = requiredAngles[jointName]
    const vis = visibilityFlags[jointName]
    if (!constraint || (vis !== undefined && vis < VISIBILITY_THRESHOLD)) continue

    totalWeight += 1
    const tolerance = constraint.tolerance
    if (Math.abs(delta) <= tolerance) {
      earnedWeight += 1
    } else {
      const excess = Math.abs(delta) - tolerance
      const maxPenalty = 2 * tolerance
      const penalty = Math.min(excess / maxPenalty, 1)
      earnedWeight += 1 - penalty
    }
  }

  if (totalWeight === 0) return 0
  return Math.round(Math.max(0, Math.min(100, (earnedWeight / totalWeight) * 100)))
}

function yieldToUI(): Promise<void> {
  return new Promise((r) => setTimeout(r, 0))
}

export function usePoseAnalysis() {
  function analyze(
    frame: PoseFrame,
    template: PoseTemplate
  ): {
    result: PoseAnalysisResult
    userNormMap: LandmarkMap
    templateNormMap: LandmarkMap
  } {
    const { map: userNormMap } = normalize(frame.landmarks)
    const landmarkCount = Object.keys(userNormMap).length

    if (landmarkCount < 10) {
      return {
        result: {
          score: 0,
          error: 'Person not detected',
          hint: 'Load landmarks with at least 10 points',
          errorJoint: null,
        },
        userNormMap,
        templateNormMap: {},
      }
    }

    let templateNormMap: LandmarkMap = {}
    if (template.landmarks) {
      templateNormMap = normalizeTemplate(template.landmarks)
    }

    const angleResults = computeJointAngles(userNormMap)
    const angles: Record<string, number> = {}
    const deltas: Record<string, number> = {}
    const visibilityFlags: Record<string, number> = {}
    let mainError: { error: string; hint: string; joint: string } | null = null

    const requiredAngles = template.requiredAngles ?? {}

    for (const r of angleResults) {
      visibilityFlags[r.jointName] = r.visibility
      if (r.visibility < VISIBILITY_THRESHOLD) continue

      angles[r.jointName] = r.angleDegrees
      const constraint = requiredAngles[r.jointName]
      if (!constraint) continue

      const delta = r.angleDegrees - constraint.target
      deltas[r.jointName] = delta

      if (Math.abs(delta) > constraint.tolerance && !mainError) {
        const { error, hint } = errorAndHint(
          r.jointName,
          delta,
          constraint.target
        )
        mainError = { error, hint, joint: r.jointName }
      }
    }

    const score = computeScore(deltas, template, visibilityFlags)

    const rules: PoseAnalysisResult['rules'] = []
    for (const r of angleResults) {
      if (r.visibility < VISIBILITY_THRESHOLD) continue
      const constraint = requiredAngles[r.jointName]
      if (!constraint) continue
      const delta = r.angleDegrees - constraint.target
      rules.push({
        joint: r.jointName,
        target: constraint.target,
        tolerance: constraint.tolerance,
        actual: r.angleDegrees,
        delta,
        status: Math.abs(delta) <= constraint.tolerance ? 'pass' : 'fail',
      })
    }

    const result: PoseAnalysisResult = {
      score,
      error: mainError?.error ?? null,
      hint: mainError?.hint ?? null,
      errorJoint: mainError?.joint ?? null,
      rules,
    }

    if (mainError === null && score >= 80) {
      result.error = null
      result.hint = null
    }

    return {
      result,
      userNormMap,
      templateNormMap,
    }
  }

  async function analyzeWithDebug(
    frame: PoseFrame,
    template: PoseTemplate,
    logger: DebugLogger,
    options?: { imagePresent: boolean; sampleName?: string }
  ): Promise<{
    result: PoseAnalysisResult
    userNormMap: LandmarkMap
    templateNormMap: LandmarkMap
    poseMatchResult: PoseMatchResult | null
  }> {
    let currentStep = 'input'
    try {
    logger.addLog('input', 'info', 'Analyze started')
    logger.setStep('input')
    await yieldToUI()

    const landmarkNames = frame.landmarks.map((l) => toKey(l.name))
    const landmarkCount = frame.landmarks.length

    logger.addLog(
      'input',
      options?.imagePresent ? 'success' : 'info',
      options?.imagePresent ? 'Image present' : 'Image absent'
    )
    logger.addLog('input', 'success', `JSON present, ${landmarkCount} landmarks`)
    logger.addLog('input', 'info', 'Landmark names', landmarkNames)
    if (options?.sampleName) {
      logger.addLog('input', 'info', `Selected sample: ${options.sampleName}`)
    }

    const missing = [...REQUIRED_LANDMARKS].filter((n) => !landmarkNames.includes(n))
    if (missing.length > 0) {
      logger.addLog('input', 'warn', 'Missing required landmarks', missing)
    }

    currentStep = 'template'
    logger.setStep('template')
    await yieldToUI()

    logger.addLog('template', 'info', `Template selected: ${template.poseId}`)
    const templateFound = !!template.poseId
    logger.addLog(
      'template',
      templateFound ? 'success' : 'error',
      templateFound ? 'Template found' : 'Template not found'
    )
    const templateLandmarkCount = template.landmarks ? Object.keys(template.landmarks).length : 0
    logger.addLog('template', 'info', `Template landmarks: ${templateLandmarkCount}`)
    const templateRules = template.requiredAngles ?? {}
    logger.addLog('template', 'info', 'Template rules loaded', Object.keys(templateRules))

    currentStep = 'validation'
    logger.setStep('validation')
    await yieldToUI()

    const landmarkMap: Record<string, unknown> = {}
    for (const lm of frame.landmarks) {
      landmarkMap[toKey(lm.name)] = lm
    }

    const hasEnough = landmarkCount >= 10
    logger.addLog(
      'validation',
      hasEnough ? 'success' : 'error',
      hasEnough ? 'Enough landmarks for analysis' : 'Not enough landmarks (need at least 10)'
    )

    for (const joint of JOINT_DEFINITIONS) {
      const hasProximal = !!landmarkMap[joint.proximal]
      const hasVertex = !!landmarkMap[joint.vertex]
      const hasDistal = !!landmarkMap[joint.distal]
      const ok = hasProximal && hasVertex && hasDistal
      if (ok) {
        logger.addLog('validation', 'success', `Required landmarks for ${joint.name} found`)
      } else {
        const missingPoints = [joint.proximal, joint.vertex, joint.distal].filter((p) => !landmarkMap[p])
        logger.addLog(
          'validation',
          'error',
          `Cannot calculate ${joint.name} angle: missing ${missingPoints.join(', ')}`
        )
      }
    }

    if (landmarkCount < 10) {
      logger.setStatus('error')
      return {
        result: {
          score: 0,
          error: 'Person not detected',
          hint: 'Load landmarks with at least 10 points',
          errorJoint: null,
        },
        userNormMap: {},
        templateNormMap: {},
        poseMatchResult: null,
      }
    }

    currentStep = 'matching'
    logger.setStep('matching')
    await yieldToUI()

    let poseMatchResult: PoseMatchResult | null = null
    if (template.landmarks) {
      logger.addLog('matching', 'info', 'Matching started')
      logger.addLog('matching', 'info', `Input landmark count: ${frame.landmarks.length}`)
      logger.addLog('matching', 'info', `Template landmark count: ${Object.keys(template.landmarks).length}`)
      logger.addLog('matching', 'info', 'Comparing original and mirrored template')

      poseMatchResult = findBestPoseMatch(frame.landmarks, template.landmarks)

      logger.addLog('matching', 'success', `Original fit error = ${poseMatchResult.errorOriginal.toFixed(3)}`)
      logger.addLog('matching', 'success', `Mirrored fit error = ${poseMatchResult.errorMirrored.toFixed(3)}`)
      logger.addLog('matching', 'info', `Selected ${poseMatchResult.orientation} template`)
      logger.addLog('matching', 'success', `Total error = ${poseMatchResult.totalError.toFixed(3)}, avg = ${poseMatchResult.avgError.toFixed(3)}`)
      logger.addLog('matching', 'success', `Matched landmark count: ${poseMatchResult.matchedPointsCount}`)
      logger.addLog('matching', 'success', 'Matching complete')
    } else {
      logger.addLog('matching', 'warn', 'No template landmarks, skipping matching')
    }

    currentStep = 'normalization'
    logger.setStep('normalization')
    await yieldToUI()

    const { map: userNormMap } = normalize(frame.landmarks)
    const leftHip = frame.landmarks.find((l) => toKey(l.name) === 'left_hip')
    const rightHip = frame.landmarks.find((l) => toKey(l.name) === 'right_hip')
    const leftShoulder = frame.landmarks.find((l) => toKey(l.name) === 'left_shoulder')
    const rightShoulder = frame.landmarks.find((l) => toKey(l.name) === 'right_shoulder')

    if (leftHip && rightHip) {
      const centerX = (leftHip.x + rightHip.x) / 2
      const centerY = (leftHip.y + rightHip.y) / 2
      logger.addLog('normalization', 'success', `Hips center: (${centerX.toFixed(3)}, ${centerY.toFixed(3)})`)
    } else {
      logger.addLog('normalization', 'error', 'Hips center not found')
    }

    if (leftShoulder && rightShoulder && leftHip && rightHip) {
      const torsoW = Math.abs(rightShoulder.x - leftShoulder.x)
      const shoulderY = (leftShoulder.y + rightShoulder.y) / 2
      const hipY = (leftHip.y + rightHip.y) / 2
      const torsoH = Math.abs(shoulderY - hipY)
      const scale = Math.max(Math.sqrt(torsoW * torsoW + torsoH * torsoH), 1e-6)
      logger.addLog('normalization', 'success', `Torso size: ${scale.toFixed(2)}`)
    } else {
      logger.addLog('normalization', 'warn', 'Torso size: fallback used')
    }

    logger.addLog('normalization', 'success', `Normalized ${Object.keys(userNormMap).length} landmarks`)
    const preview = Object.entries(userNormMap).slice(0, 5).map(([k, v]) => ({ [k]: { x: v.x.toFixed(2), y: v.y.toFixed(2) } }))
    logger.addLog('normalization', 'info', 'Normalized coordinates preview', preview)

    currentStep = 'angles'
    logger.setStep('angles')
    await yieldToUI()

    let templateNormMap: LandmarkMap = {}
    if (poseMatchResult && poseMatchResult.matchedPointsCount >= MIN_MATCH_LANDMARKS) {
      const matchedAsLandmarks = Object.entries(poseMatchResult.matchedTemplate).map(([name, pt]) => ({
        name,
        x: pt.x,
        y: pt.y,
        z: 0,
        visibility: 1,
      }))
      templateNormMap = normalize(matchedAsLandmarks).map
    } else if (template.landmarks) {
      templateNormMap = normalizeTemplate(template.landmarks)
    }

    const angleResults = computeJointAngles(userNormMap)
    const angles: Record<string, number> = {}
    const deltas: Record<string, number> = {}
    const visibilityFlags: Record<string, number> = {}
    let mainError: { error: string; hint: string; joint: string } | null = null

    const requiredAngles = template.requiredAngles ?? {}

    for (const r of angleResults) {
      logger.addLog('angles', 'success', `${r.jointName} angle = ${r.angleDegrees.toFixed(1)}`)
      angles[r.jointName] = r.angleDegrees
      visibilityFlags[r.jointName] = r.visibility
    }

    for (const joint of JOINT_DEFINITIONS) {
      const p = userNormMap[joint.proximal]
      const v = userNormMap[joint.vertex]
      const d = userNormMap[joint.distal]
      if (!p || !v || !d) {
        logger.addLog('angles', 'warn', `${joint.name} skipped: missing point`)
      }
    }

    currentStep = 'rules'
    logger.setStep('rules')
    await yieldToUI()

    for (const r of angleResults) {
      visibilityFlags[r.jointName] = r.visibility
      if (r.visibility < VISIBILITY_THRESHOLD) continue

      const constraint = requiredAngles[r.jointName]
      if (!constraint) continue

      const delta = r.angleDegrees - constraint.target
      deltas[r.jointName] = delta

      const pass = Math.abs(delta) <= constraint.tolerance
      logger.addLog(
        'rules',
        pass ? 'success' : 'error',
        `Checking ${r.jointName}: target=${constraint.target} tolerance=${constraint.tolerance} actual=${r.angleDegrees.toFixed(1)} delta=${delta.toFixed(1)}`,
        pass ? 'PASS' : 'FAIL'
      )

      if (!pass && !mainError) {
        const { error, hint } = errorAndHint(r.jointName, delta, constraint.target)
        mainError = { error, hint, joint: r.jointName }
      }
    }

    currentStep = 'score'
    logger.setStep('score')
    await yieldToUI()

    const score = computeScore(deltas, template, visibilityFlags)
    let baseScore = 100
    const penalties: string[] = []

    for (const [jointName, delta] of Object.entries(deltas)) {
      const constraint = requiredAngles[jointName]
      if (!constraint) continue
      const vis = visibilityFlags[jointName]
      if (vis !== undefined && vis < VISIBILITY_THRESHOLD) continue

      const excess = Math.abs(delta) - constraint.tolerance
      if (excess > 0) {
        const maxPenalty = 2 * constraint.tolerance
        const penalty = Math.min(excess / maxPenalty, 1) * 100
        penalties.push(`${jointName}: -${Math.round(penalty)}`)
      }
    }

    logger.addLog('score', 'info', `Base score = ${baseScore}`)
    for (const p of penalties) {
      logger.addLog('score', 'warn', `Penalty: ${p}`)
    }
    logger.addLog('score', 'success', `Final score = ${score}`)

    currentStep = 'result'
    logger.setStep('result')
    await yieldToUI()

    const rules: PoseAnalysisResult['rules'] = []
    for (const r of angleResults) {
      if (r.visibility < VISIBILITY_THRESHOLD) continue
      const constraint = requiredAngles[r.jointName]
      if (!constraint) continue
      const delta = r.angleDegrees - constraint.target
      rules.push({
        joint: r.jointName,
        target: constraint.target,
        tolerance: constraint.tolerance,
        actual: r.angleDegrees,
        delta,
        status: Math.abs(delta) <= constraint.tolerance ? 'pass' : 'fail',
      })
    }

    const result: PoseAnalysisResult = {
      score,
      error: mainError?.error ?? null,
      hint: mainError?.hint ?? null,
      errorJoint: mainError?.joint ?? null,
      rules,
    }

    if (mainError === null && score >= 80) {
      result.error = null
      result.hint = null
    }

    logger.addLog('result', 'info', `Primary error = ${result.error ?? 'none'}`)
    logger.addLog('result', 'info', `Hint = ${result.hint ?? 'none'}`)
    logger.addLog('result', 'success', 'Analysis complete')

    logger.setStatus('done')

    return {
      result,
      userNormMap,
      templateNormMap,
      poseMatchResult,
    }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err)
      const stack = err instanceof Error ? err.stack : undefined
      logger.addLog(currentStep, 'error', `Step failed: ${msg}`, stack)
      logger.setStatus('error')
      throw err
    }
  }

  return { analyze, analyzeWithDebug }
}
