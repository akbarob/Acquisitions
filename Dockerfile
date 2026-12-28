FROM node:24-bookworm-slim AS development

WORKDIR /app
RUN chown node:node /app
USER node

COPY --chown=node:node package.json package-lock.json ./
RUN npm ci
COPY --chown=node:node . .

ENV NODE_ENV=development
EXPOSE 8080
CMD ["npm", "run", "dev"]

FROM node:24-bookworm-slim AS production

WORKDIR /app
RUN chown node:node /app
USER node

COPY --chown=node:node package.json package-lock.json ./
RUN npm ci --omit=dev
COPY --chown=node:node database.js ./
COPY --chown=node:node src ./src

ENV NODE_ENV=production
EXPOSE 8080
CMD ["npm", "start"]
