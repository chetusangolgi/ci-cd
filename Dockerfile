FROM node:22-alpine
ARG APP_VERSION=dev
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY src ./src
ENV NODE_ENV=production PORT=3000 APP_VERSION=$APP_VERSION
EXPOSE 3000
USER node
CMD ["node", "src/server.js"]
