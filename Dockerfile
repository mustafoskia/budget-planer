# --- Dockerfile (Backend: Go + Multi-Stage Build) ---
# Build-Stage mit passender Go-Version zu deiner go.mod
FROM golang:1.24.2 AS build

WORKDIR /app

# Optional, aber hilfreich falls du toolchain directives nutzt:
ENV GOTOOLCHAIN=auto

# Go-Module laden
COPY go.mod go.sum ./
RUN go mod download

# Quellcode kopieren und bauen
COPY . .
RUN go build -o budget-planer

# Runtime-Stage
FROM debian:bookworm-slim
WORKDIR /app

COPY --from=build /app/budget-planer .

EXPOSE 8080
CMD ["./budget-planer"]
