# EmDash Deployment for JurisDATA

## Overview

EmDash CMS deployed alongside WordPress stack. Frontend serving at http://localhost:4321.
Admin setup requires passkey registration via browser.

## Stack

| Container | Image | Port |
|-----------|-------|------|
| jurisdata-emdash-1 | jurisdata-emdash:latest | 4321 |
| jurisdata-nginx-1 | nginx:alpine | 80/443 |
| jurisdata-wordpress-1 | wordpress:6.7-fpm-alpine | 9000 |
| jurisdata-mariadb-1 | mariadb:10.11 | 3306 |

## DNS

Add A record: `emdash.jurisdata.me` -> `89.167.37.177`

## SSL (expand existing cert)

```bash
cd /opt/jurisdata
docker compose run --rm certbot certonly --expand \
  -d jurisdata.me -d www.jurisdata.me -d emdash.jurisdata.me
docker exec jurisdata-nginx-1 nginx -s reload
```

## Admin Setup

1. Visit `https://emdash.jurisdata.me/_emdash/admin/setup`
2. Complete passkey (WebAuthn) registration
3. Admin panel accessible at `/_emdash/admin`

## WordPress Migration

```bash
docker exec -w /app jurisdata-emdash-1 npm install mysql2
docker exec -w /app jurisdata-emdash-1 \
  node scripts/wp-to-emdash.js \
  --db-host mariadb --db-user wpuser \
  --db-password "$WORDPRESS_DB_PASSWORD" \
  --db-name wordpress --prefix wp96_ \
  --output /app/migration-output.json
docker exec -w /app jurisdata-emdash-1 \
  npx emdash content import /app/migration-output.json
```

## Rebuild

```bash
cd /opt/jurisdata
docker compose build emdash
docker compose up -d emdash
```
