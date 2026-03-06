/* ============================================================================
   DOCEXTRACT - Modern SaaS Document Upload Tool
   Vanilla JavaScript - Modular & Beginner Friendly
   ============================================================================ */

// ============================================================================
// Configuration & Constants
// ============================================================================

const CONFIG = {
    ALLOWED_TYPES: ['application/pdf', 'image/png', 'image/jpeg'],
    ALLOWED_EXTENSIONS: ['pdf', 'png', 'jpg', 'jpeg'],
    MAX_FILE_SIZE: 10 * 1024 * 1024, // 10MB
    FILE_ICONS: {
        'application/pdf': 'file-pdf',
        'image/png': 'image',
        'image/jpeg': 'image'
    },
    MESSAGES: {
        INVALID_TYPE: 'File type not supported. Please upload PDF, PNG, JPG, or JPEG files only.',
        INVALID_SIZE: 'File is too large. Maximum file size is 10MB.',
        PROCESSING: 'Extracting data from your documents...'
    }
};

// ============================================================================
// DOM Elements
// ============================================================================

const DOM = {
    dropZone: document.getElementById('dropZone'),
    fileInput: document.getElementById('fileInput'),
    uploadBtn: document.getElementById('uploadBtn'),
    filesList: document.getElementById('filesList'),
    filesSection: document.getElementById('filesSection'),
    actionButtons: document.getElementById('actionButtons'),
    processBtn: document.getElementById('processBtn'),
    clearBtn: document.getElementById('clearBtn'),
    resultsCard: document.getElementById('resultsCard'),
    resultsContent: document.getElementById('resultsContent'),
    newUploadBtn: document.getElementById('newUploadBtn'),
    errorMessage: document.getElementById('errorMessage'),
    errorText: document.getElementById('errorText'),
    errorClose: document.getElementById('errorClose')
};

// ============================================================================
// Application State
// ============================================================================

// ============================================================================
// Application State
// ============================================================================

let appState = {
    files: [],
    isProcessing: false,
    extractedData: null // Store extracted data for export
};

// ============================================================================
// Icons Initialization
// ============================================================================

/**
 * Initialize Lucide icons once DOM is loaded
 * This converts data-lucide attributes into SVG icons
 */
function initializeIcons() {
    try {
        lucide.createIcons();
    } catch (error) {
        console.warn('Lucide icons not loaded yet, retrying...', error);
        // Retry after a short delay
        setTimeout(initializeIcons, 100);
    }
}

/**
 * Re-render icons after DOM changes
 * Call this after adding new elements with data-lucide attributes
 */
function rerenderIcons() {
    try {
        lucide.createIcons();
    } catch (error) {
        console.warn('Error re-rendering icons:', error);
    }
}

// ============================================================================
// File Handling
// ============================================================================

/**
 * Check if file type is allowed
 * @param {File} file - The file to validate
 * @returns {boolean} True if file is supported
 */
function isFileTypeAllowed(file) {
    const extension = file.name.split('.').pop().toLowerCase();
    return CONFIG.ALLOWED_EXTENSIONS.includes(extension);
}

/**
 * Check if file size is within limits
 * @param {File} file - The file to validate
 * @returns {boolean} True if file size is acceptable
 */
function isFileSizeAllowed(file) {
    return file.size <= CONFIG.MAX_FILE_SIZE;
}

/**
 * Format file size to human-readable format
 * @param {number} bytes - File size in bytes
 * @returns {string} Formatted file size
 */
function formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    
    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
}

/**
 * Get the appropriate icon name for a file type
 * @param {File} file - The file
 * @returns {string} Icon name for Lucide
 */
function getFileIcon(file) {
    const extension = file.name.split('.').pop().toLowerCase();
    
    if (extension === 'pdf') {
        return 'file-pdf';
    } else if (['png', 'jpg', 'jpeg'].includes(extension)) {
        return 'image';
    }
    
    return 'file';
}

/**
 * Get the file type badge text
 * @param {File} file - The file
 * @returns {string} File type badge text
 */
function getFileTypeBadge(file) {
    return file.name.split('.').pop().toUpperCase();
}

/**
 * Handle file input and add to state
 * @param {FileList} fileList - List of files from input
 */
