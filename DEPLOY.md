# Deploy en Homelab

Stack: Gitea + Drone CI + Docker Registry + Traefik en `192.168.0.104`.

## Checklist para un repo nuevo

### 1. Crear repo en Gitea

```bash
curl -s -X POST \
  -H "Authorization: token $GITEA_TOKEN" \
  -H "Content-Type: application/json" \
  http://192.168.0.103:3000/api/v1/user/repos \
  -d '{"name":"<repo-name>","private":false,"auto_init":false}'
```

### 2. Agregar remote y hacer push inicial

```bash
git remote add gitea http://192.168.0.103:3000/maaya/<repo-name>.git
git push gitea --all
git push gitea --tags
```

### 3. Agregar `.drone.yml`

Ver plantilla abajo. Ajustar `<repo-name>` y `<hostname>.lab`.

### 4. Activar repo en Drone CI

```bash
# Sincronizar repos desde Gitea
curl -s -X POST \
  -H "Authorization: Bearer $DRONE_TOKEN" \
  https://drone.lab/api/user/repos?flush=true

# Activar
curl -s -X POST \
  -H "Authorization: Bearer $DRONE_TOKEN" \
  https://drone.lab/api/repos/maaya/<repo-name>
```

### 5. Registrar secret SSH en Drone

Solo necesario la primera vez por repo. La clave está en `~/.ssh/drone_id`.

```bash
curl -s -X POST \
  -H "Authorization: Bearer $DRONE_TOKEN" \
  -H "Content-Type: application/json" \
  https://drone.lab/api/repos/maaya/<repo-name>/secrets \
  -d "{\"name\":\"ssh_key\",\"data\":$(python3 -c "import json; print(json.dumps(open('/Users/maaya/.ssh/drone_id').read()))"),\"pull_request\":false}"
```

### 6. Agregar hostname en `/etc/hosts` del Mac

```bash
echo "192.168.0.104  <hostname>.lab" | sudo tee -a /etc/hosts
```

Hostnames existentes: `timers.lab ferias.lab cine.lab music.lab goforge.lab typing.lab`

### 7. Disparar primer build

```bash
curl -s -X POST \
  -H "Authorization: Bearer $DRONE_TOKEN" \
  https://drone.lab/api/repos/maaya/<repo-name>/builds \
  -H "Content-Type: application/json" \
  -d '{"branch":"main"}'
```

---

## Plantilla `.drone.yml` (app Vite/Node → nginx)

```yaml
---
kind: pipeline
type: docker
name: test

trigger:
  event:
    - push
    - pull_request

steps:
  - name: unit-tests
    image: node:20-alpine
    commands:
      - npm ci --prefer-offline
      - npm test

---
kind: pipeline
type: docker
name: deploy-<repo-name>

trigger:
  branch:
    - main
  event:
    - push
    - custom

steps:
  - name: build-and-push
    image: plugins/docker
    settings:
      repo: 192.168.0.103:5000/maaya/<repo-name>
      registry: 192.168.0.103:5000
      insecure: true
      tags:
        - latest
        - ${DRONE_COMMIT_SHA:0:8}

  - name: deploy
    image: appleboy/drone-ssh
    settings:
      host: 192.168.0.104
      username: maaya
      key:
        from_secret: ssh_key
      script:
        - docker pull 192.168.0.103:5000/maaya/<repo-name>:latest
        - docker stop <repo-name> || true
        - docker rm <repo-name> || true
        - docker run -d --name <repo-name>
            --network traefik-net
            --restart unless-stopped
            --label "traefik.enable=true"
            --label "traefik.http.routers.<hostname>.rule=Host(\`<hostname>.lab\`)"
            --label "traefik.http.routers.<hostname>.entrypoints=websecure"
            --label "traefik.http.routers.<hostname>.tls=true"
            --label "traefik.http.services.<hostname>.loadbalancer.server.port=80"
            192.168.0.103:5000/maaya/<repo-name>:latest
    depends_on:
      - build-and-push
```

## Plantilla `Dockerfile` (Vite → nginx)

```dockerfile
FROM node:20-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --prefer-offline
COPY . .
RUN npm run build

FROM nginx:alpine
COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
```

## Plantilla `nginx.conf`

```nginx
server {
    listen 80;
    server_name _;
    root /usr/share/nginx/html;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
        add_header Cache-Control "no-store";
    }

    location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|woff2?)$ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }
}
```

---

## Variables de entorno necesarias

| Variable | Valor | Dónde obtenerla |
|----------|-------|-----------------|
| `GITEA_TOKEN` | token personal | `https://gitea.lab/user/settings/applications` |
| `DRONE_TOKEN` | token personal | `https://drone.lab/account` |

## Infraestructura

| Servicio | URL | IP:Puerto |
|----------|-----|-----------|
| Gitea | `https://gitea.lab` | `192.168.0.103:3000` |
| Drone CI | `https://drone.lab` | `192.168.0.103:8080` |
| Docker Registry | `https://registry.lab` | `192.168.0.103:5000` |
| Servidor apps | — | `192.168.0.104` |
| Traefik dashboard | — | `192.168.0.104:8080` |
