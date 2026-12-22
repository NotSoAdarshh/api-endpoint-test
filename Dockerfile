FROM node:22-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY . .
ENV TRUST_PROXY=1
USER node
CMD ["node", "server.js"]
