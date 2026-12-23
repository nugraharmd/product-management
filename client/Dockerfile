# syntax=docker/dockerfile:1
# Build stage
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json* ./
# No lockfile yet on a fresh scaffold; once `npm install` has been run
# locally this can be tightened to `npm ci`.
RUN npm install
COPY . .
# Vite env vars are baked in at build time. The browser calls this URL,
# so it must be reachable from the host (not the Docker network DNS name).
ARG VITE_API_BASE_URL=http://localhost:8080/api
ENV VITE_API_BASE_URL=$VITE_API_BASE_URL
RUN npm run build

# Serve stage
FROM nginx:alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
