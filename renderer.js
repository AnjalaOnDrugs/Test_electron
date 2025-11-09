// State management
let state = {
  currentTab: 'organizer',
  apiInitialized: false,
  sourceFolder: null,
  destinationFolder: null,
  images: [],
  categories: [],
  processing: false,
  shouldStop: false,
  processedCount: 0,
  matchedCount: 0,
  confidenceThreshold: 0.6
};

// DOM elements
const sourceFolderCard = document.getElementById('sourceFolderCard');
const destFolderCard = document.getElementById('destFolderCard');
const sourceFolderPath = document.getElementById('sourceFolderPath');
const destFolderPath = document.getElementById('destFolderPath');
const loadImagesBtn = document.getElementById('loadImagesBtn');
const categoryNameInput = document.getElementById('categoryName');
const categoryDescInput = document.getElementById('categoryDesc');
const addCategoryBtn = document.getElementById('addCategoryBtn');
const categoriesList = document.getElementById('categoriesList');
const startProcessBtn = document.getElementById('startProcessBtn');
const stopBtn = document.getElementById('stopBtn');
const progressSection = document.getElementById('progressSection');
const progressBarFill = document.getElementById('progressBarFill');
const logContainer = document.getElementById('logContainer');
const apiStatusBadge = document.getElementById('apiStatusBadge');
const categoryCount = document.getElementById('categoryCount');
const statCategories = document.getElementById('statCategories');
const statImages = document.getElementById('statImages');
const statStatus = document.getElementById('statStatus');
const processedCount = document.getElementById('processedCount');
const matchedCount = document.getElementById('matchedCount');
const progressPercent = document.getElementById('progressPercent');
const navOrganizer = document.getElementById('navOrganizer');
const navViewer = document.getElementById('navViewer');
const navSettings = document.getElementById('navSettings');

const pageOrganizer = document.getElementById('pageOrganizer');
const pageViewer = document.getElementById('pageViewer');
const pageSettings = document.getElementById('pageSettings');

const viewerGrid = document.getElementById('viewerGrid');
const viewerMessage = document.getElementById('viewerMessage');
const refreshViewerBtn = document.getElementById('refreshViewerBtn');

// Initialize app
async function initializeApp() {
  // Load config from main process
  const config = await window.electronAPI.getConfig();
  
  if (config.confidenceThreshold) {
    state.confidenceThreshold = config.confidenceThreshold;
  }
  
  // Auto-initialize API if key is set
  if (config.apiKey && config.apiKey !== 'YOUR_API_KEY_HERE') {
    const result = await window.electronAPI.initializeAPI(config.apiKey);
    if (result.success) {
      state.apiInitialized = true;
      apiStatusBadge.innerHTML = '<span class="status-badge success">API Ready</span>';
      logMessage('API initialized automatically from config', 'success');
    } else {
      apiStatusBadge.innerHTML = '<span class="status-badge error">API Error</span>';
      logMessage(`API initialization failed: ${result.message}`, 'error');
    }
  } else {
    apiStatusBadge.innerHTML = '<span class="status-badge error">Set API key in config.js</span>';
  }
  
  // Load default folders
  if (config.sourceFolder) {
    state.sourceFolder = config.sourceFolder;
    sourceFolderPath.textContent = config.sourceFolder;
    updateLoadImagesButton();
  }
  
  if (config.destinationFolder) {
    state.destinationFolder = config.destinationFolder;
    destFolderPath.textContent = config.destinationFolder;
    updateLoadImagesButton();
  }
  
  // Load saved categories from localStorage
  loadCategoriesFromStorage();
}

// Save categories to localStorage
function saveCategoriesToStorage() {
  localStorage.setItem('imageOrganizerCategories', JSON.stringify(state.categories));
}

// Load categories from localStorage
function loadCategoriesFromStorage() {
  const saved = localStorage.getItem('imageOrganizerCategories');
  if (saved) {
    try {
      state.categories = JSON.parse(saved);
      renderCategories();
      updateProcessButton();
      logMessage(`Loaded ${state.categories.length} saved categories`, 'info');
    } catch (error) {
      logMessage('Failed to load saved categories', 'error');
    }
  }
}

// Clear categories from storage
function clearCategoriesStorage() {
  localStorage.removeItem('imageOrganizerCategories');
}

// Select source folder
sourceFolderCard.addEventListener('click', async () => {
  const folder = await window.electronAPI.selectSourceFolder();
  if (folder) {
    state.sourceFolder = folder;
    sourceFolderPath.textContent = folder;
    updateLoadImagesButton();
    logMessage(`Source folder selected: ${folder}`, 'info');
  }
});

// Select destination folder
destFolderCard.addEventListener('click', async () => {
  const folder = await window.electronAPI.selectDestinationFolder();
  if (folder) {
    state.destinationFolder = folder;
    destFolderPath.textContent = folder;
    updateLoadImagesButton();
    logMessage(`Destination folder selected: ${folder}`, 'info');
  }
});

