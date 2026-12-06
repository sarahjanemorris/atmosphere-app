# Tap, which follows accounts on the network and posts their statuses to the
# app's webhook. Railway builds this for the "tap" service
# (RAILWAY_DOCKERFILE_PATH=tap/Dockerfile).
FROM golang:1.24-bookworm AS build
ENV GOTOOLCHAIN=auto
# Pinned to the version tested with this app. Update deliberately.
RUN go install github.com/bluesky-social/indigo/cmd/tap@v0.0.0-20261204211442-b198a45c3726

FROM debian:bookworm-slim
RUN apt-get update \
  && apt-get install -y --no-install-recommends ca-certificates \
  && rm -rf /var/lib/apt/lists/*
COPY --from=build /go/bin/tap /usr/local/bin/tap
RUN mkdir -p /data
# Set TAP_WEBHOOK_URL and TAP_ADMIN_PASSWORD in Railway.
ENV TAP_DATABASE_URL=sqlite:///data/tap.db \
    TAP_BIND=:2480 \
    TAP_COLLECTION_FILTERS=xyz.statusphere.status
EXPOSE 2480
CMD ["tap", "run"]
