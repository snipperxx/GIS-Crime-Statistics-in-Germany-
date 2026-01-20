FROM node:22-alpine

WORKDIR /app

# Copy the list of necessary dependencies
# COPY package.json ./
COPY package.json./ package-lock.json./

# Install dependencies
# RUN yarn install
RUN npm i

# Copy the rest of the application files
COPY . .

# Expose the application port
EXPOSE 5173

# Start the application and allow for connections from any host
CMD ["npm", "run", "dev", "--host"]
