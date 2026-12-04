FROM node:22-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY server ./server
COPY public ./public
# partite salvate: montare un volume su /app/saves per conservarle tra i riavvii
RUN mkdir -p /app/saves && chown node:node /app/saves
VOLUME /app/saves
ENV NODE_ENV=production PORT=3000 SAVE_DIR=/app/saves
EXPOSE 3000
USER node
HEALTHCHECK --interval=30s --timeout=3s CMD wget -qO- http://localhost:3000/health || exit 1
CMD ["node", "server/index.js"]
