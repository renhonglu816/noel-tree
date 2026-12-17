FROM node:24-bookworm-slim AS build
WORKDIR /src
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:24-bookworm-slim
WORKDIR /app
COPY --from=build /src/dist ./dist
COPY api.mjs server.mjs ./
ENV PORT=4181 HOST=0.0.0.0 GIFT_DIR=/data
RUN mkdir /data && chown node:node /data
USER node
VOLUME /data
EXPOSE 4181
CMD ["node","server.mjs"]
