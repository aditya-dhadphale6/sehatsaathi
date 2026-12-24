FROM node:20-alpine
WORKDIR /app
COPY package.json server.js ./
COPY public ./public
ENV PORT=4173 NODE_ENV=production
EXPOSE 4173
HEALTHCHECK --interval=30s --timeout=5s CMD wget -qO- http://127.0.0.1:4173/api/health || exit 1
CMD ["node","server.js"]
