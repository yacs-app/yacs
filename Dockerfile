FROM node:26-slim AS base
RUN npm install --global corepack@latest && corepack enable
WORKDIR /app
COPY package.json yarn.lock .yarnrc.yml ./
COPY app/package.json app/
COPY api/package.json api/
COPY packages/dto/package.json packages/dto/
COPY packages/webshare/package.json packages/webshare/

FROM base AS build
RUN yarn install --immutable
COPY turbo.json ./
COPY public public
COPY packages packages
COPY app app
COPY api api
COPY .env.production app/.env.production
RUN yarn build

FROM base AS runtime
ENV NODE_ENV=production \
    PORT=3000
RUN yarn workspaces focus api --production \
    && yarn cache clean --all \
    && rm -rf .yarn/cache .yarn/install-state.gz /root/.cache /root/.yarn
COPY --from=build /app/packages/dto/lib packages/dto/lib
COPY --from=build /app/api/dist api/dist
COPY --from=build /app/app/dist app/dist
RUN mkdir -p media/thumb && chown -R node:node media
USER node
WORKDIR /app/api
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s \
    CMD node -e "fetch('http://127.0.0.1:' + process.env.PORT + '/api/health').then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))"
CMD ["node", "--import=./dist/loaders.js", "./dist/index.js"]
