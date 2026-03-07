/* ============================================================================
   DOCEXTRACT - Modern SaaS Document Upload Tool
   Vanilla JavaScript - Modular & Beginner Friendly
   ============================================================================ */

// ============================================================================
// Configuration & Constants
// ============================================================================

const CONFIG = {
    ALLOWED_EXTENSIONS: ['pdf', 'png', 'jpg', 'jpeg', 'webp', 'bmp', 'gif', 'txt', 'csv', 'docx'],
    MAX_FILE_SIZE: 25 * 1024 * 1024, // 25MB
    FILE_ICONS: {
        'pdf':  'file-pdf',
        'png':  'image', 'jpg': 'image', 'jpeg': 'image', 'webp': 'image', 'bmp': 'image', 'gif': 'image',
        'txt':  'file-text', 'csv': 'file-spreadsheet', 'docx': 'file-text'
    },
    MESSAGES: {
        INVALID_TYPE: 'Unsupported file type. Supported: PDF, Images (PNG/JPG/WEBP/BMP/GIF), TXT, CSV, DOCX.',
        INVALID_SIZE: 'File is too large. Maximum file size is 25MB.',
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
    errorClose: document.getElementById('errorClose'),

    // Module 2 — OCR elements
    ocrStatusCard: document.getElementById('ocrStatusCard'),
    ocrStatusText: document.getElementById('ocrStatusText'),
    ocrStatusFile: document.getElementById('ocrStatusFile'),
    ocrOutputCard: document.getElementById('ocrOutputCard'),
    ocrTextarea: document.getElementById('ocrTextarea'),
    ocrCharCount: document.getElementById('ocrCharCount'),
    copyBtn: document.getElementById('copyBtn')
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
    const ext = file.name.split('.').pop().toLowerCase();
    return CONFIG.FILE_ICONS[ext] || 'file';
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

    // Auto-trigger extraction on the most recently added valid file
    const validFiles = Array.from(fileList).filter(f => isFileTypeAllowed(f) && isFileSizeAllowed(f));
    if (validFiles.length > 0) {
        processFile(validFiles[validFiles.length - 1]);
    }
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
    appState.extractedData = null;
    updateFilesList();
    updateUIVisibility();
    hideResults();
    DOM.ocrOutputCard.style.display = 'none';
    DOM.ocrStatusCard.style.display = 'none';
    DOM.ocrTextarea.value = '';
    DOM.ocrCharCount.textContent = '0 characters';
    removePDFNotice();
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
 * Get the base filename for exports from the uploaded file name.
 * e.g. "photo.jpg" → "photo(extracted)"
 */
function getExportBaseName() {
    if (appState.extractedData && appState.extractedData[0]) {
        const name = appState.extractedData[0].fileName;
        return name.replace(/\.[^/.]+$/, '') + '(extracted)';
    }
    return 'extracted';
}

/**
 * Clean raw OCR text:
 * - Strip decorative/noise symbols
 * - Remove lines with too few real characters
 * - Normalize whitespace and blank lines
 *
 * @param {string} text - Raw OCR text from Tesseract
 * @returns {string} Cleaned readable text
 */
function cleanOCRText(text) {
    return text
        .split('\n')
        .map(line =>
            line
                // Remove common OCR noise symbols
                .replace(/[«»©®™•|~\\^`<>{}[\]]/g, '')
                // Collapse multiple spaces
                .replace(/\s{2,}/g, ' ')
                .trim()
        )
        .filter(line => {
            if (line.length < 2) return false;
            const alphaCount = (line.match(/[a-zA-Z0-9]/g) || []).length;
            // Keep if at least 35% of chars are alphanumeric
            return alphaCount / line.length >= 0.35;
        })
        .join('\n')
        .replace(/\n{3,}/g, '\n\n')
        .trim();
}

/**
 * Smart entity extractor — detects important information patterns from OCR text
 * without relying on hardcoded field names.
 *
 * Detection layers:
 *   1. Regex entity detection (phone, email, date, amount, URL, pincode)
 *   2. Name / address from labelled lines (heuristic)
 *   3. Explicit "Label: Value" pairs from remaining lines
 *   4. Fallback: plain numbered lines if nothing else matched
 *
 * @param {string} cleanText - Cleaned OCR text
 * @returns {Object} Structured key-value object
 */
function extractEntities(cleanText) {
    const entities = {};
    const lines = cleanText.split('\n').map(l => l.trim()).filter(Boolean);

    // ── 1. PHONE ──────────────────────────────────────────────────────────────
    // Matches 10-digit Indian, +91 prefix, international (xxx-xxx-xxxx), or 7+ digit standalone
    const phoneMatches = cleanText.match(
        /\b(\+?91[\s\-]?)?[6-9]\d{9}\b|\b\+?1?[\s\-]?\(?\d{3}\)?[\s\-]?\d{3}[\s\-]?\d{4}\b|\b\d{7,8}\b/g
    );
    if (phoneMatches) {
        const unique = [...new Set(phoneMatches.map(p => p.replace(/[\s\-]/g, '')))];
        entities['Phone'] = unique.join(' / ');
    }

    // ── 2. EMAIL ──────────────────────────────────────────────────────────────
    const emailMatches = cleanText.match(/[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}/g);
    if (emailMatches) {
        entities['Email'] = [...new Set(emailMatches)].join(', ');
    }

    // ── 3. DATE ───────────────────────────────────────────────────────────────
    // DD/MM/YYYY, DD-MM-YYYY, YYYY-MM-DD, "Jan 12 2024", "12 January 2024"
    const dateMatches = cleanText.match(
        /\b\d{1,2}[\/\-.]\d{1,2}[\/\-.]\d{2,4}\b|\b\d{4}[\/\-]\d{2}[\/\-]\d{2}\b|\b(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s+\d{1,2},?\s+\d{4}\b|\b\d{1,2}\s+(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s+\d{4}\b/gi
    );
    if (dateMatches) {
        entities['Date'] = [...new Set(dateMatches)].join(', ');
    }

    // ── 4. AMOUNT / MONEY ─────────────────────────────────────────────────────
    const amountMatches = cleanText.match(
        /[$₹£€¥]\s?\d[\d,]*(?:\.\d{1,2})?|\b\d[\d,]*(?:\.\d{1,2})?\s?(?:USD|INR|Rs\.?|Rupees?)\b/gi
    );
    if (amountMatches) {
        entities['Amount'] = [...new Set(amountMatches)].join(', ');
    }

    // ── 5. PIN / ZIP CODE ─────────────────────────────────────────────────────
    const pinMatch = cleanText.match(/\b[1-9]\d{5}\b|\b\d{5}(?:[-\s]\d{4})?\b/);
    if (pinMatch) {
        entities['PIN / ZIP'] = pinMatch[0];
    }

    // ── 6. WEBSITE / URL ──────────────────────────────────────────────────────
    const urlMatch = cleanText.match(/\b(?:https?:\/\/|www\.)[^\s,)]+/gi);
    if (urlMatch) {
        entities['Website'] = urlMatch[0];
    }

    // ── 7. NAME (label-based + title prefix) ──────────────────────────────────
    const nameFromLabel = cleanText.match(/(?:patient\s+)?name\s*[:\-]\s*([A-Za-z][A-Za-z\s.]{2,40})/i);
    const nameFromTitle = cleanText.match(/\b(?:Mr|Mrs|Ms|Dr|Prof)\.?\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+){0,3})/);
    if (nameFromLabel) entities['Name'] = nameFromLabel[1].trim();
    else if (nameFromTitle) entities['Name'] = nameFromTitle[0].trim();

    // ── 8. ADDRESS (label-based) ───────────────────────────────────────────────
    const addrFromLabel = cleanText.match(/(?:address|addr|location)\s*[:\-]\s*([^\n]+(?:\n[^\n]+){0,2})/i);
    if (addrFromLabel) {
        entities['Address'] = addrFromLabel[1].replace(/\n/g, ', ').trim();
    }

    // ── 9. REMAINING LABEL: VALUE PAIRS ───────────────────────────────────────
    const kvRegex = /^([A-Za-z][A-Za-z\s\/()]{1,35})[:\-–]\s*(.+)$/;
    const coveredKeys = ['phone','mobile','contact','email','mail','date','dob','birth',
                         'name','address','addr','amount','total','price','pin','zip'];

    lines.forEach(line => {
        const kvMatch = line.match(kvRegex);
        if (!kvMatch) return;
        const key = kvMatch[1].trim();
        const value = kvMatch[2].trim();
        const lower = key.toLowerCase().replace(/\s/g, '');
        const alreadyCovered = coveredKeys.some(k => lower.includes(k));
        if (!alreadyCovered && !entities[key]) {
            entities[key] = value;
        }
    });

    // ── 10. FALLBACK: plain lines ──────────────────────────────────────────────
    if (Object.keys(entities).length === 0) {
        lines.forEach((line, i) => {
            if (line) entities[`Line ${i + 1}`] = line;
        });
    }

    return entities;
}

/**
 * Export structured key-value data as CSV (Field, Value columns)
 */
function exportToCSV() {
    if (!appState.extractedData) return;
    const fields = appState.extractedData[0].extractedFields;
    const rows = Object.entries(fields)
        .map(([k, v]) => `"${k.replace(/"/g, '""')}","${String(v).replace(/"/g, '""')}"`)
        .join('\n');
    const csv = `"Field","Value"\n${rows}`;
    downloadFile(csv, `${getExportBaseName()}.csv`, 'text/csv');
}

/**
 * Export structured key-value data as JSON object
 */
function exportToJSON() {
    if (!appState.extractedData) return;
    const fields = appState.extractedData[0].extractedFields;
    const json = JSON.stringify(fields, null, 2);
    downloadFile(json, `${getExportBaseName()}.json`, 'application/json');
}

/**
 * Export structured key-value data as formatted plain text
 */
function exportToTXT() {
    if (!appState.extractedData) return;
    const fields = appState.extractedData[0].extractedFields;
    const txt = Object.entries(fields)
        .map(([k, v]) => `${k}: ${v}`)
        .join('\n');
    downloadFile(txt, `${getExportBaseName()}.txt`, 'text/plain');
}

/**
 * Export structured key-value data as a formatted PDF table.
 * Uses jsPDF text API directly — no html2canvas needed.
 */
function exportToPDF() {
    if (!appState.extractedData) return;

    const fields = appState.extractedData[0].extractedFields;
    const entries = Object.entries(fields);

    try {
        const JsPDF = (window.jspdf && window.jspdf.jsPDF) || window.jsPDF;
        if (!JsPDF) throw new Error('jsPDF not loaded');

        const doc = new JsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
        const pageW = doc.internal.pageSize.getWidth();
        const pageH = doc.internal.pageSize.getHeight();
        const margin = 15;
        const colField = margin;
        const colValue = margin + 70;
        const colEnd = pageW - margin;
        const rowH = 9;
        let y = margin;

        // Title
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(14);
        doc.setTextColor(79, 70, 229);
        doc.text('Extracted Data', margin, y);
        y += 10;

        // Table header
        doc.setFillColor(241, 245, 249);
        doc.rect(margin, y, colEnd - margin, rowH, 'F');
        doc.setFontSize(10);
        doc.setTextColor(100, 116, 139);
        doc.text('FIELD', colField + 2, y + 6);
        doc.text('VALUE', colValue + 2, y + 6);
        y += rowH;

        // Table rows
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(10);

        entries.forEach(([key, value], i) => {
            if (y + rowH > pageH - margin) {
                doc.addPage();
                y = margin;
            }
            // Alternating row background
            if (i % 2 === 0) {
                doc.setFillColor(248, 250, 252);
                doc.rect(margin, y, colEnd - margin, rowH, 'F');
            }
            // Border line
            doc.setDrawColor(226, 232, 240);
            doc.line(margin, y + rowH, colEnd, y + rowH);

            doc.setTextColor(15, 23, 42);
            doc.setFont('helvetica', 'bold');
            const keyLines = doc.splitTextToSize(key, 65);
            doc.text(keyLines[0], colField + 2, y + 6);

            doc.setFont('helvetica', 'normal');
            doc.setTextColor(71, 85, 105);
            const valLines = doc.splitTextToSize(String(value), colEnd - colValue - 2);
            doc.text(valLines[0], colValue + 2, y + 6);

            y += rowH;
        });

        doc.save(`${getExportBaseName()}.pdf`);
    } catch (e) {
        showError('PDF export failed. Please try TXT or CSV instead.');
    }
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
            
            // Use real OCR data if already extracted, otherwise fall back to sample data
            if (!appState.extractedData) {
                appState.extractedData = generateExtractedData();
            }
            
            rerenderIcons();

            // Show results
            showResults();
            resolve();
        }, 2000);
    });
}

// ============================================================================
// Module 2: Extraction Engine
// ============================================================================

// Set PDF.js worker
if (typeof pdfjsLib !== 'undefined') {
    pdfjsLib.GlobalWorkerOptions.workerSrc =
        'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
}

// Image types Tesseract.js can process
const OCR_IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp', 'image/bmp', 'image/gif'];

function isOCRSupported(file) {
    const ext = file.name.split('.').pop().toLowerCase();
    return OCR_IMAGE_TYPES.includes(file.type) || ['png','jpg','jpeg','webp','bmp','gif'].includes(ext);
}

function isPDF(file) {
    return file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
}

function isDocx(file) {
    return file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
        || file.name.toLowerCase().endsWith('.docx');
}

function isTextFile(file) {
    const ext = file.name.split('.').pop().toLowerCase();
    return file.type === 'text/plain' || file.type === 'text/csv' || ext === 'txt' || ext === 'csv';
}

/**
 * Extract text from a PDF using PDF.js.
 * First tries direct text extraction (works for text-based PDFs).
 * Falls back to rendering pages as images + Tesseract OCR (for scanned PDFs).
 */
async function extractFromPDF(file) {
    showOCRStatus('Reading PDF...', file.name);
    const arrayBuffer = await file.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;

    let fullText = '';
    for (let i = 1; i <= pdf.numPages; i++) {
        updateOCRStatus(`Reading page ${i} of ${pdf.numPages}...`);
        const page = await pdf.getPage(i);
        const content = await page.getTextContent();
        fullText += content.items.map(item => item.str).join(' ') + '\n';
    }

    if (fullText.trim()) return fullText.trim();

    // Scanned PDF fallback — render pages to canvas and OCR
    updateOCRStatus('Scanned PDF detected, running OCR...');
    let ocrText = '';
    const limit = Math.min(pdf.numPages, 5);
    for (let i = 1; i <= limit; i++) {
        updateOCRStatus(`OCR on page ${i} of ${limit}...`);
        const page = await pdf.getPage(i);
        const viewport = page.getViewport({ scale: 2 });
        const canvas = document.createElement('canvas');
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        await page.render({ canvasContext: canvas.getContext('2d'), viewport }).promise;
        const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
        const processed = await resizeImageForOCR(blob);
        const { data: { text } } = await Tesseract.recognize(processed, 'eng');
        ocrText += text + '\n';
    }
    return ocrText.trim();
}

/**
 * Extract text from a DOCX file using Mammoth.js.
 */
async function extractFromDOCX(file) {
    showOCRStatus('Reading document...', file.name);
    const arrayBuffer = await file.arrayBuffer();
    const result = await mammoth.extractRawText({ arrayBuffer });
    return result.value;
}

/**
 * Extract text from a plain TXT or CSV file using FileReader.
 */
function extractFromText(file) {
    showOCRStatus('Reading file...', file.name);
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = e => resolve(e.target.result);
        reader.onerror = () => reject(new Error('Failed to read file'));
        reader.readAsText(file);
    });
}

/**
 * Unified entry point — routes any uploaded file to the correct extractor,
 * then cleans, structures, and displays the result.
 */
async function processFile(file) {
    DOM.ocrOutputCard.style.display = 'none';
    DOM.ocrTextarea.value = '';
    DOM.ocrCharCount.textContent = '0 characters';
    removePDFNotice();
    appState.extractedData = null;

    try {
        let rawText = '';

        if (isOCRSupported(file)) {
            // Images use the full performOCR flow (handles its own status + appState)
            await performOCR(file);
            return;
        } else if (isPDF(file)) {
            rawText = await extractFromPDF(file);
        } else if (isDocx(file)) {
            rawText = await extractFromDOCX(file);
        } else if (isTextFile(file)) {
            rawText = await extractFromText(file);
        } else {
            showError('Cannot extract text from this file type.');
            return;
        }

        if (!rawText || !rawText.trim()) {
            showOCRResult('No readable text found in this file.');
            return;
        }

        const cleaned = cleanOCRText(rawText);
        const structured = extractEntities(cleaned);

        appState.extractedData = [{
            fileName: file.name,
            pageNumber: 1,
            textContent: cleaned,
            extractedFields: structured
        }];

        showOCRResult(cleaned);

    } catch (err) {
        console.error('Extraction error:', err);
        hideOCRStatus();
        showError('Failed to extract text from this file. Please try a different file.');
    }
}

/**
 * Show the OCR spinner / status card
 * @param {string} message - Status text shown next to spinner
 * @param {string} fileName - File name shown as subtitle
 */
function showOCRStatus(message, fileName = '') {
    DOM.ocrStatusText.textContent = message;
    DOM.ocrStatusFile.textContent = fileName;
    DOM.ocrStatusCard.style.display = 'flex';
    DOM.ocrOutputCard.style.display = 'none';
}

/**
 * Update the spinner status text during Tesseract progress callbacks
 * @param {string} message
 */
function updateOCRStatus(message) {
    DOM.ocrStatusText.textContent = message;
}

/** Hide the OCR spinner card */
function hideOCRStatus() {
    DOM.ocrStatusCard.style.display = 'none';
}

/**
 * Display extracted OCR text in the output card
 * @param {string} text - Raw text returned by Tesseract
 */
function showOCRResult(text) {
    hideOCRStatus();
    const display = text || '';
    DOM.ocrTextarea.value = display;
    DOM.ocrCharCount.textContent = `${display.length.toLocaleString()} characters`;
    DOM.ocrOutputCard.style.display = 'block';
    rerenderIcons();
}

/**
 * Show a friendly notice when the user uploads a PDF
 * (OCR only works on image files in Module 2)
 */
function showPDFNotice() {
    hideOCRStatus();
    DOM.ocrTextarea.value = '';
    DOM.ocrCharCount.textContent = '0 characters';

    // Replace textarea with a notice message inside the output card
    DOM.ocrOutputCard.style.display = 'block';

    // Inject the notice only if not already present
    let notice = DOM.ocrOutputCard.querySelector('.pdf-notice');
    if (!notice) {
        notice = document.createElement('div');
        notice.className = 'pdf-notice';
        notice.innerHTML = '<i data-lucide="info"></i><span>OCR currently supports image files (PNG, JPG, JPEG). PDF support will be added later.</span>';
        DOM.ocrTextarea.parentNode.insertBefore(notice, DOM.ocrTextarea);
        DOM.ocrTextarea.style.display = 'none';
    }

    rerenderIcons();
}

/**
 * Remove PDF notice and restore textarea (used when switching back to image uploads)
 */
function removePDFNotice() {
    const notice = DOM.ocrOutputCard.querySelector('.pdf-notice');
    if (notice) notice.remove();
    DOM.ocrTextarea.style.display = '';
}

/**
 * Preprocess image for OCR:
 * 1. Resize to max 1500px to speed up processing
 * 2. Convert to grayscale + boost contrast so text on colorful
 *    backgrounds (red, blue, gradients) is clearly readable by Tesseract
 *
 * @param {File} file - Original image file
 * @param {number} maxSize - Max width or height in pixels
 * @returns {Promise<Blob>} Preprocessed image blob
 */
function resizeImageForOCR(file, maxSize = 1500) {
    return new Promise((resolve) => {
        const img = new Image();
        const url = URL.createObjectURL(file);

        img.onload = () => {
            URL.revokeObjectURL(url);
            const { width, height } = img;

            const scale = (width > maxSize || height > maxSize)
                ? maxSize / Math.max(width, height)
                : 1;

            const canvas = document.createElement('canvas');
            canvas.width  = Math.round(width  * scale);
            canvas.height = Math.round(height * scale);

            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

            // Convert to grayscale + boost contrast via pixel manipulation
            const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const data = imageData.data;
            const contrast = 1.6; // 1 = no change, higher = more contrast

            for (let i = 0; i < data.length; i += 4) {
                // Grayscale using luminance formula
                const gray = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
                // Stretch values away from mid-point (128) to boost contrast
                const adjusted = Math.min(255, Math.max(0, (gray - 128) * contrast + 128));
                data[i] = data[i + 1] = data[i + 2] = adjusted;
            }

            ctx.putImageData(imageData, 0, 0);
            canvas.toBlob((blob) => resolve(blob), 'image/png');
        };

        img.onerror = () => { URL.revokeObjectURL(url); resolve(file); };
        img.src = url;
    });
}

/**
 * Core OCR function — runs Tesseract.js asynchronously on an image file.
 * Automatically called after image upload; no button click required.
 *
 * @param {File} imageFile - PNG / JPG / JPEG file to extract text from
 */
async function performOCR(imageFile) {
    removePDFNotice();

    showOCRStatus('Preparing image...', imageFile.name);

    // Downscale large phone photos before sending to Tesseract
    const imageSource = await resizeImageForOCR(imageFile);

    showOCRStatus('Initializing OCR engine...', imageFile.name);

    try {
        const { data: { text } } = await Tesseract.recognize(
            imageSource,
            'eng',
            {
                logger: (m) => {
                    // Map Tesseract status events to human-readable messages
                    if (m.status === 'loading tesseract core') {
                        updateOCRStatus('Loading OCR engine...');
                    } else if (m.status === 'initializing tesseract') {
                        updateOCRStatus('Initializing...');
                    } else if (m.status === 'loading language traineddata') {
                        updateOCRStatus('Loading language data...');
                    } else if (m.status === 'recognizing text') {
                        const pct = Math.round(m.progress * 100);
                        updateOCRStatus(`Extracting text... ${pct}%`);
                    }
                }
            }
        );

        const extracted = text.trim();

        if (!extracted) {
            showOCRResult('No readable text found in this image.\n\nThe image may be a photo without text, or the text quality may be too low for OCR to process.');
        } else {
            const cleaned = cleanOCRText(extracted);
            const structured = extractEntities(cleaned);

            appState.extractedData = [{
                fileName: imageFile.name,
                pageNumber: 1,
                textContent: cleaned,
                extractedFields: structured
            }];

            showOCRResult(cleaned);
        }

    } catch (error) {
        console.error('OCR error:', error);
        hideOCRStatus();
        showError('OCR failed. The image may be corrupted or in an unsupported format. Please try a different file.');
    }
}

/**
 * Copy extracted text to clipboard.
 * Falls back to execCommand if Clipboard API is unavailable.
 */
async function copyToClipboard() {
    const text = DOM.ocrTextarea.value;
    if (!text) return;

    try {
        await navigator.clipboard.writeText(text);
    } catch {
        // Clipboard API requires HTTPS — show an error if it fails
        showError('Copy failed. Please select the text manually and copy it.');
        return;
    }

    // Show "Copied!" feedback for 2 seconds
    DOM.copyBtn.classList.add('copied');
    DOM.copyBtn.innerHTML = '<i data-lucide="check"></i><span>Copied!</span>';
    rerenderIcons();

    setTimeout(() => {
        DOM.copyBtn.classList.remove('copied');
        DOM.copyBtn.innerHTML = '<i data-lucide="copy"></i><span>Copy</span>';
        rerenderIcons();
    }, 2000);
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
 * Handle copy-to-clipboard button click (Module 2)
 */
DOM.copyBtn.addEventListener('click', copyToClipboard);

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
