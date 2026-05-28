import Foundation

/// Full result of pose analysis for a single frame.
public struct PoseAnalysisResult: Codable, Sendable {
    public let poseId: String
    public let personDetected: Bool
    public let score: Int
    public let angles: [String: Double]
    public let deltas: [String: Double]
    public let errors: [PoseError]
    public let hints: [PoseHint]
    public let debug: DebugInfo?

    public init(
        poseId: String,
        personDetected: Bool,
        score: Int,
        angles: [String: Double],
        deltas: [String: Double],
        errors: [PoseError],
        hints: [PoseHint],
        debug: DebugInfo? = nil
    ) {
        self.poseId = poseId
        self.personDetected = personDetected
        self.score = score
        self.angles = angles
        self.deltas = deltas
        self.errors = errors
        self.hints = hints
        self.debug = debug
    }
}

/// Debug info with intermediate values.
public struct DebugInfo: Codable, Sendable {
    public let rawAngles: [String: Double]
    public let normalizedCoordinates: [[String: Double]]?
    public let visibilityFlags: [String: Double]
    public let violatedRules: [String]
}
