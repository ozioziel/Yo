
# ETAPA 1: Compilar React + Phaser
FROM node:22-alpine AS build

WORKDIR /app

COPY package.json package-lock.json ./

RUN npm ci

COPY . .

RUN npm run build

# ETAPA 2: Servir el frontend
FROM nginx:stable-alpine

COPY nginx.conf /etc/nginx/conf.d/default.conf

# Un error en nginx.conf detiene el build aqui, antes de llegar al servidor
RUN nginx -t

COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80
