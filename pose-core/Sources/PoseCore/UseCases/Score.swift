import Foundation

/// Compute weighted score 0-100.
public func computeScore(
    template: PoseTemplate,
    deltas: [String: Double],
    errors: [PoseError],
    visibilityFlags: [String: Double],
    visibilityThreshold: Double
) -> Int {
    var totalWeight: Double = 0
    var earnedWeight: Double = 0

    for (jointName, delta) in deltas {
        guard let constraint = template.requiredAngles[jointName],
              let vis = visibilityFlags[jointName],
              vis >= visibilityThreshold else { continue }

        let weight = 1.0
        totalWeight += weight

        let tolerance = constraint.tolerance
        if abs(delta) <= tolerance {
            earnedWeight += weight
        } else {
            let excess = abs(delta) - tolerance
            let maxPenalty = 2 * tolerance
            let penalty = min(excess / maxPenalty, 1.0)
            earnedWeight += weight * (1 - penalty)
        }
    }

    guard totalWeight > 0 else { return 0 }

    let raw = (earnedWeight / totalWeight) * 100
    return Int(max(0, min(100, raw.rounded())))
}
