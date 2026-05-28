import Foundation

/// Single landmark from MediaPipe Pose Landmarker.
/// Coordinates are normalized [0, 1] for x,y; z is depth relative to hips.
public struct Landmark: Codable, Equatable, Sendable {
    public let name: String
    public let x: Double
    public let y: Double
    public let z: Double
    public let visibility: Double

    public init(name: String, x: Double, y: Double, z: Double, visibility: Double) {
        self.name = name
        self.x = x
        self.y = y
        self.z = z
        self.visibility = visibility
    }
}

/// MediaPipe Pose Landmark indices (33 landmarks).
public enum LandmarkIndex: Int, CaseIterable {
    case nose = 0
    case leftEyeInner = 1
    case leftEye = 2
    case leftEyeOuter = 3
    case rightEyeInner = 4
    case rightEye = 5
    case rightEyeOuter = 6
    case leftEar = 7
    case rightEar = 8
    case mouthLeft = 9
    case mouthRight = 10
    case leftShoulder = 11
    case rightShoulder = 12
    case leftElbow = 13
    case rightElbow = 14
    case leftWrist = 15
    case rightWrist = 16
    case leftPinky = 17
    case rightPinky = 18
    case leftIndex = 19
    case rightIndex = 20
    case leftThumb = 21
    case rightThumb = 22
    case leftHip = 23
    case rightHip = 24
    case leftKnee = 25
    case rightKnee = 26
    case leftAnkle = 27
    case rightAnkle = 28
    case leftHeel = 29
    case rightHeel = 30
    case leftFootIndex = 31
    case rightFootIndex = 32
}

/// Name mapping for landmark lookup by string.
public let landmarkNames: [String: LandmarkIndex] = [
    "nose": .nose,
    "left_eye_inner": .leftEyeInner,
    "left_eye": .leftEye,
    "left_eye_outer": .leftEyeOuter,
    "right_eye_inner": .rightEyeInner,
    "right_eye": .rightEye,
    "right_eye_outer": .rightEyeOuter,
    "left_ear": .leftEar,
    "right_ear": .rightEar,
    "mouth_left": .mouthLeft,
    "mouth_right": .mouthRight,
    "left_shoulder": .leftShoulder,
    "right_shoulder": .rightShoulder,
    "left_elbow": .leftElbow,
    "right_elbow": .rightElbow,
    "left_wrist": .leftWrist,
    "right_wrist": .rightWrist,
    "left_pinky": .leftPinky,
    "right_pinky": .rightPinky,
    "left_index": .leftIndex,
    "right_index": .rightIndex,
    "left_thumb": .leftThumb,
    "right_thumb": .rightThumb,
    "left_hip": .leftHip,
    "right_hip": .rightHip,
    "left_knee": .leftKnee,
    "right_knee": .rightKnee,
    "left_ankle": .leftAnkle,
    "right_ankle": .rightAnkle,
    "left_heel": .leftHeel,
    "right_heel": .rightHeel,
    "left_foot_index": .leftFootIndex,
    "right_foot_index": .rightFootIndex
]
