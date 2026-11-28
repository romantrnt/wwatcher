FROM node:24-alpine
WORKDIR /app
COPY package*.json ./
COPY scripts/vendor.mjs scripts/
RUN npm ci --omit=dev --no-audit --no-fund
COPY public/ public/
COPY server/ server/
ENV HOST=0.0.0.0 PORT=8787
RUN mkdir /app/data && chown node:node /app/data
USER node
EXPOSE 8787
CMD ["node","server/index.mjs"]
