FROM node:22-alpine

# Install dependencies for sqlite3, sharp, etc.
RUN apk add --no-cache python3 make g++ libc6-compat

WORKDIR /app/backend

# Copy backend
COPY backend/package*.json ./
RUN npm ci --only=production 2>/dev/null || npm install --production=false

COPY backend/ ./

# Install frontend
WORKDIR /app/frontend
COPY frontend/package*.json ./
RUN npm ci --only=production 2>/dev/null || npm install --production=false

COPY frontend/ ./

# Build frontend
RUN npm run build

# Go back to backend
WORKDIR /app/backend

EXPOSE 3000
ENV NODE_ENV=production
ENV PORT=3000
ENV DATABASE_PATH=/app/data/bookme.db

# Create data directory
RUN mkdir -p /app/data

CMD ["node", "server.js"]
