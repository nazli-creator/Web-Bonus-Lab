FROM node:24.15.0-alpine

ENV NODE_ENV=production
WORKDIR /app

# Dependency files first so this layer is cached until they change
COPY package.json package-lock.json ./
RUN npm ci --omit=dev

COPY . .

# Run as the unprivileged user that ships with the node image
USER node

EXPOSE 3000
CMD ["node", "server.js"]
