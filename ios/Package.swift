// swift-tools-version: 5.9
import PackageDescription

let package = Package(
    name: "CANISBridge",
    platforms: [.iOS(.v16)],
    products: [.library(name: "CANISBridge", targets: ["CANISBridge"])],
    targets: [
        .target(
            name: "CANISBridge",
            path: "ios",
            sources: ["src"],
            publicHeadersPath: "include",
            cxxSettings: [.headerSearchPath("include"), .define("CANIS_SWIFT_PACKAGE")],
            linkerSettings: [.linkedFramework("Foundation")]
        )
    ],
    cxxLanguageStandard: .cxx17
)
