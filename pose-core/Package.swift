// swift-tools-version:5.9
import PackageDescription

let package = Package(
    name: "PoseCore",
    platforms: [
        .macOS(.v13),
        .iOS(.v15)
    ],
    products: [
        .library(name: "PoseCore", targets: ["PoseCore"])
    ],
    targets: [
        .target(name: "PoseCore", dependencies: []),
        .testTarget(name: "PoseCoreTests", dependencies: ["PoseCore"])
    ]
)
