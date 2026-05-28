import Foundation

/// Single frame of pose landmarks from MediaPipe.
public struct PoseFrame: Codable, Equatable, Sendable {
    public let frameId: Int?
    public let timestampMs: Int64?
    public let landmarks: [Landmark]

    public init(frameId: Int? = nil, timestampMs: Int64? = nil, landmarks: [Landmark]) {
        self.frameId = frameId
        self.timestampMs = timestampMs
        self.landmarks = landmarks
    }
}

/// Landmark lookup by index or name.
extension PoseFrame {
    /// Get landmark by MediaPipe index (0-32).
    public func landmark(at index: LandmarkIndex) -> Landmark? {
        let idx = index.rawValue
        guard idx >= 0, idx < landmarks.count else { return nil }
        return landmarks[idx]
    }

    /// Get landmark by name (e.g. "left_shoulder").
    public func landmark(named name: String) -> Landmark? {
        landmarks.first { $0.name.lowercased() == name.lowercased() }
    }

    /// Build index-by-name map for flexible lookup.
    public func landmarkMap() -> [String: Landmark] {
        Dictionary(uniqueKeysWithValues: landmarks.compactMap { lm -> (String, Landmark)? in
            let key = lm.name.lowercased().replacingOccurrences(of: " ", with: "_")
            return (key, lm)
        })
    }
}