function handleFiles(fileList) {
    let hasErrors = false;

    for (let i = 0; i < fileList.length; i++) {
        const file = fileList[i];

        // Validate file type
        if (!isFileTypeAllowed(file)) {
            showError(CONFIG.MESSAGES.INVALID_TYPE);
            hasErrors = true;
            continue;
        }

        // Validate file size
        if (!isFileSizeAllowed(file)) {
            showError(CONFIG.MESSAGES.INVALID_SIZE);
            hasErrors = true;
            continue;
        }

        // Add file to state if not already present
        const fileExists = appState.files.some(f => f.name === file.name);
        if (!fileExists) {
            appState.files.push({
                file: file,
                id: generateFileId(),
                uploadProgress: 0
            });
        }
    }

    // Update UI
    updateFilesList();
    updateUIVisibility();
}

/**
 * Generate unique file ID
 * @returns {string} Unique identifier
 */
function generateFileId() {
    return Date.now() + '_' + Math.random().toString(36).substr(2, 9);
}

/**
 * Remove file from state
 * @param {string} fileId - The file ID to remove
 */
function removeFile(fileId) {
    appState.files = appState.files.filter(f => f.id !== fileId);
    updateFilesList();
    updateUIVisibility();
}

/**
 * Clear all files from state
 */
function clearAllFiles() {
    appState.files = [];
    updateFilesList();
    updateUIVisibility();
    hideResults();
}

// ============================================================================
// UI Updates
// ============================================================================

/**
 * Update the files list display
 * Renders all uploaded files with their metadata and progress
 */
function updateFilesList() {
    // Clear current list
    DOM.filesList.innerHTML = '';

    // Create file item for each uploaded file
    appState.files.forEach(fileData => {
        const fileElement = createFileElement(fileData);
        DOM.filesList.appendChild(fileElement);
    });

    // Re-render icons after DOM update
    rerenderIcons();
}

/**
 * Create a file item element
 * @param {Object} fileData - File data object
 * @returns {HTMLElement} File item element
 */
function createFileElement(fileData) {
    const { file, id, uploadProgress } = fileData;

    // Create container
    const fileItem = document.createElement('div');
    fileItem.className = 'file-item';
    fileItem.dataset.fileId = id;

    // File icon
    const fileIcon = document.createElement('div');
    fileIcon.className = 'file-icon';
    fileIcon.innerHTML = `<i data-lucide="${getFileIcon(file)}"></i>`;

    // File info
    const fileInfo = document.createElement('div');
    fileInfo.className = 'file-info';

    // File name
    const fileName = document.createElement('div');
    fileName.className = 'file-name';
    fileName.textContent = file.name;

    // File meta
    const fileMeta = document.createElement('div');
    fileMeta.className = 'file-meta';
    fileMeta.innerHTML = `
        <span class="file-size">${formatFileSize(file.size)}</span>
        <span class="file-type">${getFileTypeBadge(file)}</span>
    `;

    // Progress bar
    const progressWrapper = document.createElement('div');
    progressWrapper.className = 'file-progress';
    progressWrapper.innerHTML = `<div class="progress-bar" style="animation-delay: ${Math.random() * 0.5}s;"></div>`;

    fileInfo.appendChild(fileName);
    fileInfo.appendChild(fileMeta);
    fileInfo.appendChild(progressWrapper);

    // Remove button
    const removeBtn = document.createElement('button');
    removeBtn.className = 'file-remove';
    removeBtn.innerHTML = '<i data-lucide="x"></i>';
    removeBtn.title = 'Remove file';
    removeBtn.addEventListener('click', () => {
        removeFile(id);
    });

    // Assemble file item
    fileItem.appendChild(fileIcon);
    fileItem.appendChild(fileInfo);
    fileItem.appendChild(removeBtn);

    return fileItem;
}

/**
 * Update UI visibility based on application state
 * Shows/hides sections based on whether files are uploaded
 */
function updateUIVisibility() {
    const hasFiles = appState.files.length > 0;

    if (hasFiles) {
        DOM.filesSection.style.display = 'block';
        DOM.actionButtons.style.display = 'flex';
    } else {
        DOM.filesSection.style.display = 'none';
        DOM.actionButtons.style.display = 'none';
    }
}

