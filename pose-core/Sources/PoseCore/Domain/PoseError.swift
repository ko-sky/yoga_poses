import Foundation

/// Severity of a pose error.
public enum ErrorSeverity: String, Codable, Sendable {
    case low
    case medium
    case high
}

/// Single pose error.
public struct PoseError: Codable, Equatable, Sendable {
    public let code: String
    public let severity: ErrorSeverity
    public let message: String

    public init(code: String, severity: ErrorSeverity, message: String) {
        self.code = code
        self.severity = severity
        self.message = message
    }
}
