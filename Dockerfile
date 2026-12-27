FROM node:24-slim AS build
WORKDIR /app
RUN corepack enable
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .npmrc ./
RUN pnpm install --frozen-lockfile --ignore-scripts
COPY . .
RUN pnpm build && pnpm prune --prod --ignore-scripts

FROM node:24-slim
WORKDIR /app
ENV NODE_ENV=production DATABASE_FILE=/data/vagantes.db
COPY --from=build /app/node_modules node_modules
COPY --from=build /app/build build
# The commands of the instance run from the source.
COPY --from=build /app/package.json ./
COPY --from=build /app/scripts scripts
COPY --from=build /app/src src
RUN mkdir /data && chown node:node /data
USER node
VOLUME /data
EXPOSE 3000
CMD ["node", "build"]
