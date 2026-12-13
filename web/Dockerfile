FROM node:22-alpine AS builder
WORKDIR /repo
COPY package.json ./
COPY packages ./packages
COPY web ./web
RUN npm install --workspace=web
RUN npm --workspace=web run build

FROM nginx:alpine
COPY --from=builder /repo/web/dist /usr/share/nginx/html
COPY web/nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
