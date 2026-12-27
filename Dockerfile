FROM node:24-slim

WORKDIR /app

COPY package.json server.js ./
COPY src ./src
COPY public ./public

RUN mkdir -p /app/data /app/uploads/orders /app/uploads/evidence /app/uploads/covers /app/uploads/faces /app/uploads/gallery

ENV NODE_ENV=production
EXPOSE 3080

CMD ["node", "server.js"]
