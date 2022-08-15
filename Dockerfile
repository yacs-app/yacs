FROM node:lts

WORKDIR /app
ENV YARN_CACHE_FOLDER=/root/.cache/yarn
COPY package.json .
COPY yarn.lock .
COPY api/package.json ./api/package.json
COPY app/package.json ./app/package.json
COPY packages/dto/package.json ./packages/dto/package.json
COPY packages/ui/package.json ./packages/ui/package.json
COPY packages/webshare/package.json ./packages/webshare/package.json
COPY packages/hooks/package.json ./packages/hooks/package.json
RUN --mount=type=cache,target=/root/.cache/yarn yarn 
COPY . .
RUN --mount=type=cache,target=node_modules/.cache yarn build 
CMD ["node", "api"]
