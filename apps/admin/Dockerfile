# Build stage
FROM node:22-alpine AS base

# Pin pnpm — pnpm@latest started resolving to pnpm 11 which needs Node 22's
# node:sqlite builtin. Pinning here avoids surprise breakage on rebuilds.
RUN corepack enable && corepack prepare pnpm@9.15.0 --activate

# Install dependencies
FROM base AS deps
WORKDIR /app

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/admin/package.json ./apps/admin/
COPY packages/shared/package.json ./packages/shared/

RUN pnpm install --frozen-lockfile

# Build
FROM base AS builder
WORKDIR /app

COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/apps/admin/node_modules ./apps/admin/node_modules
COPY --from=deps /app/packages/shared/node_modules ./packages/shared/node_modules
COPY . .

# Vite inlines env at BUILD time (unlike Next.js, which reads it at runtime),
# so these must be set here — setting them on the running container does
# nothing, the values are already baked into the bundle.
ARG VITE_API_URL
ARG VITE_THEME
ENV VITE_API_URL=$VITE_API_URL
ENV VITE_THEME=$VITE_THEME

RUN pnpm --filter admin build

# Run — nginx serves the built SPA. No Node in the runtime image.
FROM nginx:1.27-alpine AS runner

COPY --from=builder /app/apps/admin/dist /usr/share/nginx/html
COPY apps/admin/nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 3000

CMD ["nginx", "-g", "daemon off;"]
