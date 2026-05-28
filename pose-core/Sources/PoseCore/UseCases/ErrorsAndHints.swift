import Foundation

/// Build errors and hints from angle deltas.
/// IMPORTANT: Error message must match the hint semantics.
/// - When actual > target: angle is too LARGE (e.g. knee 110° vs 90° target = leg too straight) → "not bent enough"
/// - When actual < target: angle is too SMALL (e.g. elbow 142° vs 180° target = arm too bent) → "too bent"
public func buildErrorsAndHints(
    angles: [String: Double],
    deltas: [String: Double],
    template: PoseTemplate,
    visibilityFlags: [String: Double],
    visibilityThreshold: Double
) -> (errors: [PoseError], hints: [PoseHint]) {
    var errors: [PoseError] = []
    var hints: [PoseHint] = []

    for (jointName, delta) in deltas {
        guard let constraint = template.requiredAngles[jointName],
              let vis = visibilityFlags[jointName],
              vis >= visibilityThreshold,
              abs(delta) > constraint.tolerance else { continue }

        let (error, hint) = errorAndHintForJoint(
            jointName: jointName,
            delta: delta,
            target: constraint.target
        )
        errors.append(error)
        hints.append(hint)
    }

    // Alignment errors (simplified - would need actual alignment computation)
    if let alignment = template.requiredAlignment {
        // Placeholder for alignment - would be computed from landmarks
        if alignment.hipsHorizontalTolerance != nil || alignment.shouldersHorizontalTolerance != nil {
            // Add alignment check when implemented
        }
    }

    return (errors, hints)
}

/// Labels for error messages (precise: "left elbow").
private let errorLabels: [String: String] = [
    "leftElbow": "Left elbow",
    "rightElbow": "Right elbow",
    "leftKnee": "Left knee",
    "rightKnee": "Right knee",
    "leftShoulder": "Left shoulder",
    "rightShoulder": "Right shoulder",
    "leftHip": "Left hip",
    "rightHip": "Right hip"
]

/// Labels for hints (natural: "left arm" for elbow).
private let hintLabels: [String: String] = [
    "leftElbow": "left arm",
    "rightElbow": "right arm",
    "leftKnee": "left knee",
    "rightKnee": "right knee",
    "leftShoulder": "left shoulder",
    "rightShoulder": "right shoulder",
    "leftHip": "left hip",
    "rightHip": "right hip"
]

/// Generate error and hint for a single joint based on delta.
/// delta = actual - target
/// delta > 0: actual is LARGER → e.g. knee 110° vs 90° = "not bent enough"
/// delta < 0: actual is SMALLER → e.g. elbow 142° vs 180° = "too bent"
private func errorAndHintForJoint(
    jointName: String,
    delta: Double,
    target: Double
) -> (PoseError, PoseHint) {
    let errLabel = errorLabels[jointName] ?? jointName
    let hintLabel = hintLabels[jointName] ?? jointName
    let isStraightJoint = target > 150

    if delta > 0 {
        if isStraightJoint {
            return (
                PoseError(code: "\(jointName.uppercased())_OVEREXTENDED", severity: .low, message: "\(errLabel) is overextended"),
                PoseHint(text: "Relax your \(hintLabel)")
            )
        } else {
            return (
                PoseError(code: "\(jointName.uppercased())_NOT_BENT_ENOUGH", severity: .medium, message: "\(errLabel) is not bent enough"),
                PoseHint(text: "Bend your \(hintLabel) more")
            )
        }
    } else {
        if isStraightJoint {
            return (
                PoseError(code: "\(jointName.uppercased())_BENT", severity: .medium, message: "\(errLabel) is bent"),
                PoseHint(text: "Straighten your \(hintLabel)")
            )
        } else {
            return (
                PoseError(code: "\(jointName.uppercased())_TOO_BENT", severity: .medium, message: "\(errLabel) is too bent"),
                PoseHint(text: "Straighten your \(hintLabel) slightly")
            )
        }
    }
}
