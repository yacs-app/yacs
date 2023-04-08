FROM node:lts

WORKDIR /app

COPY package.json yarn.lock ./
COPY api/package.json ./api/package.json
COPY app/package.json ./app/package.json
COPY packages/dto/package.json ./packages/dto/package.json
COPY packages/ui/package.json ./packages/ui/package.json
COPY packages/webshare/package.json ./packages/webshare/package.json
COPY packages/hooks/package.json ./packages/hooks/package.json
RUN --mount=type=cache,target=/root/.yarn YARN_CACHE_FOLDER=/root/.yarn yarn --frozen-lockfile
COPY . .
COPY .env.production .env
RUN --mount=type=cache,target=/app/node_modules/.cache yarn build
CMD ["node", "api"]
