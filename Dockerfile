FROM node:20-slim

# python3/make/g++ garantem fallback de compilação nativa para better-sqlite3
# caso não haja binário pré-compilado para a arquitetura do host.
RUN apt-get update -y \
  && apt-get install -y --no-install-recommends python3 make g++ \
  && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY package*.json ./
RUN npm ci --omit=dev

COPY src ./src
COPY public ./public

RUN mkdir -p data

ENV NODE_ENV=production
EXPOSE 3000

CMD ["node", "src/server.js"]
