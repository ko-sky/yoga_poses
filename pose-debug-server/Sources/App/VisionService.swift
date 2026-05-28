import Foundation
import Vision
import CoreImage
import PoseCore

/// Maps Vision joint names to our internal snake_case format.
private let visionToInternal: [VNHumanBodyPoseObservation.JointName: String] = [
    .nose: "nose",
    .leftEye: "left_eye",
    .rightEye: "right_eye",
    .leftEar: "left_ear",
    .rightEar: "right_ear",
    .neck: "neck",
    .leftShoulder: "left_shoulder",
    .rightShoulder: "right_shoulder",
    .leftElbow: "left_elbow",
    .rightElbow: "right_elbow",
    .leftWrist: "left_wrist",
    .rightWrist: "right_wrist",
    .root: "root",
    .leftHip: "left_hip",
    .rightHip: "right_hip",
    .leftKnee: "left_knee",
    .rightKnee: "right_knee",
    .leftAnkle: "left_ankle",
    .rightAnkle: "right_ankle",
]

/// Run Vision body pose detection on image data, return landmarks in PoseCore format.
func detectBodyPose(imageData: Data) throws -> [Landmark] {
    guard let ciImage = CIImage(data: imageData) else {
        throw VisionError.invalidImage
    }

    let request = VNDetectHumanBodyPoseRequest()
    let handler = VNImageRequestHandler(ciImage: ciImage, options: [:])

    try handler.perform([request])

    guard let observation = request.results?.first else {
        throw VisionError.noBodyDetected
    }

    var landmarks: [Landmark] = []

    for (jointName, internalName) in visionToInternal {
        guard let point = try? observation.recognizedPoint(jointName),
              point.confidence > 0.3 else { continue }

        landmarks.append(Landmark(
            name: internalName,
            x: Double(point.location.x),
            y: Double(1 - point.location.y),
            z: 0,
            visibility: Double(point.confidence)
        ))
    }

    return landmarks
}

enum VisionError: Error, LocalizedError {
    case invalidImage
    case noBodyDetected

    var errorDescription: String? {
        switch self {
        case .invalidImage: return "Invalid image data"
        case .noBodyDetected: return "No body detected in image"
        }
    }
}
