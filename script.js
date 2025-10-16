let pdfFile = null;
        let convertedPDF = null;
        
        
        const pdfFileInput = document.getElementById('pdfFile');
        const dropArea = document.getElementById('dropArea');
        const selectedFile = document.getElementById('selectedFile');
        const imagesPerPageInput = document.getElementById('imagesPerPage');
        const perPageValue = document.getElementById('perPageValue');
        const imageQualitySelect = document.getElementById('imageQuality');
        const convertBtn = document.getElementById('convertBtn');
        const progressContainer = document.getElementById('progressContainer');
        const progressFill = document.getElementById('progressFill');
        const progressPercent = document.getElementById('progressPercent');
        const previewContainer = document.getElementById('previewContainer');
        const previewImage = document.getElementById('previewImage');
        const downloadBtn = document.getElementById('downloadBtn');
        const gridPreview = document.querySelector('.grid-preview');
        
        
        pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/2.11.338/pdf.worker.min.js';
        
    
        pdfFileInput.addEventListener('change', handleFileSelect);
        imagesPerPageInput.addEventListener('input', updatePerPageValue);
        convertBtn.addEventListener('click', convertPDF);
        downloadBtn.addEventListener('click', downloadPDF);
        
        
        dropArea.addEventListener('dragover', (e) => {
            e.preventDefault();
            dropArea.style.borderColor = '#4361ee';
            dropArea.style.backgroundColor = 'rgba(67, 97, 238, 0.2)';
        });
        
        dropArea.addEventListener('dragleave', () => {
            dropArea.style.borderColor = '#4895ef';
            dropArea.style.backgroundColor = 'rgba(67, 97, 238, 0.1)';
        });
        
        dropArea.addEventListener('drop', (e) => {
            e.preventDefault();
            dropArea.style.borderColor = '#4895ef';
            dropArea.style.backgroundColor = 'rgba(67, 97, 238, 0.1)';
            
            if (e.dataTransfer.files.length) {
                pdfFileInput.files = e.dataTransfer.files;
                handleFileSelect({target: pdfFileInput});
            }
        });
        
        // Handling file selection
        function handleFileSelect(e) {
            const file = e.target.files[0];
            if (file && file.type === 'application/pdf') {
                pdfFile = file;
                convertBtn.disabled = false;
                
                // Update selected file display
                selectedFile.style.display = 'flex';
                selectedFile.querySelector('span').textContent = file.name;
                
                // Reset preview
                previewContainer.style.display = 'none';
            } else {
                alert('Please select a valid PDF file.');
                pdfFileInput.value = '';
                convertBtn.disabled = true;
                selectedFile.style.display = 'none';
            }
        }
        
        // Update images per page value display
        function updatePerPageValue() {
            const value = imagesPerPageInput.value;
            perPageValue.textContent = value;
            
            // Update grid preview
            gridPreview.innerHTML = '';
            for (let i = 0; i < value; i++) {
                const gridItem = document.createElement('div');
                gridItem.className = 'grid-item';
                gridItem.textContent = i + 1;
                gridPreview.appendChild(gridItem);
            }
        }
        
        // Convert PDF to image PDF
        async function convertPDF() {
            if (!pdfFile) {
                alert('Please select a PDF file first.');
                return;
            }
            
            try {
                // Show progress
                progressContainer.style.display = 'block';
                progressFill.style.width = '0%';
                progressPercent.textContent = '0%';
                convertBtn.disabled = true;
                previewContainer.style.display = 'none';
                
                // Read PDF file
                const arrayBuffer = await readFileAsArrayBuffer(pdfFile);
                
                // Load PDF document
                const pdfDoc = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
                const numPages = pdfDoc.numPages;
                
                // Initialize jsPDF
                const { jsPDF } = window.jspdf;
                const outputDoc = new jsPDF();
                
                // Get images per page and quality settings
                const imagesPerPage = parseInt(imagesPerPageInput.value);
                const quality = parseFloat(imageQualitySelect.value);
                
                // Process each page
                let currentPageImages = [];
                
                for (let i = 1; i <= numPages; i++) {
                    // Update progress
                    const progress = Math.round((i / numPages) * 100);
                    progressFill.style.width = `${progress}%`;
                    progressPercent.textContent = `${progress}%`;
                    
                    // Get page
                    const page = await pdfDoc.getPage(i);
                    const viewport = page.getViewport({ scale: 2.0 });
                    
                    // Create canvas for rendering
                    const canvas = document.createElement('canvas');
                    const context = canvas.getContext('2d');
                    canvas.height = viewport.height;
                    canvas.width = viewport.width;
                    
                    // Render page to canvas
                    await page.render({
                        canvasContext: context,
                        viewport: viewport
                    }).promise;
                    
                    // Get image data
                    const imageData = canvas.toDataURL('image/jpeg', quality);
                    currentPageImages.push(imageData);
                    
                    // Clean up
                    page.cleanup();
                    
                    // Check if we've reached the images per page limit
                    if (currentPageImages.length === imagesPerPage || i === numPages) {
                        // Add images to output PDF
                        addImagesToPDF(outputDoc, currentPageImages);
                        currentPageImages = [];
                        
                        // Add new page if there are more images
                        if (i < numPages) {
                            outputDoc.addPage();
                        }
                    }
                }
                
                // Save the converted PDF
                convertedPDF = outputDoc.output('blob');
                
                // Show preview and download button
                previewImage.src = URL.createObjectURL(convertedPDF);
                previewContainer.style.display = 'block';
                
                // Add active class for animation
                previewContainer.classList.add('active');
                
                // Scroll to preview
                previewContainer.scrollIntoView({ behavior: 'smooth' });
                
            } catch (error) {
                console.error('Conversion error:', error);
                alert('An error occurred during conversion. Please try again.');
            } finally {
                convertBtn.disabled = false;
            }
        }
        
        // Add images to PDF in a grid layout
        function addImagesToPDF(pdfDoc, images) {
            const imagesPerPage = images.length;
            const gridSize = Math.ceil(Math.sqrt(imagesPerPage));
            
            const pageWidth = pdfDoc.internal.pageSize.getWidth();
            const pageHeight = pdfDoc.internal.pageSize.getHeight();
            
            const cellWidth = pageWidth / gridSize;
            const cellHeight = pageHeight / gridSize;
            
            for (let i = 0; i < images.length; i++) {
                const row = Math.floor(i / gridSize);
                const col = i % gridSize;
                
                const x = col * cellWidth;
                const y = row * cellHeight;
                
                pdfDoc.addImage(
                    images[i],
                    'JPEG',
                    x + 2,
                    y + 2,
                    cellWidth - 4,
                    cellHeight - 4,
                    null,
                    'FAST'
                );
            }
        }
        
        // Download the converted PDF
        function downloadPDF() {
            if (!convertedPDF) {
                alert('No converted PDF available.');
                return;
            }
            
            const a = document.createElement('a');
            a.href = URL.createObjectURL(convertedPDF);
            a.download = 'converted-images.pdf';
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
        }
        
        // Helper function to read file as ArrayBuffer
        function readFileAsArrayBuffer(file) {
            return new Promise((resolve, reject) => {
                const reader = new FileReader();
                reader.onload = () => resolve(reader.result);
                reader.onerror = reject;
                reader.readAsArrayBuffer(file);
            });
        }
        
        // Initialize the grid preview
        updatePerPageValue();