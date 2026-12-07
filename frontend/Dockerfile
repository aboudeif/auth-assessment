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

FROM nginx:1.29-alpine AS runtime

# The frontend is served by the single Nginx configuration in
# deploy/nginx/default.conf: same-origin /api/ proxy, SPA security headers,
# and the /healthz endpoint. It listens on the unprivileged port 8080 so
# the image can run as the non-root nginx user.
COPY deploy/nginx/default.conf /etc/nginx/conf.d/default.conf
COPY --from=build /workspace/frontend/dist /usr/share/nginx/html

# Nginx creates its proxy/client temp directories under /var/cache/nginx at
# runtime; the nginx user must own that directory.
RUN chown -R nginx:nginx /var/cache/nginx

# The image's /etc/nginx/nginx.conf already sets `pid /var/run/nginx.pid;`.
# The -g flag in CMD would add a second pid directive, which nginx rejects
# ("pid" directive is duplicate, emerg, container exits). Drop the image's
# pid line; the pid lives in /tmp instead (see CMD).
RUN sed -i '/^[[:space:]]*pid[[:space:]]/d' /etc/nginx/nginx.conf

USER nginx

EXPOSE 8080

# The default pid path (/var/run/nginx.pid) is not writable by a non-root
# user, so keep the pid in /tmp instead.
CMD ["nginx", "-g", "pid /tmp/nginx.pid; daemon off;"]