// Load images
loadImagesBtn.addEventListener('click', async () => {
  if (!state.sourceFolder) return;
  
  loadImagesBtn.disabled = true;
  loadImagesBtn.innerHTML = '<span>⏳</span><span>Loading...</span>';
  
  try {
    const images = await window.electronAPI.getImages(state.sourceFolder);
    state.images = images;
    statImages.textContent = images.length;
    logMessage(`Loaded ${images.length} images from source folder`, 'success');
    loadImagesBtn.innerHTML = '<span>✓</span><span>Loaded ' + images.length + ' Images</span>';
    updateProcessButton();
  } catch (error) {
    logMessage(`Error loading images: ${error.message}`, 'error');
    loadImagesBtn.innerHTML = '<span>🔄</span><span>Load Images</span>';
  }
  
  loadImagesBtn.disabled = false;
});

// Add category
addCategoryBtn.addEventListener('click', async () => {
  const name = categoryNameInput.value.trim();
  const description = categoryDescInput.value.trim();
  
  if (!name || !description) {
    logMessage('Please enter both category name and description', 'warning');
    return;
  }
  
  if (!state.destinationFolder) {
    logMessage('Please select a destination folder first', 'warning');
    return;
  }
  
  // Check for duplicate
  if (state.categories.some(cat => cat.name === name)) {
    logMessage('Category with this name already exists', 'warning');
    return;
  }
  
  // Create the folder
  const result = await window.electronAPI.createCategory(state.destinationFolder, name);
  
  if (result.success) {
    state.categories.push({ name, description, path: result.path });
    categoryNameInput.value = '';
    categoryDescInput.value = '';
    renderCategories();
    saveCategoriesToStorage();
    updateProcessButton();
    logMessage(`Created category: ${name}`, 'success');
  } else {
    logMessage(`Error creating category: ${result.message}`, 'error');
  }
});

// Delete category
function deleteCategory(index) {
  const category = state.categories[index];
  if (confirm(`Delete category "${category.name}"? This will not delete the folder.`)) {
    state.categories.splice(index, 1);
    renderCategories();
    saveCategoriesToStorage();
    updateProcessButton();
    logMessage(`Deleted category: ${category.name}`, 'info');
  }
}

