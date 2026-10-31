# syntax=docker/dockerfile:1
FROM node:26-alpine AS base
RUN npm install --global corepack@latest && corepack enable
ENV YARN_CACHE_FOLDER=/yarn-cache
WORKDIR /app
COPY package.json yarn.lock .yarnrc.yml ./
COPY app/package.json app/
COPY api/package.json api/
COPY packages/dto/package.json packages/dto/
COPY packages/webshare/package.json packages/webshare/
COPY packages/utils/package.json packages/utils/

FROM base AS build
RUN --mount=type=cache,id=yarn,target=/yarn-cache,sharing=locked \
    yarn install --immutable
COPY turbo.json ./
COPY public public
COPY packages packages
COPY app app
COPY api api
RUN yarn build

FROM base AS deps
RUN --mount=type=cache,id=yarn,target=/yarn-cache,sharing=locked \
    yarn workspaces focus api --production \
    && rm -rf .yarn .yarnrc.yml yarn.lock

FROM node:26-alpine AS runtime
ENV NODE_ENV=production \
    PORT=3000
WORKDIR /app
RUN chown node:node /app \
    && rm -rf /usr/local/lib/node_modules/npm /usr/local/bin/npm /usr/local/bin/npx
COPY --from=deps /app ./
COPY --from=build /app/packages/dto/lib packages/dto/lib
COPY --from=build /app/packages/utils/lib packages/utils/lib
COPY --from=build /app/api/dist api/dist
COPY --from=build /app/app/dist app/dist
USER node
WORKDIR /app/api
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s \
    CMD wget -qO /dev/null "http://127.0.0.1:$PORT/api/health" || exit 1
CMD ["node", "--import=./dist/loaders.js", "./dist/index.js"]
