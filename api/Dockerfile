# 1. Base Image: Use the official, lightweight Node.js 22 image
FROM node:22-alpine

# 2. Set the working directory inside the container
WORKDIR /usr/src/app

# 3. Copy ONLY the package files first (Top 1% caching trick)
COPY package*.json ./

# 4. Install dependencies (only runs if package.json changed)
RUN npm install

# 5. Copy the rest of your API code
COPY . .

# 6. Expose the port Fastify is listening on
EXPOSE 3000

# 7. Start the app
CMD [ "node", "server.js" ]