// ============================================================================
// Error Handling
// ============================================================================

/**
 * Show error message to user
 * @param {string} message - Error message text
 */
function showError(message) {
    DOM.errorText.textContent = message;
    DOM.errorMessage.style.display = 'block';

    // Auto-hide error after 5 seconds
    setTimeout(() => {
        hideError();
    }, 5000);
}

/**
 * Hide error message
 */
function hideError() {
    DOM.errorMessage.style.display = 'none';
}

// ============================================================================
// Results Display
// ============================================================================

/**
 * Show results after processing
 */
function showResults() {
    const fileCount = appState.files.length;
    const fileNames = appState.files.map(f => f.file.name).join(', ');

    DOM.resultsContent.innerHTML = `
        <p>✓ Successfully extracted data from ${fileCount} file${fileCount !== 1 ? 's' : ''}:</p>
        <p style="margin: 1rem 0; font-weight: 500; word-break: break-word;">${fileNames}</p>
        <p>Your documents have been processed and are ready for download.</p>
    `;

    DOM.resultsCard.style.display = 'block';
    DOM.uploadCard = document.querySelector('.upload-card');
    DOM.uploadCard.style.display = 'none';
}

/**
 * Hide results and show upload area again
 */
function hideResults() {
    DOM.resultsCard.style.display = 'none';
    const uploadCard = document.querySelector('.upload-card');
    if (uploadCard) {
        uploadCard.style.display = 'block';
    }
}

// ============================================================================
// Processing
// ============================================================================

// ============================================================================
// Processing
// ============================================================================

/**
 * Generate sample OCR extracted data from uploaded files
 * In real implementation, this would come from ML/OCR backend API
 * @returns {Array} Array of extracted data objects
 */
function generateExtractedData() {
    const sampleData = [
        {
            fileName: appState.files[0]?.file.name || 'document.pdf',
            pageNumber: 1,
            textContent: 'Invoice #INV-2026-001\nDate: March 6, 2026\nAmount: $1,500.00\nStatus: Paid',
            confidence: 98.5,
            extractedFields: {
                'Invoice Number': 'INV-2026-001',
                'Date': '2026-03-06',
                'Amount': '$1,500.00',
                'Status': 'Paid',
                'Customer': 'Acme Corporation',
                'Email': 'billing@acme.com'
            }
        },
        {
            fileName: appState.files[0]?.file.name || 'document.pdf',
            pageNumber: 2,
            textContent: 'Company Details\nAddress: 123 Business Street\nCity: New York, NY 10001\nPhone: (555) 123-4567',
            confidence: 97.2,
            extractedFields: {
                'Company Name': 'Acme Corporation',
                'Address': '123 Business Street',
                'City': 'New York',
                'State': 'NY',
                'Zip Code': '10001',
                'Phone': '(555) 123-4567'
            }
        }
    ];
    
    return sampleData;
}

/**
 * Convert data to CSV format
 * @param {Array} data - Array of data objects
 * @returns {string} CSV formatted string
 */
function convertToCSV(data) {
    if (!data || data.length === 0) return '';
    
    // Get all unique field names
    const allFields = new Set();
    data.forEach(item => {
        if (item.extractedFields) {
            Object.keys(item.extractedFields).forEach(field => allFields.add(field));
        }
    });
    
    const fields = ['File Name', 'Page', 'Confidence (%)', ...Array.from(allFields)];
    
    // Create CSV header
    let csv = fields.map(field => `"${field}"`).join(',') + '\n';
    
    // Create CSV rows
    data.forEach(item => {
        const row = [
            `"${item.fileName}"`,
            item.pageNumber,
            item.confidence,
            ...Array.from(allFields).map(field => {
                const value = item.extractedFields[field] || '';
                return `"${value.toString().replace(/"/g, '""')}"`;
            })
        ];
        csv += row.join(',') + '\n';
    });
    
    return csv;
}

/**
 * Download file with data
 * @param {string} content - File content
 * @param {string} fileName - Name of the file
 * @param {string} mimeType - MIME type of the file
 */
function downloadFile(content, fileName, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
}

/**
 * Export data to CSV format
 */
