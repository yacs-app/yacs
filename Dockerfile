FROM node:14

WORKDIR /app
COPY package.json ./
COPY yarn.lock ./

RUN yarn
COPY . .
RUN yarn link:deps
RUN yarn build:server
RUN yarn build:app
EXPOSE 4337
EXPOSE 4000
CMD ["node", "dist"]
