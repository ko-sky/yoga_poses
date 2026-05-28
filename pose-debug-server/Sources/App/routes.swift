import Vapor
import PoseCore

func routes(_ app: Application) throws {
    app.get("health") { _ in
        ["status": "ok", "service": "pose-debug-server"]
    }

    app.post("vision", "detect") { req -> Response in
        let body = try req.content.decode(VisionDetectRequest.self)
        guard let imageData = Data(base64Encoded: body.imageBase64) else {
            let err = ["error": "Invalid base64 image data"]
            let data = try JSONEncoder().encode(err)
            return Response(status: .badRequest, body: .init(data: data))
        }
        do {
            let landmarks = try detectBodyPose(imageData: imageData)
            let frame = PoseFrame(landmarks: landmarks)
            let result = VisionDetectResponse(
                success: true,
                landmarks: landmarks,
                frame: frame
            )
            let data = try JSONEncoder().encode(result)
            var response = Response(status: .ok)
            response.body = .init(data: data)
            response.headers.contentType = .json
            return response
        } catch {
            let err = ["success": false, "error": error.localizedDescription] as [String: Any]
            let data = try JSONSerialization.data(withJSONObject: err)
            var response = Response(status: .unprocessableEntity)
            response.body = .init(data: data)
            response.headers.contentType = .json
            return response
        }
    }

    app.post("analyze", "frame") { req -> Response in
        let body = try req.content.decode(AnalyzeFrameRequest.self)
        let template = loadTemplate(poseId: body.poseId)
        let result = compareToTemplate(
            frame: body.frame,
            template: template,
            debug: body.debug ?? false
        )
        let data = try JSONEncoder().encode(result)
        var response = Response(status: .ok)
        response.body = .init(data: data)
        response.headers.contentType = .json
        return response
    }

    app.post("analyze", "sequence") { req -> Response in
        let body = try req.content.decode(AnalyzeSequenceRequest.self)
        let template = loadTemplate(poseId: body.poseId)
        var results: [PoseAnalysisResult] = []
        for frame in body.frames {
            let r = compareToTemplate(frame: frame, template: template, debug: false)
            results.append(r)
        }
        let avgScore = results.isEmpty ? 0 : results.map(\.score).reduce(0, +) / results.count
        let stableErrors = Set(results.flatMap { $0.errors.map(\.code) })
        let dominantHint = results.flatMap(\.hints).first?.text ?? ""
        let seqResult = PoseSequenceResult(
            poseId: body.poseId,
            frameCount: results.count,
            averageScore: avgScore,
            stableErrors: Array(stableErrors),
            dominantHint: dominantHint,
            frameResults: body.includeFrameResults == true ? results : nil
        )
        let data = try JSONEncoder().encode(seqResult)
        var response = Response(status: .ok)
        response.body = .init(data: data)
        response.headers.contentType = .json
        return response
    }

    app.get { _ in
        "Pose Debug Server. Endpoints: GET /health, POST /analyze/frame, POST /analyze/sequence"
    }
}

struct AnalyzeFrameRequest: Content {
    let frame: PoseFrame
    let poseId: String
    let debug: Bool?
}

struct AnalyzeSequenceRequest: Content {
    let frames: [PoseFrame]
    let poseId: String
    let includeFrameResults: Bool?
}

struct VisionDetectRequest: Content {
    let imageBase64: String
}

struct VisionDetectResponse: Content {
    let success: Bool
    let landmarks: [Landmark]
    let frame: PoseFrame
}

struct PoseSequenceResult: Content {
    let poseId: String
    let frameCount: Int
    let averageScore: Int
    let stableErrors: [String]
    let dominantHint: String
    let frameResults: [PoseAnalysisResult]?
}

func loadTemplate(poseId: String) -> PoseTemplate {
    let templates: [String: PoseTemplate] = [
        "warrior_2": PoseTemplate(
            poseId: "warrior_2",
            requiredAngles: [
                "leftElbow": AngleConstraint(target: 180, tolerance: 12),
                "rightElbow": AngleConstraint(target: 180, tolerance: 12),
                "leftKnee": AngleConstraint(target: 90, tolerance: 15),
                "rightKnee": AngleConstraint(target: 175, tolerance: 10),
            ],
            requiredAlignment: AlignmentConstraint(
                shouldersHorizontalTolerance: 0.08,
                hipsHorizontalTolerance: 0.10
            )
        ),
    ]
    return templates[poseId] ?? PoseTemplate(poseId: poseId, requiredAngles: [:])
}
