FROM node:20-alpine

ENV NODE_ENV=production
ENV PORT=5000

WORKDIR /app

# Copy package manifests first for better Docker layer caching
COPY package*.json ./

# Install production dependencies only (works whether or not package-lock.json is committed)
RUN if [ -f package-lock.json ]; then npm ci --omit=dev; else npm install --omit=dev; fi \
  && npm cache clean --force

# Copy application source owned by non-root user
COPY --chown=node:node . .

USER node

EXPOSE 5000

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "const http=require('http'); const port=process.env.PORT||5000; const req=http.get('http://127.0.0.1:'+port+'/health/ready', (res)=>process.exit(res.statusCode===200?0:1)); req.on('error', ()=>process.exit(1)); req.setTimeout(4000, ()=>{ req.destroy(); process.exit(1); });"

# Exec form ensures SIGTERM/SIGINT reaches Node for graceful shutdown
CMD ["node", "server.js"]
