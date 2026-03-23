FROM node:18-alpine
WORKDIR /app
RUN apk add sqlite
COPY package*.json ./
RUN npm ci --production
COPY . .
EXPOSE 3000
CMD ["node", "backend/server.js"]
