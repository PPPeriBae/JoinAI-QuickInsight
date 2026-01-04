# Build Stage
FROM node:20-alpine AS build-stage

WORKDIR /app

# Install dependencies (utilizing cache)
COPY package.json package-lock.json* ./
RUN npm install

# Copy source code
COPY . .

# Build for production
RUN npm run build

# Production Stage
FROM nginx:stable-alpine AS production-stage

# Install common debugging tools
RUN apk add --no-cache vim curl bash

# Remove default nginx static assets
RUN rm -rf /usr/share/nginx/html/*

# Create the nested directory structure to match base URL
# vite.config.ts base: /joinai/vibe-coding/quick-insight
RUN mkdir -p /usr/share/nginx/html/joinai/vibe-coding/quick-insight

# Copy built assets from build-stage to the nested directory
COPY --from=build-stage /app/dist /usr/share/nginx/html/joinai/vibe-coding/quick-insight

# Copy custom nginx configuration
COPY nginx.conf /etc/nginx/nginx.conf

# Expose port 8090
EXPOSE 8090

# Start Nginx
CMD ["nginx", "-g", "daemon off;"]
