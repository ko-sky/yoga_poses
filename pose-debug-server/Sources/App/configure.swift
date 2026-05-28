import Vapor

public func configure(_ app: Application) throws {
    app.http.server.configuration.hostname = "0.0.0.0"
    let port = Environment.get("PORT").flatMap(Int.init) ?? 8000
    app.http.server.configuration.port = port

    let corsConfig = CORSMiddleware.Configuration(
        allowedOrigin: .all,
        allowedMethods: [.GET, .POST, .OPTIONS],
        allowedHeaders: [.contentType]
    )
    app.middleware.use(CORSMiddleware(configuration: corsConfig), at: .beginning)

    try routes(app)
}
