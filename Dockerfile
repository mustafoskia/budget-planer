# 1) Build-Stage
FROM golang:1.22 AS build

WORKDIR /app

# Go-Module laden
COPY go.mod go.sum ./
RUN go mod download

# Quellcode kopieren und bauen
COPY . .
RUN go build -o budget-planer

# 2) Runtime-Stage
FROM debian:bookworm-slim

WORKDIR /app

# Binary kopieren
COPY --from=build /app/budget-planer .

# Optionale Start-Datei (falls du eine initiale budget.json beilegen willst):
# COPY --from=build /app/budget.json ./budget.json

EXPOSE 8080
CMD ["./budget-planer"]
