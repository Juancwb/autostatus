#!/bin/sh
# Carrega os dados de demonstração (idempotente: só cria se ainda não existir).
php /var/www/html/artisan db:seed --force --no-interaction
