#!/bin/bash

echo "========================================"
echo "  Building ImageAI Organizer"
echo "========================================"
echo ""
echo "This will take 3-5 minutes..."
echo ""

# Detect platform
if [[ "$OSTYPE" == "darwin"* ]]; then
    PLATFORM="Mac"
    BUILD_CMD="build:mac"
elif [[ "$OSTYPE" == "linux-gnu"* ]]; then
    PLATFORM="Linux"
    BUILD_CMD="build:linux"
else
    PLATFORM="Unknown"
    BUILD_CMD="build"
fi

echo "Building for: $PLATFORM"
echo ""

echo "Step 1: Installing dependencies..."
npm install

echo ""
echo "Step 2: Building the app..."
npm run $BUILD_CMD

echo ""
echo "========================================"
echo "  Build Complete!"
echo "========================================"
echo ""
echo "Your app is ready in the 'dist' folder!"
echo ""

if [[ "$OSTYPE" == "darwin"* ]]; then
    echo "Mac: Open the .dmg file and drag to Applications"
elif [[ "$OSTYPE" == "linux-gnu"* ]]; then
    echo "Linux: Make the .AppImage executable and run it"
    echo "Run: chmod +x dist/ImageAI*.AppImage"
fi

echo ""