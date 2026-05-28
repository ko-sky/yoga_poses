import Foundation

/// Short actionable hint for the user.
public struct PoseHint: Codable, Equatable, Sendable {
    public let text: String

    public init(text: String) {
        self.text = text
    }
}
