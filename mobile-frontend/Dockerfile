FROM node:20-alpine AS build

WORKDIR /app

COPY package.json package-lock.json* ./
RUN npm ci

COPY . .
RUN npm run build

FROM nginx:1.27-alpine

# Install debugging tools
RUN apk add --no-cache vim curl

COPY nginx.conf /etc/nginx/nginx.conf
COPY --from=build /app/dist /usr/share/nginx/html/joinai/vibe-coding/quick-insight

EXPOSE 8090

CMD ["nginx", "-g", "daemon off;"]
