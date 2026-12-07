# Build with the same Node major/minor version pinned by the repository.
FROM node:24.23.0-bookworm-slim AS build

WORKDIR /workspace

# argon2 may need a native build when a matching prebuilt binary is unavailable.
RUN apt-get update \
    && apt-get install -y --no-install-recommends python3 make g++ \
    && rm -rf /var/lib/apt/lists/*

COPY package.json package-lock.json ./
COPY backend/package.json ./backend/package.json
COPY frontend/package.json ./frontend/package.json
RUN npm ci

COPY tsconfig.base.json ./tsconfig.base.json
COPY backend ./backend
RUN npm run build --workspace=@auth-assessment/backend
RUN npm prune --omit=dev

FROM node:24.23.0-bookworm-slim AS runtime

# libstdc++ is required by native Node addons such as argon2.
RUN apt-get update \
    && apt-get install -y --no-install-recommends libstdc++6 \
    && rm -rf /var/lib/apt/lists/*

ENV NODE_ENV=development \
    PORT=3000

WORKDIR /workspace
COPY --from=build --chown=node:node /workspace/node_modules ./node_modules
COPY --from=build --chown=node:node /workspace/backend/package.json ./backend/package.json
COPY --from=build --chown=node:node /workspace/backend/dist ./backend/dist

USER node
WORKDIR /workspace/backend
EXPOSE 3000
CMD ["node", "dist/main.js"]
