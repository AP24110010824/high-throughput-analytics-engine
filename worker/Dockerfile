FROM node:22-alpine
WORKDIR /usr/src/app
COPY package*.json ./
RUN npm install
COPY . .
# Workers don't need to EXPOSE a port because they don't receive HTTP requests!
CMD [ "node", "worker.js" ]