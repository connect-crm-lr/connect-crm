# Imagem do front-end do Connect CRM: o Node compila o React e o Nginx serve o resultado.
# Build em duas etapas: a imagem final não leva o Node, o npm nem o código-fonte.
#
# Construir (na pasta frontend/):
#   docker build --build-arg VITE_API_URL=http://localhost:8180 -t connect-crm-frontend .
# O VITE_API_URL é gravado no código na hora do build: mudou o endereço da API, construa de novo.
# Uso completo, com banco e API: docs/docker-compose.md.

# ---------- 1) Build ----------
FROM node:24-alpine AS build
WORKDIR /app

# Dependências primeiro: enquanto o package-lock.json não muda, o Docker reaproveita esta camada.
COPY package.json package-lock.json ./
RUN npm ci

COPY . .

# Endereço da API que o NAVEGADOR vai chamar (não o de dentro da rede do Docker).
ARG VITE_API_URL
ENV VITE_API_URL=$VITE_API_URL
RUN npm run build

# ---------- 2) Execução ----------
FROM nginx:1.28-alpine

# Rotas do React Router: qualquer caminho devolve o index.html (ver nginx.conf).
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80
