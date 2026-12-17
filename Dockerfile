# Stage 1: Build the app
FROM node:20-alpine AS builder

WORKDIR /app

# Install dependencies
# Pin pnpm for reproducible builds. pnpm 12 supports Node >=18 (pnpm 11 needs
# Node >=22.13, so it can't run on node:20). pnpm-workspace.yaml explicitly allows
# the install scripts required by Clerk, SWC, core-js, and esbuild (otherwise the
# install fails with ERR_PNPM_IGNORED_BUILDS).
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN npm install -g pnpm@12.30.0 \
    && pnpm install --no-frozen-lockfile

# Copy the rest of the code
COPY . .

# Build the app
RUN pnpm run build

# Stage 2: Serve with nginx
FROM nginx:alpine

# Copy built assets from builder
COPY --from=builder /app/dist /usr/share/nginx/html

# Copy custom nginx config (optional, see below)
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 3000

CMD ["nginx", "-g", "daemon off;"]