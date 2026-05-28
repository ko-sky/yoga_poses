import XCTest
@testable import PoseCore

final class ErrorsAndHintsTests: XCTestCase {

    /// Warrior II: front knee target 90°.
    /// When actual knee = 110° (target 90°): delta > 0 → "not bent enough", hint "Bend more".
    func testKneeNotBentEnough() {
        let template = PoseTemplate(
            poseId: "warrior_2",
            requiredAngles: [
                "rightKnee": AngleConstraint(target: 90, tolerance: 15)
            ]
        )
        let frame = makeFrameWithRightKneeAngle(110)
        let result = compareToTemplate(frame: frame, template: template)

        let kneeError = result.errors.first { $0.code == "RIGHTKNEE_NOT_BENT_ENOUGH" }
        XCTAssertNotNil(kneeError)
        XCTAssertEqual(kneeError?.message, "Right knee is not bent enough")

        let kneeHint = result.hints.first { $0.text.contains("Bend") }
        XCTAssertNotNil(kneeHint)
        XCTAssertTrue(kneeHint?.text.contains("right knee") ?? false)
    }

    /// Elbow target 180°: when actual 142° → delta < 0 → "bent", hint "Straighten".
    func testElbowTooBent() {
        let template = PoseTemplate(
            poseId: "warrior_2",
            requiredAngles: [
                "leftElbow": AngleConstraint(target: 180, tolerance: 12)
            ]
        )
        let frame = makeFrameWithLeftElbowAngle(142)
        let result = compareToTemplate(frame: frame, template: template)

        let elbowError = result.errors.first { $0.code == "LEFTELBOW_BENT" }
        XCTAssertNotNil(elbowError)
        XCTAssertEqual(elbowError?.message, "Left elbow is bent")

        let elbowHint = result.hints.first { $0.text.contains("Straighten") }
        XCTAssertNotNil(elbowHint)
        XCTAssertTrue(elbowHint?.text.contains("left arm") ?? false)
    }

    /// Landmarks positioned so right knee angle = targetDeg (hip-knee-ankle).
    private func makeFrameWithRightKneeAngle(_ targetDeg: Double) -> PoseFrame {
        let rad = targetDeg * .pi / 180
        let cosA = cos(rad)
        let rightHip = Landmark(name: "right_hip", x: 0, y: 0, z: 0, visibility: 0.98)
        let rightKnee = Landmark(name: "right_knee", x: 1, y: 0, z: 0, visibility: 0.98)
        let rightAnkle = Landmark(name: "right_ankle", x: 1 + cosA, y: sin(rad), z: 0, visibility: 0.98)
        return makeBaseFrame(overrides: [rightHip, rightKnee, rightAnkle])
    }

    /// Landmarks positioned so left elbow angle = targetDeg (shoulder-elbow-wrist).
    private func makeFrameWithLeftElbowAngle(_ targetDeg: Double) -> PoseFrame {
        let rad = targetDeg * .pi / 180
        let cosA = cos(rad)
        let leftShoulder = Landmark(name: "left_shoulder", x: 0, y: 0, z: 0, visibility: 0.98)
        let leftElbow = Landmark(name: "left_elbow", x: 1, y: 0, z: 0, visibility: 0.98)
        let leftWrist = Landmark(name: "left_wrist", x: 1 + cosA, y: sin(rad), z: 0, visibility: 0.98)
        return makeBaseFrame(overrides: [leftShoulder, leftElbow, leftWrist])
    }

    private func makeBaseFrame(overrides: [Landmark]) -> PoseFrame {
        var map: [String: Landmark] = [:]
        for lm in baseLandmarks {
            let key = lm.name.lowercased().replacingOccurrences(of: " ", with: "_")
            map[key] = lm
        }
        for lm in overrides {
            let key = lm.name.lowercased().replacingOccurrences(of: " ", with: "_")
            map[key] = lm
        }
        let ordered = baseLandmarkNames.compactMap { map[$0] }
        return PoseFrame(landmarks: ordered)
    }

    private let baseLandmarkNames = [
        "nose", "left_eye_inner", "left_eye", "left_eye_outer", "right_eye_inner", "right_eye", "right_eye_outer",
        "left_ear", "right_ear", "mouth_left", "mouth_right",
        "left_shoulder", "right_shoulder", "left_elbow", "right_elbow", "left_wrist", "right_wrist",
        "left_hip", "right_hip", "left_knee", "right_knee", "left_ankle", "right_ankle"
    ]

    private var baseLandmarks: [Landmark] {
        baseLandmarkNames.enumerated().map { i, name in
            Landmark(name: name, x: 0.3 + Double(i) * 0.02, y: 0.2 + Double(i % 5) * 0.1, z: 0, visibility: 0.98)
        }
    }
}
