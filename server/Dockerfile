# We use Node.js to run our backend.
FROM node:22-alpine

# Sets the working directory inside the container.
WORKDIR /app

# Copies the files needed to install dependencies.
COPY package*.json ./

# Installs dependencies from our lock file.
RUN npm ci

# Copies our backend code.
COPY . .

# Our Express server uses port 3000.
EXPOSE 3000

# Starts the backend in development mode.
CMD ["npm", "run", "dev"]