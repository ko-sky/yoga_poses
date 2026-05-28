import Foundation

/// Minimum visibility to consider a joint angle.
public let defaultVisibilityThreshold: Double = 0.5

/// Compare frame to template and produce analysis result.
public func compareToTemplate(
    frame: PoseFrame,
    template: PoseTemplate,
    visibilityThreshold: Double = defaultVisibilityThreshold,
    debug: Bool = false
) -> PoseAnalysisResult {
    let map = frame.landmarkMap()
    let personDetected = map.count >= 10

    guard personDetected else {
        return PoseAnalysisResult(
            poseId: template.poseId,
            personDetected: false,
            score: 0,
            angles: [:],
            deltas: [:],
            errors: [],
            hints: [],
            debug: nil
        )
    }

    let angleResults = computeJointAngles(landmarkMap: map)
    var angles: [String: Double] = [:]
    var deltas: [String: Double] = [:]
    var violatedRules: [String] = []
    var rawAngles: [String: Double] = [:]
    var visibilityFlags: [String: Double] = [:]

    for result in angleResults {
        rawAngles[result.jointName] = result.angleDegrees
        visibilityFlags[result.jointName] = result.visibility

        guard result.visibility >= visibilityThreshold else { continue }

        angles[result.jointName] = result.angleDegrees

        guard let constraint = template.requiredAngles[result.jointName] else { continue }

        let delta = result.angleDegrees - constraint.target
        deltas[result.jointName] = delta

        if abs(delta) > constraint.tolerance {
            violatedRules.append(result.jointName)
        }
    }

    let (errors, hints) = buildErrorsAndHints(
        angles: angles,
        deltas: deltas,
        template: template,
        visibilityFlags: visibilityFlags,
        visibilityThreshold: visibilityThreshold
    )

    let score = computeScore(
        template: template,
        deltas: deltas,
        errors: errors,
        visibilityFlags: visibilityFlags,
        visibilityThreshold: visibilityThreshold
    )

    var debugInfo: DebugInfo? = nil
    if debug {
        let (_, normMap) = normalize(frame: frame)
        let normCoords: [[String: Double]] = normMap.values.map { n in
            ["x": n.x, "y": n.y, "z": n.z]
        }
        debugInfo = DebugInfo(
            rawAngles: rawAngles,
            normalizedCoordinates: normCoords,
            visibilityFlags: visibilityFlags,
            violatedRules: violatedRules
        )
    }

    return PoseAnalysisResult(
        poseId: template.poseId,
        personDetected: personDetected,
        score: score,
        angles: angles,
        deltas: deltas,
        errors: errors,
        hints: hints,
        debug: debugInfo
    )
}
