import Foundation

/// Calculate angle at point B formed by A-B-C (in degrees).
/// B is the vertex (e.g. elbow for shoulder-elbow-wrist).
public func angle(a: (x: Double, y: Double), b: (x: Double, y: Double), c: (x: Double, y: Double)) -> Double {
    let ba = (x: a.x - b.x, y: a.y - b.y)
    let bc = (x: c.x - b.x, y: c.y - b.y)
    let dot = ba.x * bc.x + ba.y * bc.y
    let magBA = sqrt(ba.x * ba.x + ba.y * ba.y)
    let magBC = sqrt(bc.x * bc.x + bc.y * bc.y)
    guard magBA > 1e-10, magBC > 1e-10 else { return 0 }
    let cosAngle = max(-1, min(1, dot / (magBA * magBC)))
    return acos(cosAngle) * 180 / .pi
}

/// Calculate angle from 3 landmarks (vertex = middle).
public func angle(vertex: Landmark, a: Landmark, c: Landmark) -> Double {
    angle(
        a: (a.x, a.y),
        b: (vertex.x, vertex.y),
        c: (c.x, c.y)
    )
}
