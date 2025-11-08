# Production-ready multi-stage build for XAM API
FROM oven/bun:1.1.40-alpine AS base

# Install dependencies for native packages
RUN apk add --no-cache \
    git \
    python3 \
    make \
    g++ \
    libc6-compat \
    curl

WORKDIR /app

# Install dependencies stage - separate layer for package.json caching
FROM base AS deps
COPY package.json bun.lock* ./
RUN bun install

# Prisma generation stage - separate layer for prisma folder caching
FROM deps AS prisma-gen
COPY prisma ./prisma
RUN bunx prisma generate

# Build stage - copy source code last to maximize cache hits
FROM prisma-gen AS builder

ARG CACHE_BUST=unknown
ENV CACHE_BUST=$CACHE_BUST
RUN echo "Cache bust: $CACHE_BUST"

# Copy source code
COPY src ./src
COPY docker-entrypoint.sh ./

# Verify Prisma client generation
RUN ls -la node_modules/.prisma/client/ || echo "Warning: Prisma client not found"

# Production stage
FROM base AS runner
WORKDIR /app

# Create non-root user
RUN addgroup --system --gid 1001 nodejs && \
    adduser --system --uid 1001 node

# Copy only production dependencies and generated files
COPY --from=builder --chown=node:nodejs /app/node_modules ./node_modules
COPY --from=builder --chown=node:nodejs /app/src ./src
COPY --from=builder --chown=node:nodejs /app/prisma ./prisma
COPY --from=builder --chown=node:nodejs /app/docker-entrypoint.sh ./docker-entrypoint.sh
COPY --chown=node:nodejs package.json ./

# Make entrypoint executable and create logs directory
RUN chmod +x /app/docker-entrypoint.sh && \
    mkdir -p /app/logs /app/uploads && \
    chown -R node:nodejs /app/logs /app/uploads

# Verify Prisma client in production stage
RUN ls -la node_modules/.prisma/client/ || echo "Warning: Prisma client not found in production stage"

# Set environment
ENV NODE_ENV=production
ENV PORT=3000

# Expose port
EXPOSE 3000

# Switch to non-root user
USER node

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
    CMD curl -f http://localhost:3000/health || exit 1

# Start application via entrypoint
ENTRYPOINT ["/app/docker-entrypoint.sh"]
CMD ["bun", "run", "src/index.js"]