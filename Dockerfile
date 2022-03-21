FROM node:lts-alpine

WORKDIR /app
COPY package.json .
COPY yarn.lock .
COPY . .
RUN yarn
RUN yarn build
CMD ["node", "api"]
