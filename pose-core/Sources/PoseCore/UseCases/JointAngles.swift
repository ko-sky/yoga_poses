import Foundation

/// Joint definition: (proximal, vertex, distal) for angle at vertex.
public struct JointDefinition {
    public let name: String
    public let proximal: String
    public let vertex: String
    public let distal: String

    public init(name: String, proximal: String, vertex: String, distal: String) {
        self.name = name
        self.proximal = proximal
        self.vertex = vertex
        self.distal = distal
    }
}

/// Standard joint definitions for pose analysis.
public let standardJoints: [JointDefinition] = [
    JointDefinition(name: "leftElbow", proximal: "left_shoulder", vertex: "left_elbow", distal: "left_wrist"),
    JointDefinition(name: "rightElbow", proximal: "right_shoulder", vertex: "right_elbow", distal: "right_wrist"),
    JointDefinition(name: "leftShoulder", proximal: "left_hip", vertex: "left_shoulder", distal: "left_elbow"),
    JointDefinition(name: "rightShoulder", proximal: "right_hip", vertex: "right_shoulder", distal: "right_elbow"),
    JointDefinition(name: "leftKnee", proximal: "left_hip", vertex: "left_knee", distal: "left_ankle"),
    JointDefinition(name: "rightKnee", proximal: "right_hip", vertex: "right_knee", distal: "right_ankle"),
    JointDefinition(name: "leftHip", proximal: "left_shoulder", vertex: "left_hip", distal: "left_knee"),
    JointDefinition(name: "rightHip", proximal: "right_shoulder", vertex: "right_hip", distal: "right_knee")
]

/// Compute joint angles for a frame using landmark map (name -> Landmark).
public func computeJointAngles(landmarkMap: [String: Landmark]) -> [JointAngleResult] {
    var results: [JointAngleResult] = []
    for joint in standardJoints {
        guard let p = landmarkMap[joint.proximal],
              let v = landmarkMap[joint.vertex],
              let d = landmarkMap[joint.distal] else { continue }
        let vis = min(p.visibility, v.visibility, d.visibility)
        let deg = angle(vertex: v, a: p, c: d)
        results.append(JointAngleResult(jointName: joint.name, angleDegrees: deg, visibility: vis))
    }
    return results
}