// Render categories
function renderCategories() {
  if (state.categories.length === 0) {
    categoriesList.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">📁</div>
        <div>No categories yet. Add your first category above!</div>
      </div>
    `;
    categoryCount.textContent = '0 categories';
    statCategories.textContent = '0';
    return;
  }
  
  categoriesList.innerHTML = state.categories.map((cat, index) => `
    <div class="category-card">
      <div class="category-header">
        <div class="category-name">📂 ${cat.name}</div>
        <button class="delete-btn" onclick="deleteCategory(${index})">✕</button>
      </div>
      <div class="category-desc">${cat.description}</div>
    </div>
  `).join('');
  
  categoryCount.textContent = `${state.categories.length} ${state.categories.length === 1 ? 'category' : 'categories'}`;
  statCategories.textContent = state.categories.length;
}

// Process images
startProcessBtn.addEventListener('click', async () => {
  if (!state.apiInitialized) {
    logMessage('API not initialized. Please set your API key in config.js', 'error');
    return;
  }
  
  if (state.images.length === 0) {
    logMessage('Please load images first', 'warning');
    return;
  }
  
  if (state.categories.length === 0) {
    logMessage('Please create at least one category', 'warning');
    return;
  }
  
  // Recreate category folders in case destination changed
  for (const category of state.categories) {
    await window.electronAPI.createCategory(state.destinationFolder, category.name);
  }
  
  state.processing = true;
  state.shouldStop = false;
  state.processedCount = 0;
  state.matchedCount = 0;
  
  startProcessBtn.disabled = true;
  progressSection.style.display = 'block';
  logContainer.innerHTML = '';
  statStatus.textContent = 'Processing';
  statStatus.className = 'status-badge error';
  
  const total = state.images.length;
  
  for (let i = 0; i < state.images.length; i++) {
    if (state.shouldStop) {
      logMessage('Processing stopped by user', 'warning');
      break;
    }
    
    const image = state.images[i];
    logMessage(`[${i + 1}/${total}] Processing: ${image.name}`, 'info');
    
    let imageCopied = false;
    
    // Check against each category
    for (const category of state.categories) {
      if (state.shouldStop) break;
      
      const analysis = await window.electronAPI.analyzeImage(image.path, category.description);
      
      if (analysis.success) {
        const confidencePercent = (analysis.confidence * 100).toFixed(0);
        
        if (analysis.matches && analysis.confidence > state.confidenceThreshold) {
          const categoryPath = state.destinationFolder + '/' + category.name;
          const copyResult = await window.electronAPI.copyImage(image.path, categoryPath, image.name);
          
          if (copyResult.success) {
            logMessage(`  ✓ Matched "${category.name}" (${confidencePercent}%) - Copied`, 'success');
            state.matchedCount++;
            imageCopied = true;
            break;
          } else {
            logMessage(`  ✗ Copy failed: ${copyResult.message}`, 'error');
          }
        } else {
          logMessage(`  ○ "${category.name}" - No match (${confidencePercent}%)`, 'info');
        }
      } else {
        logMessage(`  ✗ Analysis error: ${analysis.message}`, 'error');
      }
    }
    
    if (!imageCopied && !state.shouldStop) {
      logMessage(`  ⊘ No matching category found`, 'warning');
    }
    
    state.processedCount++;
    const progress = Math.round((state.processedCount / total) * 100);
    progressBarFill.style.width = `${progress}%`;
    progressBarFill.textContent = `${progress}%`;
    progressPercent.textContent = `${progress}%`;
    processedCount.textContent = state.processedCount;
    matchedCount.textContent = state.matchedCount;
    
    logContainer.scrollTop = logContainer.scrollHeight;
  }
  
  state.processing = false;
  startProcessBtn.disabled = false;
  statStatus.textContent = 'Ready';
  statStatus.className = 'status-badge success';
  
  if (!state.shouldStop) {
    logMessage(`✓ Processing complete! Processed: ${state.processedCount}, Matched: ${state.matchedCount}`, 'success');
  }
});

// Stop processing
stopBtn.addEventListener('click', () => {
  state.shouldStop = true;
  stopBtn.disabled = true;
  logMessage('Stopping after current image...', 'warning');
});

// Helper functions
function updateLoadImagesButton() {
  loadImagesBtn.disabled = !state.sourceFolder;
}

function updateProcessButton() {
  startProcessBtn.disabled = state.images.length === 0 || state.categories.length === 0 || !state.apiInitialized;
}

function logMessage(message, type = 'info') {
  const entry = document.createElement('div');
  entry.className = `log-entry ${type}`;
  const timestamp = new Date().toLocaleTimeString();
  entry.textContent = `[${timestamp}] ${message}`;
  logContainer.appendChild(entry);
  logContainer.scrollTop = logContainer.scrollHeight;
}

function switchTab(tab) {
  state.currentTab = tab;
  
  // Update nav items
  [navOrganizer, navViewer, navSettings].forEach(nav => nav.classList.remove('active'));
  // Update pages
  [pageOrganizer, pageViewer, pageSettings].forEach(page => page.style.display = 'none');
  
  if (tab === 'organizer') {
    navOrganizer.classList.add('active');
    pageOrganizer.style.display = 'block';
  } else if (tab === 'viewer') {
    navViewer.classList.add('active');
    pageViewer.style.display = 'block';
    loadViewerImages(); // Load images when tab is clicked
  } else if (tab === 'settings') {
    navSettings.classList.add('active');
    pageSettings.style.display = 'block';
  }
}

// ADD this new function to load images into the viewer
async function loadViewerImages() {
  if (!state.sourceFolder && !state.destinationFolder) {
    viewerGrid.innerHTML = '';
    viewerMessage.textContent = 'Please select a source or destination folder in the "Organizer" tab first.';
    viewerMessage.style.display = 'block';
    return;
  }
  
  viewerMessage.style.display = 'none';
  viewerGrid.innerHTML = '<div class="empty-state">Loading images...</div>';
  
  try {
    // Call the new IPC function
    const result = await window.electronAPI.getAllViewerImages(state.sourceFolder, state.destinationFolder);
    
    if (result.success) {
      if (result.images.length === 0) {
        viewerGrid.innerHTML = '';
        viewerMessage.textContent = 'No images found in the selected folders.';
        viewerMessage.style.display = 'block';
        return;
      }
      
      viewerGrid.innerHTML = ''; // Clear loading message
      result.images.forEach(imagePath => {
        const container = document.createElement('div');
        container.className = 'viewer-image-container';

        const img = document.createElement('img');
        img.className = 'viewer-image';

        // Use file:// protocol to load local images securely
        img.src = `file://${imagePath}`;
        img.alt = imagePath;
        img.title = imagePath; // Show path on hover

        // Add click handler to open popup
        img.style.cursor = 'pointer';
        img.addEventListener('click', async () => {
          await window.electronAPI.openImagePopup(imagePath);
        });

        container.appendChild(img);
        viewerGrid.appendChild(container);
      });
      
    } else {
      viewerMessage.textContent = `Error loading images: ${result.message}`;
      viewerMessage.style.display = 'block';
    }
  } catch (error) {
    viewerGrid.innerHTML = '';
    viewerMessage.textContent = `Error loading images: ${error.message}`;
    viewerMessage.style.display = 'block';
  }
}
navOrganizer.addEventListener('click', () => switchTab('organizer'));
navViewer.addEventListener('click', () => switchTab('viewer'));
navSettings.addEventListener('click', () => switchTab('settings'));
refreshViewerBtn.addEventListener('click', loadViewerImages);
// Make deleteCategory available globally
window.deleteCategory = deleteCategory;

// Initialize on load
initializeApp().then(() => {
  // Show the default tab after config is loaded
  switchTab('organizer'); 
});