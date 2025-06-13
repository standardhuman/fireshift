#!/bin/bash

# FireShift Development Setup Script
# This script sets up the development environment

set -e

echo "🔥 FireShift Development Setup"
echo "=============================="

# Check if Docker is installed
if ! command -v docker &> /dev/null; then
    echo "❌ Docker is not installed. Please install Docker first."
    exit 1
fi

# Check if Docker Compose is installed
if ! command -v docker-compose &> /dev/null && ! docker compose version &> /dev/null; then
    echo "❌ Docker Compose is not installed. Please install Docker Compose first."
    exit 1
fi

# Create necessary directories
echo "📁 Creating directories..."
mkdir -p data logs scheduler-app/data scheduler-app/test-results

# Copy environment file if it doesn't exist
if [ ! -f scheduler-app/.env.local ]; then
    echo "📄 Creating .env.local file..."
    cp .env.example scheduler-app/.env.local
    echo "⚠️  Please update scheduler-app/.env.local with your configuration"
fi

# Install dependencies
echo "📦 Installing dependencies..."
cd scheduler-app
npm install
cd ..

# Generate Prisma client
echo "🗄️  Generating Prisma client..."
cd scheduler-app
npx prisma generate
cd ..

# Build Docker images
echo "🐳 Building Docker images..."
docker-compose build

# Initialize database
echo "🗄️  Initializing database..."
docker-compose run --rm app npx prisma db push

# Seed database (if seed exists)
echo "🌱 Seeding database..."
docker-compose run --rm app npm run db:seed || echo "No seed script found"

echo ""
echo "✅ Development setup complete!"
echo ""
echo "To start the development environment, run:"
echo "  docker-compose up"
echo ""
echo "Or without Docker:"
echo "  cd scheduler-app && npm run dev"
echo ""
echo "Access the application at http://localhost:3000"