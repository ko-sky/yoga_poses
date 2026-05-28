import Foundation

/// Normalized landmark (center = hips, scale = torso size).
public struct NormalizedLandmark {
    public let name: String
    public let x: Double
    public let y: Double
    public let z: Double
    public let visibility: Double
}

/// Normalize landmarks: center at hips, scale by torso size.
/// Returns new landmark coordinates and the map for lookup.
public func normalize(frame: PoseFrame) -> (coordinates: [NormalizedLandmark], map: [String: NormalizedLandmark]) {
    let map = frame.landmarkMap()
    guard let leftHip = map["left_hip"],
          let rightHip = map["right_hip"],
          let leftShoulder = map["left_shoulder"],
          let rightShoulder = map["right_shoulder"] else {
        return ([], [:])
    }

    let centerX = (leftHip.x + rightHip.x) / 2
    let centerY = (leftHip.y + rightHip.y) / 2

    let torsoW = abs(rightShoulder.x - leftShoulder.x)
    let torsoH = abs((leftShoulder.y + rightShoulder.y) / 2 - (leftHip.y + rightHip.y) / 2)
    let scale = max(sqrt(torsoW * torsoW + torsoH * torsoH), 1e-6)

    var coords: [NormalizedLandmark] = []
    var resultMap: [String: NormalizedLandmark] = [:]

    for lm in frame.landmarks {
        let nx = (lm.x - centerX) / scale
        let ny = (lm.y - centerY) / scale
        let nz = lm.z / scale
        let n = NormalizedLandmark(name: lm.name, x: nx, y: ny, z: nz, visibility: lm.visibility)
        coords.append(n)
        let key = lm.name.lowercased().replacingOccurrences(of: " ", with: "_")
        resultMap[key] = n
    }

    return (coords, resultMap)
}
