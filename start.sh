#!/bin/bash

echo "🚀 Starting Liam's Auto Track System..."
echo ""

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js first."
    exit 1
fi

# Check if dependencies are installed
if [ ! -d "node_modules" ]; then
    echo "📦 Installing dependencies..."
    npm install
fi

echo "📊 Starting backend server..."
echo "   API will be available at: http://localhost:3000"
echo ""
echo "🌐 Open frontend/index.html in your browser"
echo ""

# Start the server
node backend/server.js
