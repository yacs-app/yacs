FROM node:lts-alpine

WORKDIR /app
COPY package.json .
COPY yarn.lock .
COPY api/package.json ./api/package.json
COPY app/package.json ./app/package.json
COPY packages/dto/package.json ./packages/dto/package.json
COPY packages/ui/package.json ./packages/ui/package.json
COPY packages/webshare/package.json ./packages/webshare/package.json
COPY packages/hooks/package.json ./packages/hooks/package.json
RUN yarn
COPY . .
RUN yarn build
CMD ["node", "api"]
