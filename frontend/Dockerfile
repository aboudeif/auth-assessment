FROM node:24.23.0-bookworm-slim AS build

WORKDIR /workspace

COPY package.json package-lock.json ./
COPY backend/package.json ./backend/package.json
COPY frontend/package.json ./frontend/package.json
RUN npm ci

COPY tsconfig.base.json ./tsconfig.base.json
COPY frontend ./frontend
COPY test-fixtures ./test-fixtures
RUN npm run build --workspace=@auth-assessment/frontend

FROM nginx:stable-alpine AS runtime
COPY frontend/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /workspace/frontend/dist /usr/share/nginx/html

EXPOSE 80
