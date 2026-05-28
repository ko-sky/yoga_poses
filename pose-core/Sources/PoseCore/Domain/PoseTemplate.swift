import Foundation

/// Target angle with tolerance for a joint.
public struct AngleConstraint: Codable, Equatable, Sendable {
    public let target: Double
    public let tolerance: Double

    public init(target: Double, tolerance: Double) {
        self.target = target
        self.tolerance = tolerance
    }
}

/// Alignment constraints (horizontal lines).
public struct AlignmentConstraint: Codable, Equatable, Sendable {
    public let shouldersHorizontalTolerance: Double?
    public let hipsHorizontalTolerance: Double?

    public init(
        shouldersHorizontalTolerance: Double? = nil,
        hipsHorizontalTolerance: Double? = nil
    ) {
        self.shouldersHorizontalTolerance = shouldersHorizontalTolerance
        self.hipsHorizontalTolerance = hipsHorizontalTolerance
    }
}

/// Reference pose template for comparison.
public struct PoseTemplate: Codable, Equatable, Sendable {
    public let poseId: String
    public let requiredAngles: [String: AngleConstraint]
    public let requiredAlignment: AlignmentConstraint?

    public init(
        poseId: String,
        requiredAngles: [String: AngleConstraint],
        requiredAlignment: AlignmentConstraint? = nil
    ) {
        self.poseId = poseId
        self.requiredAngles = requiredAngles
        self.requiredAlignment = requiredAlignment
    }
}
