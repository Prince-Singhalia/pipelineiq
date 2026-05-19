FROM node:20-alpine AS base
WORKDIR /app
COPY package*.json ./

FROM base AS development
RUN npm install
COPY src/ ./src/
CMD ["npm", "run", "dev"]

FROM base AS production
RUN apk add --no-cache wget
RUN npm install --omit=dev
COPY src/ ./src/
RUN addgroup -S app && adduser -S app -G app
USER app
EXPOSE 4000
HEALTHCHECK --interval=30s --timeout=5s CMD wget -qO- http://localhost:4000/health || exit 1
CMD ["node", "src/index.js"]
