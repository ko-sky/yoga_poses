#!/usr/bin/env swift
import Foundation
import Vision
import CoreImage

let args = CommandLine.arguments
guard args.count >= 2 else {
    fputs("Usage: swift vision-cli.swift <image-path>\n", stderr)
    exit(1)
}

let imagePath = args[1]
guard let imageData = try? Data(contentsOf: URL(fileURLWithPath: imagePath)) else {
    fputs("Cannot read image: \(imagePath)\n", stderr)
    exit(1)
}

guard let ciImage = CIImage(data: imageData) else {
    fputs("Invalid image data\n", stderr)
    exit(1)
}

let request = VNDetectHumanBodyPoseRequest()
let handler = VNImageRequestHandler(ciImage: ciImage, options: [:])

do {
    try handler.perform([request])
} catch {
    fputs("Vision error: \(error)\n", stderr)
    exit(1)
}

guard let observation = request.results?.first else {
    fputs("No body detected\n", stderr)
    exit(1)
}

let jointNames: [VNHumanBodyPoseObservation.JointName] = [
    .nose, .leftEye, .rightEye, .leftEar, .rightEar, .neck,
    .leftShoulder, .rightShoulder, .leftElbow, .rightElbow,
    .leftWrist, .rightWrist, .root, .leftHip, .rightHip,
    .leftKnee, .rightKnee, .leftAnkle, .rightAnkle
]

let nameMap: [VNHumanBodyPoseObservation.JointName: String] = [
    .nose: "nose", .leftEye: "left_eye", .rightEye: "right_eye",
    .leftEar: "left_ear", .rightEar: "right_ear", .neck: "neck",
    .leftShoulder: "left_shoulder", .rightShoulder: "right_shoulder",
    .leftElbow: "left_elbow", .rightElbow: "right_elbow",
    .leftWrist: "left_wrist", .rightWrist: "right_wrist",
    .root: "root", .leftHip: "left_hip", .rightHip: "right_hip",
    .leftKnee: "left_knee", .rightKnee: "right_knee",
    .leftAnkle: "left_ankle", .rightAnkle: "right_ankle"
]

var landmarks: [[String: Any]] = []
for jointName in jointNames {
    guard let point = try? observation.recognizedPoint(jointName),
          point.confidence > 0.3,
          let name = nameMap[jointName] else { continue }
    landmarks.append([
        "name": name,
        "x": point.location.x,
        "y": 1 - point.location.y,
        "z": 0,
        "visibility": point.confidence
    ])
}

let output: [String: Any] = [
    "landmarks": landmarks,
    "frameId": 1,
    "timestampMs": Int64(Date().timeIntervalSince1970 * 1000)
]

let jsonData = try JSONSerialization.data(withJSONObject: output)
print(String(data: jsonData, encoding: .utf8)!)