function exportToCSV() {
    if (!appState.extractedData) return;
    
    const csv = convertToCSV(appState.extractedData);
    const timestamp = new Date().toISOString().slice(0, 10);
    downloadFile(csv, `extracted-data-${timestamp}.csv`, 'text/csv');
}

/**
 * Export data to JSON format
 */
function exportToJSON() {
    if (!appState.extractedData) return;
    
    const json = JSON.stringify(appState.extractedData, null, 2);
    const timestamp = new Date().toISOString().slice(0, 10);
    downloadFile(json, `extracted-data-${timestamp}.json`, 'application/json');
}

/**
 * Export data to TXT format
 */
function exportToTXT() {
    if (!appState.extractedData) return;
    
    let txt = '='.repeat(70) + '\n';
    txt += 'OCR DATA EXTRACTION REPORT\n';
    txt += '='.repeat(70) + '\n\n';
    txt += `Generated: ${new Date().toLocaleString()}\n`;
    txt += `Total Documents: ${appState.extractedData.length}\n\n`;
    
    appState.extractedData.forEach((item, index) => {
        txt += '-'.repeat(70) + '\n';
        txt += `Document ${index + 1}: ${item.fileName}\n`;
        txt += `Page: ${item.pageNumber}\n`;
        txt += `Confidence: ${item.confidence}%\n`;
        txt += '-'.repeat(70) + '\n\n';
        
        txt += 'EXTRACTED FIELDS:\n';
        Object.entries(item.extractedFields).forEach(([field, value]) => {
            txt += `  ${field}: ${value}\n`;
        });
        
        txt += '\nRAW TEXT:\n';
        txt += item.textContent + '\n\n';
    });
    
    txt += '='.repeat(70) + '\n';
    txt += 'End of Report\n';
    txt += '='.repeat(70) + '\n';
    
    const timestamp = new Date().toISOString().slice(0, 10);
    downloadFile(txt, `extracted-data-${timestamp}.txt`, 'text/plain');
}

/**
 * Export data to PDF format
 */
function exportToPDF() {
    if (!appState.extractedData) return;
    
    const element = document.createElement('div');
    element.style.padding = '20px';
    element.style.fontFamily = 'Arial, sans-serif';
    element.style.fontSize = '12px';
    element.style.color = '#333';
    
    let html = '<h1 style="text-align: center; color: #4f46e5; margin-bottom: 20px;">OCR Data Extraction Report</h1>';
    html += `<p style="text-align: center; color: #666; margin-bottom: 30px;">Generated: ${new Date().toLocaleString()}</p>`;
    html += `<hr style="border: 1px solid #ddd; margin: 30px 0;">`;
    
    appState.extractedData.forEach((item, index) => {
        html += `<div style="page-break-inside: avoid; margin-bottom: 30px;">`;
        html += `<h2 style="color: #4f46e5; font-size: 16px; margin-bottom: 10px;">Document ${index + 1}: ${item.fileName}</h2>`;
        html += `<p><strong>Page:</strong> ${item.pageNumber}</p>`;
        html += `<p><strong>Confidence:</strong> ${item.confidence}%</p>`;
        html += `<h3 style="color: #333; font-size: 14px; margin-top: 15px; margin-bottom: 10px;">Extracted Fields:</h3>`;
        html += '<table style="width: 100%; border-collapse: collapse; margin-bottom: 15px;">';
        
        Object.entries(item.extractedFields).forEach(([field, value]) => {
            html += `<tr style="border-bottom: 1px solid #eee;">`;
            html += `<td style="padding: 8px; background-color: #f5f3ff; color: #4f46e5; font-weight: bold; width: 30%;">${field}</td>`;
            html += `<td style="padding: 8px;">${value}</td>`;
            html += `</tr>`;
        });
        
        html += '</table>';
        html += `<h3 style="color: #333; font-size: 14px; margin-top: 15px; margin-bottom: 10px;">Raw Text:</h3>`;
        html += `<p style="background-color: #f9f9f9; padding: 10px; border-left: 3px solid #4f46e5; line-height: 1.6; white-space: pre-wrap;">${item.textContent}</p>`;
        html += `<hr style="border: 1px solid #ddd; margin: 30px 0;">`;
        html += '</div>';
    });
    
    element.innerHTML = html;
    
    const opt = {
        margin: 10,
        filename: `extracted-data-${new Date().toISOString().slice(0, 10)}.pdf`,
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: { scale: 2 },
        jsPDF: { orientation: 'portrait', unit: 'mm', format: 'a4' }
    };
    
    html2pdf().set(opt).from(element).save();
}

