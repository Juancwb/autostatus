# ---------------------------------------------------------------
# AutoStatus - imagem de produção (front-end + back-end juntos)
#   1) compila o React (Vite)
#   2) instala as dependências PHP sem pacotes de desenvolvimento
#   3) Nginx + PHP-FPM servindo o Laravel; o build do React vai em public/
# ---------------------------------------------------------------
FROM node:20-alpine AS frontend
WORKDIR /app
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

FROM composer:2.8 AS vendor
WORKDIR /app
COPY backend/composer.json backend/composer.lock ./
RUN composer install --no-dev --no-scripts --no-interaction --prefer-dist --ignore-platform-reqs

FROM serversideup/php:8.3-fpm-nginx
ENV PHP_OPCACHE_ENABLE=1 \
    AUTORUN_ENABLED=true \
    AUTORUN_LARAVEL_MIGRATION=true \
    APP_ENV=production \
    APP_DEBUG=false \
    LOG_CHANNEL=stderr \
    SESSION_DRIVER=database \
    CACHE_STORE=database \
    QUEUE_CONNECTION=sync \
    SESSION_SECURE_COOKIE=true

WORKDIR /var/www/html
COPY --chown=www-data:www-data backend/ ./
COPY --chown=www-data:www-data --from=vendor /app/vendor ./vendor
COPY --chown=www-data:www-data --from=frontend /app/dist/ ./public/

USER root
COPY --chmod=755 docker/production/60-seed.sh /etc/entrypoint.d/60-seed.sh
RUN rm -f .env && php artisan package:discover --ansi
USER www-data
