# Multi-stage build for EmDash CMS

# ---- deps stage ----
FROM node:22-slim AS deps
WORKDIR /app

RUN apt-get update && apt-get install -y --no-install-recommends \
    python3 \
    make \
    g++ \
    && rm -rf /var/lib/apt/lists/*

COPY package.json package-lock.json ./
COPY seed/ seed/
COPY emdash-env.d.ts ./
COPY tsconfig.json ./

RUN npm ci

# ---- build stage ----
FROM node:22-slim AS build
WORKDIR /app

RUN apt-get update && apt-get install -y --no-install-recommends \
    python3 \
    make \
    g++ \
    && rm -rf /var/lib/apt/lists/*

COPY --from=deps /app/node_modules ./node_modules
COPY . .

RUN npx astro build

# ---- runtime stage ----
FROM node:22-slim AS runtime
WORKDIR /app

RUN mkdir -p /app/data /app/uploads

COPY --from=build /app/dist ./dist
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/package.json ./
COPY --from=build /app/seed ./seed
COPY --from=build /app/.emdash ./.emdash

ENV HOST=0.0.0.0
ENV PORT=4321
ENV NODE_ENV=production

EXPOSE 4321

CMD ["node", "./dist/server/entry.mjs"]
