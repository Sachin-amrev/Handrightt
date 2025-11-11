// External library CDN (include in HTML):
// <script src="https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js"></script>

(function() {
  'use strict';

  // DOM elements
  const fileInput = document.getElementById('fileInput');
  const textInput = document.getElementById('textInput');
  const fontSelect = document.getElementById('fontSelect');
  const previewCanvas = document.getElementById('previewCanvas');
  const generateBtn = document.getElementById('generateBtn');
  const downloadArea = document.getElementById('downloadArea');
  const imagePreview = document.getElementById('imagePreview');
  const previewContainer = document.querySelector('.preview-canvas-container');

  // State
  let uploadedImage = null;
  let ctx = null;

  // Initialize
  function init() {
    if (previewCanvas) {
      ctx = previewCanvas.getContext('2d');
      setupCanvas();
    }

    // Event listeners
    if (fileInput) {
      fileInput.addEventListener('change', handleFileUpload);
    }

    if (textInput) {
      textInput.addEventListener('input', debounce(updatePreview, 300));
    }

    if (fontSelect) {
      fontSelect.addEventListener('change', updatePreview);
    }

    if (generateBtn) {
      generateBtn.addEventListener('click', handleGeneratePDF);
    }
  }

  // Setup canvas
  function setupCanvas() {
    if (!previewCanvas || !ctx) return;
    
    previewCanvas.width = 600;
    previewCanvas.height = 800;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, previewCanvas.width, previewCanvas.height);
  }

  // Handle file upload
  function handleFileUpload(event) {
    const file = event.target.files[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      showError('Please upload a valid image file.');
      return;
    }

    const reader = new FileReader();
    reader.onload = function(e) {
      uploadedImage = new Image();
      uploadedImage.onload = function() {
        updatePreview();
      };
      uploadedImage.src = e.target.result;
      
      // Show image preview
      if (imagePreview) {
        imagePreview.src = e.target.result;
        imagePreview.style.display = 'block';
      }
    };
    reader.onerror = function() {
      showError('Error reading file. Please try again.');
    };
    reader.readAsDataURL(file);
  }

  // Update preview canvas
  function updatePreview() {
    if (!ctx || !previewCanvas) return;

    // Clear canvas
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, previewCanvas.width, previewCanvas.height);

    // Draw uploaded image if available
    if (uploadedImage) {
      const maxWidth = previewCanvas.width - 40;
      const maxHeight = previewCanvas.height / 2;
      let imgWidth = uploadedImage.width;
      let imgHeight = uploadedImage.height;

      const scale = Math.min(maxWidth / imgWidth, maxHeight / imgHeight, 1);
      imgWidth *= scale;
      imgHeight *= scale;

      const x = (previewCanvas.width - imgWidth) / 2;
      const y = 20;

      ctx.drawImage(uploadedImage, x, y, imgWidth, imgHeight);
    }

    // Draw text
    const text = textInput ? textInput.value : '';
    if (text.trim()) {
      const selectedFont = fontSelect ? fontSelect.value : 'Arial';
      const fontSize = 16;
      const lineHeight = fontSize * 1.5;
      const padding = 20;
      const maxWidth = previewCanvas.width - (padding * 2);
      const startY = uploadedImage ? (uploadedImage.height * (previewCanvas.width / uploadedImage.width) * 0.5) + 60 : padding;

      ctx.fillStyle = '#000000';
      ctx.font = `${fontSize}px ${selectedFont}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';

      const words = text.split(' ');
      let currentLine = '';
      let y = startY;

      words.forEach((word, index) => {
        const testLine = currentLine + (currentLine ? ' ' : '') + word;
        const metrics = ctx.measureText(testLine);
        const testWidth = metrics.width;

        if (testWidth > maxWidth && currentLine) {
          ctx.fillText(currentLine, padding, y);
          y += lineHeight;
          currentLine = word;
        } else {
          currentLine = testLine;
        }

        // Handle last line
        if (index === words.length - 1) {
          ctx.fillText(currentLine, padding, y);
        }

        // Prevent overflow
        if (y > previewCanvas.height - padding) {
          return;
        }
      });
    }
  }

  // Generate PDF
  async function handleGeneratePDF() {
    if (!previewCanvas) {
      showError('Canvas not available.');
      return;
    }

    // Validation
    const text = textInput ? textInput.value.trim() : '';
    if (!text && !uploadedImage) {
      showError('Please upload an image or enter text to generate PDF.');
      return;
    }

    // Check for jsPDF
    if (typeof window.jspdf === 'undefined') {
      showError('PDF library not loaded. Please include jsPDF in your HTML.');
      return;
    }

    try {
      setLoading(true);
      clearMessages();

      // Convert canvas to image
      const canvasDataUrl = previewCanvas.toDataURL('image/png', 1.0);

      // Create PDF
      const { jsPDF } = window.jspdf;
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
      });

      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = pdf.internal.pageSize.getHeight();
      const imgWidth = pdfWidth - 20;
      const imgHeight = (previewCanvas.height / previewCanvas.width) * imgWidth;

      // Add image to PDF
      pdf.addImage(canvasDataUrl, 'PNG', 10, 10, imgWidth, imgHeight);

      // Generate blob and create download link
      const pdfBlob = pdf.output('blob');
      const url = URL.createObjectURL(pdfBlob);
      
      createDownloadLink(url, 'handwriting-demo.pdf');
      showSuccess('PDF generated successfully!');

    } catch (error) {
      console.error('PDF generation error:', error);
      showError('Failed to generate PDF. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  // Create download link
  function createDownloadLink(url, filename) {
    if (!downloadArea) return;

    // Remove existing link
    downloadArea.innerHTML = '';

    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.className = 'download-link';
    link.textContent = 'Download PDF';
    link.style.display = 'inline-block';

    // Clean up URL after download
    link.addEventListener('click', function() {
      setTimeout(() => {
        URL.revokeObjectURL(url);
      }, 100);
    });

    downloadArea.appendChild(link);
  }

  // Set loading state
  function setLoading(loading) {
    if (generateBtn) {
      generateBtn.disabled = loading;
      generateBtn.textContent = loading ? 'Generating PDF...' : 'Generate PDF';
    }

    if (previewContainer) {
      previewContainer.classList.toggle('loading', loading);
    }
  }

  // Show error message
  function showError(message) {
    clearMessages();
    const errorDiv = document.createElement('div');
    errorDiv.className = 'error-message';
    errorDiv.textContent = message;
    
    if (generateBtn && generateBtn.parentNode) {
      generateBtn.parentNode.insertBefore(errorDiv, generateBtn.nextSibling);
    }
  }

  // Show success message
  function showSuccess(message) {
    clearMessages();
    const successDiv = document.createElement('div');
    successDiv.className = 'success-message';
    successDiv.textContent = message;
    
    if (generateBtn && generateBtn.parentNode) {
      generateBtn.parentNode.insertBefore(successDiv, generateBtn.nextSibling);
    }
  }

  // Clear messages
  function clearMessages() {
    const messages = document.querySelectorAll('.error-message, .success-message');
    messages.forEach(msg => msg.remove());
  }

  // Debounce utility
  function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
      const later = () => {
        clearTimeout(timeout);
        func(...args);
      };
      clearTimeout(timeout);
      timeout = setTimeout(later, wait);
    };
  }

  // Initialize when DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();