/**
 * Simulate document processing
 * In a real application, this would send files to a backend API
 */
async function processFiles() {
    if (appState.files.length === 0 || appState.isProcessing) {
        return;
    }

    appState.isProcessing = true;
    DOM.processBtn.disabled = true;
    DOM.processBtn.innerHTML = '<i data-lucide="loader"></i><span>Processing...</span>';

    // Simulate processing delay (2 seconds)
    return new Promise(resolve => {
        setTimeout(() => {
            appState.isProcessing = false;
            DOM.processBtn.disabled = false;
            DOM.processBtn.innerHTML = '<i data-lucide="zap"></i><span>Extract Data</span>';
            
            // Generate and store extracted data
            appState.extractedData = generateExtractedData();
            
            rerenderIcons();

            // Show results
            showResults();
            resolve();
        }, 2000);
    });
}

// ============================================================================
// Event Listeners - Drag and Drop
// ============================================================================

/**
 * Handle drag over event
 * Highlights the drop zone when files are dragged over it
 */
DOM.dropZone.addEventListener('dragover', (e) => {
    e.preventDefault();
    e.stopPropagation();
    DOM.dropZone.classList.add('drag-over');
});

/**
 * Handle drag leave event
 * Removes highlight when files leave the drop zone
 */
DOM.dropZone.addEventListener('dragleave', (e) => {
    e.preventDefault();
    e.stopPropagation();
    DOM.dropZone.classList.remove('drag-over');
});

/**
 * Handle drop event
 * Process dropped files
 */
DOM.dropZone.addEventListener('drop', (e) => {
    e.preventDefault();
    e.stopPropagation();
    DOM.dropZone.classList.remove('drag-over');

    const fileList = e.dataTransfer.files;
    handleFiles(fileList);
});

// ============================================================================
// Event Listeners - File Input
// ============================================================================

/**
 * Handle upload button click
 * Triggers file input dialog
 */
DOM.uploadBtn.addEventListener('click', () => {
    DOM.fileInput.click();
});

/**
 * Handle file input change event
 * Triggered when user selects files via dialog
 */
DOM.fileInput.addEventListener('change', (e) => {
    handleFiles(e.target.files);
    // Reset input so same file can be selected again
    e.target.value = '';
});

// ============================================================================
// Event Listeners - Action Buttons
// ============================================================================

/**
 * Handle process button click
 * Initiate document extraction
 */
DOM.processBtn.addEventListener('click', processFiles);

/**
 * Handle clear button click
 * Remove all uploaded files
 */
DOM.clearBtn.addEventListener('click', () => {
    clearAllFiles();
});

/**
 * Handle new upload button click
 * Return to upload area after processing
 */
DOM.newUploadBtn.addEventListener('click', () => {
    clearAllFiles();
});

/**
 * Handle error close button click
 * Manually dismiss error message
 */
DOM.errorClose.addEventListener('click', hideError);

// ============================================================================
// Event Listeners - Export Buttons
// ============================================================================

/**
 * Handle CSV export button click
 */
document.getElementById('exportCSV').addEventListener('click', () => {
    exportToCSV();
});

/**
 * Handle JSON export button click
 */
document.getElementById('exportJSON').addEventListener('click', () => {
    exportToJSON();
});

/**
 * Handle TXT export button click
 */
document.getElementById('exportTXT').addEventListener('click', () => {
    exportToTXT();
});

/**
 * Handle PDF export button click
 */
document.getElementById('exportPDF').addEventListener('click', () => {
    exportToPDF();
});

// ============================================================================
// Initialization
// ============================================================================

/**
 * Initialize the application
 * Set up everything when DOM is ready
 */
function initializeApp() {
    console.log('DocExtract - Document OCR Tool Initialized');
    
    // Initialize icons
    initializeIcons();
    
    // Set initial UI visibility
    updateUIVisibility();
}

// Start app when DOM is fully loaded
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initializeApp);
} else {
    // DOM is already loaded (happens in some cases)
    initializeApp();
}
