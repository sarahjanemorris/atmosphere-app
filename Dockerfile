# The Next.js app. Railway builds this for the "app" service.
FROM node:22-bookworm-slim AS build
RUN corepack enable && corepack prepare pnpm@10.28.0 --activate
WORKDIR /app
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
RUN pnpm build

FROM node:22-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    DATABASE_PATH=/data/app.db
COPY --from=build /app ./
RUN mkdir -p /data
EXPOSE 3000
# next start listens on $PORT, which Railway sets.
CMD ["node_modules/.bin/next", "start"]
