// swift-tools-version:5.9
import PackageDescription

let package = Package(
    name: "PoseDebugServer",
    platforms: [.macOS(.v13)],
    products: [.executable(name: "Run", targets: ["Run"])],
    dependencies: [
        .package(url: "https://github.com/vapor/vapor.git", from: "4.89.0"),
        .package(path: "../pose-core"),
    ],
    targets: [
        .executableTarget(name: "Run", dependencies: [.target(name: "App")]),
        .target(
            name: "App",
            dependencies: [
                .product(name: "Vapor", package: "vapor"),
                .product(name: "PoseCore", package: "pose-core"),
            ]
        ),
    ]
)
