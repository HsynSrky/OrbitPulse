# Multi-stage Dockerfile for React/Vite Frontend
# ──── Build Stage ────
FROM node:20-alpine AS build
WORKDIR /app

# Bağımlılıkları kopyala ve yükle (önbellek katmanı)
COPY package.json package-lock.json ./
RUN npm ci --prefer-offline

# Kaynak kodu kopyala ve build al
COPY . .
RUN npm run build

# ──── Production Stage — Nginx ────
FROM nginx:1.25-alpine AS production
WORKDIR /usr/share/nginx/html

# Varsayılan nginx konfigürasyonunu kaldır
RUN rm /etc/nginx/conf.d/default.conf

# Özel nginx konfigürasyonu
COPY nginx.conf /etc/nginx/conf.d/astronexus.conf

# Build çıktısını kopyala
COPY --from=build /app/dist .

EXPOSE 80

# Nginx foreground modunda başlat
CMD ["nginx", "-g", "daemon off;"]
