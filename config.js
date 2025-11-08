// ============================================
// CONFIGURATION FILE
// ============================================
// Set your preferences here so you don't have to enter them every time

module.exports = {
  // Your Google Gemini API Key
  // Get it from: https://aistudio.google.com/app/apikey
  GEMINI_API_KEY: 'AIzaSyCQrssHITV1nolz6D9-B6XOk5syopDpeHQ',
  
  // Default source folder (where your images are)
  // Leave empty ('') to select manually each time
  // Example Windows: 'C:\\Users\\YourName\\Pictures\\Unsorted'
  // Example Mac/Linux: '/Users/YourName/Pictures/Unsorted'
  DEFAULT_SOURCE_FOLDER: '',
  
  // Default destination folder (where organized images will go)
  // Leave empty ('') to select manually each time
  // Example Windows: 'C:\\Users\\YourName\\Pictures\\Organized'
  // Example Mac/Linux: '/Users/YourName/Pictures/Organized'
  DEFAULT_DESTINATION_FOLDER: '',
  
  // Confidence threshold (0.0 to 1.0)
  // Higher = stricter matching, Lower = more lenient
  CONFIDENCE_THRESHOLD: 0.6,
  
  // Gemini model to use
  GEMINI_MODEL: 'gemini-2.5-flash-preview-05-20'
};