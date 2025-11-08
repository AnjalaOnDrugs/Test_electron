const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('path');
const fs = require('fs').promises;
const fsSync = require('fs');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const config = require('./config');

let mainWindow;
let genAI;
let model;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1200,
    minHeight: 700,
    backgroundColor: '#0f0f0f',
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js')
    },
    titleBarStyle: 'hidden',
    titleBarOverlay: {
      color: '#0f0f0f',
      symbolColor: '#ffffff'
    }
  });

  mainWindow.loadFile('index.html');
  // mainWindow.webContents.openDevTools(); // Uncomment for debugging
}

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});

// Get config values
ipcMain.handle('get-config', async () => {
  return {
    apiKey: config.GEMINI_API_KEY,
    sourceFolder: config.DEFAULT_SOURCE_FOLDER,
    destinationFolder: config.DEFAULT_DESTINATION_FOLDER,
    confidenceThreshold: config.CONFIDENCE_THRESHOLD
  };
});

// Initialize Gemini API
ipcMain.handle('initialize-api', async (event, apiKey) => {
  try {
    const keyToUse = apiKey || config.GEMINI_API_KEY;
    
    if (!keyToUse || keyToUse === 'YOUR_API_KEY_HERE') {
      throw new Error('Please set your API key in config.js');
    }
    
    genAI = new GoogleGenerativeAI(keyToUse);
    model = genAI.getGenerativeModel({ model: config.GEMINI_MODEL });
    
    return { success: true, message: 'API initialized successfully' };
  } catch (error) {
    return { success: false, message: error.message };
  }
});

// Select source folder
ipcMain.handle('select-source-folder', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openDirectory'],
    defaultPath: config.DEFAULT_SOURCE_FOLDER
  });
  
  if (!result.canceled && result.filePaths.length > 0) {
    return result.filePaths[0];
  }
  return null;
});

// Select destination folder
ipcMain.handle('select-destination-folder', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openDirectory'],
    defaultPath: config.DEFAULT_DESTINATION_FOLDER
  });
  
  if (!result.canceled && result.filePaths.length > 0) {
    return result.filePaths[0];
  }
  return null;
});

// Get images from folder
ipcMain.handle('get-images', async (event, folderPath) => {
  try {
    const files = await fs.readdir(folderPath);
    const imageExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.bmp', '.webp'];
    
    const images = files.filter(file => {
      const ext = path.extname(file).toLowerCase();
      return imageExtensions.includes(ext);
    }).map(file => ({
      name: file,
      path: path.join(folderPath, file)
    }));
    
    return images;
  } catch (error) {
    throw new Error(`Failed to read folder: ${error.message}`);
  }
});

// Create category folder
ipcMain.handle('create-category', async (event, destinationPath, categoryName) => {
  try {
    const categoryPath = path.join(destinationPath, categoryName);
    
    if (!fsSync.existsSync(categoryPath)) {
      await fs.mkdir(categoryPath, { recursive: true });
    }
    
    return { success: true, path: categoryPath };
  } catch (error) {
    return { success: false, message: error.message };
  }
});

// Analyze image with Gemini
ipcMain.handle('analyze-image', async (event, imagePath, categoryDescription) => {
  try {
    if (!model) {
      throw new Error('API not initialized. Please set your API key in config.js');
    }

    // Read image file
    const imageData = await fs.readFile(imagePath);
    const base64Image = imageData.toString('base64');
    const mimeType = getMimeType(imagePath);

    // Create prompt for Gemini
    const prompt = `Analyze this image and determine if it matches the following description: "${categoryDescription}". 
    
    Respond with ONLY a JSON object in this exact format:
    {
      "matches": true or false,
      "confidence": a number between 0 and 1,
      "reason": "brief explanation"
    }`;

    // Call Gemini API
    const result = await model.generateContent([
      prompt,
      {
        inlineData: {
          data: base64Image,
          mimeType: mimeType
        }
      }
    ]);

    const response = await result.response;
    const text = response.text();
    
    // Parse JSON response
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const analysis = JSON.parse(jsonMatch[0]);
      return {
        success: true,
        matches: analysis.matches,
        confidence: analysis.confidence,
        reason: analysis.reason
      };
    }
    
    throw new Error('Invalid response format from API');
  } catch (error) {
    return {
      success: false,
      message: error.message
    };
  }
});

// Copy image to category folder
ipcMain.handle('copy-image', async (event, sourcePath, destinationFolder, fileName) => {
  try {
    const destPath = path.join(destinationFolder, fileName);
    await fs.copyFile(sourcePath, destPath);
    return { success: true };
  } catch (error) {
    return { success: false, message: error.message };
  }
});

// Get MIME type from file extension
function getMimeType(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  const mimeTypes = {
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.png': 'image/png',
    '.gif': 'image/gif',
    '.bmp': 'image/bmp',
    '.webp': 'image/webp'
  };
  return mimeTypes[ext] || 'image/jpeg';
}