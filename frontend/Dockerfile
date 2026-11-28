# Stage 1: build the static site
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
# Optional login/database values. Empty is fine: the app still starts and scheme discovery works.
ARG VITE_SUPABASE_URL="https://hnzmxtbwxrmgmqirmyan.supabase.co"
ARG VITE_SUPABASE_ANON_KEY="sb_publishable_R-jYfdgYRkKtsgL7P3msAg_aDoAda-M"
ENV VITE_SUPABASE_URL=$VITE_SUPABASE_URL VITE_SUPABASE_ANON_KEY=$VITE_SUPABASE_ANON_KEY
RUN npm run build

# Stage 2: serve it and forward /api to the backend container
FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
