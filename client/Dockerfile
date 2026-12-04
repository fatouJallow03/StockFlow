# We use Node.js to run our React application with Vite.
FROM node:22-alpine

# Sets the working directory inside the container.
WORKDIR /app

# Copies our dependency files.
COPY package*.json ./

# Installs the frontend dependencies.
RUN npm ci

# Copies our frontend code into the # We use Node.js to run React with Vite.
FROM node:22-alpine

# Sets our working directory.
WORKDIR /app

# Copies our dependency files.
COPY package*.json ./

# Installs our frontend dependencies.
RUN npm ci

# Copies our React application.
COPY . .

# Vite uses port 5173.
EXPOSE 5173

# Makes Vite accessible outside the container.
CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0"]container.
COPY . .

# Vite uses port 5173.
EXPOSE 5173

# Makes the frontend accessible outside the container.
CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0"]