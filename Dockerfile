FROM node:24.22.3-bookworm-slim@sha256:873f586f3794f52281bd039bf02c048a0be08fde619338f9941bad1eb6b34530 AS build
ENV COREPACK_DEFAULT_TO_LATEST=0
WORKDIR /workspace
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml biome.json ./
COPY apps/web/package.json apps/web/package.json
COPY apps/web-e2e/package.json apps/web-e2e/package.json
RUN corepack enable && pnpm install --frozen-lockfile
COPY apps/web apps/web
COPY contracts contracts
COPY tools/release/handoff.mjs tools/release/handoff.mjs
RUN pnpm check:browser-client && pnpm build \
    && node tools/release/handoff.mjs contracts > /tmp/browser-contracts.json

FROM nginx:1.30.7-alpine-slim@sha256:8c950211a641ec5b23f265450517001f6bcca533666120ebe36cb4cff3d00a55
ARG SOURCE_REVISION
ARG RELEASE_TAG
LABEL org.opencontainers.image.source="https://github.com/stanimirivanov/edge-agent-ui" \
      org.opencontainers.image.revision=$SOURCE_REVISION \
      org.opencontainers.image.version=$RELEASE_TAG
COPY packaging/nginx.conf /etc/nginx/nginx.conf
COPY --from=build /workspace/apps/web/dist /srv/edge-agent-ui
COPY --from=build /tmp/browser-contracts.json /usr/share/edge-agent-ui/browser-contracts.json
USER 10001:10001
EXPOSE 8080
STOPSIGNAL SIGQUIT
ENTRYPOINT ["nginx", "-g", "daemon off;"]
