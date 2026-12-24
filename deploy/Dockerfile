FROM node:20-alpine
WORKDIR /app
COPY package.json ./
COPY backend ./backend
COPY frontend ./frontend
COPY database ./database
ENV PORT=4173 NODE_ENV=production DATA_DIR=/app/database/data
EXPOSE 4173
HEALTHCHECK --interval=30s --timeout=5s CMD wget -qO- http://127.0.0.1:4173/api/health || exit 1
CMD ["node","backend/server.js"]
