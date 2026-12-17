FROM node:22-alpine
WORKDIR /app
COPY . .
RUN corepack enable && pnpm install --no-frozen-lockfile && pnpm --filter @studio/unified-hub build
ENV NODE_ENV=production PORT=8787
EXPOSE 8787
CMD ["node","apps/unified-hub/dist/index.js"]
