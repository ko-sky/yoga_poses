FROM swift:5.9-jammy AS builder

WORKDIR /build

# Copy package manifests
COPY pose-core/ ./pose-core/
COPY pose-debug-server/ ./pose-debug-server/

# Resolve and build
WORKDIR /build/pose-debug-server
RUN swift package resolve
RUN swift build -c release

# Runtime stage - use Swift image for shared libs
FROM swift:5.9-jammy-slim

WORKDIR /app

COPY --from=builder /build/pose-debug-server/.build/release/Run /app/Run

EXPOSE 8000

ENTRYPOINT ["./Run"]
