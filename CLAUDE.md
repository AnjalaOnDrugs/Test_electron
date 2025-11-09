# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

AI-powered image organizer built with Electron that uses Google's Gemini AI to automatically categorize images based on custom descriptions. The app analyzes images and copies them to category folders when matches are found above a confidence threshold.

## Development Commands

```bash
# Start the application in development mode
npm start

# Start with trace warnings for debugging
npm run dev

# Build for all platforms
npm run build

# Build platform-specific
npm run build:win    # Windows
npm run build:mac    # macOS
npm run build:linux  # Linux
```

## Architecture

### Process Model (Electron)

**Main Process** (`main.js`):
- Manages the Electron window lifecycle
- Handles all IPC (Inter-Process Communication) via `ipcMain.handle`
- Interfaces with the file system (reading directories, copying files)
- Communicates with Google Gemini API for image analysis
- Key handlers: `initialize-api`, `get-images`, `analyze-image`, `copy-image`, `get-all-viewer-images`

**Renderer Process** (`renderer.js`):
- Manages application UI state and user interactions
- Communicates with main process via `window.electronAPI` (exposed through preload)
- Handles tab navigation (Organizer, Viewer, Settings)
- Persists categories to localStorage
- Key state: `sourceFolder`, `destinationFolder`, `categories`, `images`, `processing`

**Preload Script** (`preload.js`):
- Security bridge between main and renderer processes using `contextBridge`
- Exposes safe IPC methods to renderer via `window.electronAPI`

### Image Processing Flow

1. User selects source folder (unsorted images) and destination folder (organized output)
2. User defines categories with name + AI description (e.g., "Blackpink_Jisoo" → "Photos showing Jisoo from Blackpink")
3. On "Start Processing":
   - Iterates through each image in source folder
   - For each image, tests against all categories sequentially
   - Sends image (base64) + category description to Gemini API
   - Gemini returns JSON: `{matches: bool, confidence: 0-1, reason: string}`
   - If `matches == true` AND `confidence > CONFIDENCE_THRESHOLD`, copies image to category folder
   - Stops checking other categories for that image once matched (first-match wins)
4. Progress tracked via UI with processed/matched counts and real-time logs

### Configuration System

**config.js**: User-editable configuration file containing:
- `GEMINI_API_KEY`: Google Gemini API key (required)
- `DEFAULT_SOURCE_FOLDER`: Optional default source folder path
- `DEFAULT_DESTINATION_FOLDER`: Optional default destination folder path
- `CONFIDENCE_THRESHOLD`: Minimum confidence (0.0-1.0) for matching, default 0.6
- `GEMINI_MODEL`: Gemini model to use, currently `gemini-2.5-flash-preview-05-20`

Configuration is loaded on app initialization and persisted between sessions.

## Key Implementation Details

**Image Analysis** (`main.js:139-193`):
- Reads image file as base64
- Determines MIME type from file extension
- Sends structured prompt to Gemini requesting JSON response
- Parses JSON from response text using regex match

**Category Persistence**:
- Categories saved to `localStorage` key: `imageOrganizerCategories`
- Auto-loaded on app start
- Category folders created in destination directory using `fs.mkdir` with `recursive: true`

**Viewer Tab**:
- Shows images from both source (non-recursive) and destination (recursive) folders
- Uses `file://` protocol to load local images in renderer
- Recursive scan of destination folder to show organized images in subdirectories

**Security**:
- `nodeIntegration: false` and `contextIsolation: true` enabled
- Preload script exposes only necessary IPC methods
- No direct Node.js access from renderer

## Important Notes

- Categories are checked in order - first match wins, then skips remaining categories for that image
- Images are copied (not moved) from source to destination
- Confidence threshold can be adjusted in `config.js` (higher = stricter)
- API key must be set in `config.js` before using the app
- The app uses Google Gemini API which requires internet connectivity