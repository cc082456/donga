FROM node:25-alpine

WORKDIR /app
ENV NODE_ENV=production

COPY package.json ./
COPY src/ ./src/

USER node
ENTRYPOINT ["node", "/app/src/cli.js"]
