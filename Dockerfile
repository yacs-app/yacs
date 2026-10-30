FROM node:26-alpine AS base
RUN npm install --global corepack@latest && corepack enable
WORKDIR /app
COPY package.json yarn.lock .yarnrc.yml ./
COPY app/package.json app/
COPY api/package.json api/
COPY packages/dto/package.json packages/dto/
COPY packages/webshare/package.json packages/webshare/
COPY packages/utils/package.json packages/utils/

FROM base AS build
RUN yarn install --immutable
COPY turbo.json ./
COPY public public
COPY packages packages
COPY app app
COPY api api
RUN yarn build

FROM base AS deps
RUN yarn workspaces focus api --production \
    && rm -rf .yarn .yarnrc.yml yarn.lock

FROM alpine:3.22 AS runtime
RUN apk add --no-cache libstdc++ libatomic \
    && addgroup -S -g 1000 node \
    && adduser -S -u 1000 -G node -h /app node
COPY --from=base /usr/local/bin/node /usr/local/bin/node
ENV NODE_ENV=production \
    PORT=3000
WORKDIR /app
COPY --from=deps /app ./
COPY --from=build /app/packages/dto/lib packages/dto/lib
COPY --from=build /app/packages/utils/lib packages/utils/lib
COPY --from=build /app/api/dist api/dist
COPY --from=build /app/app/dist app/dist
RUN mkdir -p media/thumb && chown -R node:node media
USER node
WORKDIR /app/api
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s \
    CMD node -e "fetch('http://127.0.0.1:' + process.env.PORT + '/api/health').then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))"
CMD ["node", "--import=./dist/loaders.js", "./dist/index.js"]
