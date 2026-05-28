import Foundation

/// Result of joint angle calculation for a single joint.
public struct JointAngleResult: Codable, Equatable, Sendable {
    public let jointName: String
    public let angleDegrees: Double
    public let visibility: Double

    public init(jointName: String, angleDegrees: Double, visibility: Double) {
        self.jointName = jointName
        self.angleDegrees = angleDegrees
        self.visibility = visibility
    }
}
