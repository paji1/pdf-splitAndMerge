import express, { Request, Response } from 'express';
import multer from 'multer';
import { PDFDocument } from 'pdf-lib';
import archiver from 'archiver';
import path from 'path';
import fs from 'fs';

const app = express();
const PORT = process.env.PORT || 3000;

// Serve static files from public directory
app.use(express.static(path.join(__dirname, '../public')));

// Configure multer for file uploads
const upload = multer({
    storage: multer.memoryStorage(),
    fileFilter: (req, file, cb) => {
        if (file.mimetype === 'application/pdf') {
            cb(null, true);
        } else {
            cb(new Error('Only PDF files are allowed'));
        }
    },
});

// Function to split a PDF into individual pages
async function splitPdfIntoPages(
    pdfBuffer: Buffer,
    originalFileName: string
): Promise<{ name: string; data: Buffer }[]> {
    const pdfDoc = await PDFDocument.load(pdfBuffer);
    const pageCount = pdfDoc.getPageCount();
    const pages: { name: string; data: Buffer }[] = [];

    // Remove .pdf extension from filename
    const baseFileName = originalFileName.replace(/\.pdf$/i, '');

    for (let i = 0; i < pageCount; i++) {
        // Create a new PDF document for each page
        const newPdf = await PDFDocument.create();
        const [copiedPage] = await newPdf.copyPages(pdfDoc, [i]);
        newPdf.addPage(copiedPage);

        // Save the PDF
        const pdfBytes = await newPdf.save();

        // Create filename: pdf1-page1.pdf, pdf1-page2.pdf, etc.
        const pageFileName = `${baseFileName}-page${i + 1}.pdf`;

        pages.push({
            name: pageFileName,
            data: Buffer.from(pdfBytes),
        });
    }

    return pages;
}

// Function to merge multiple PDFs into one
async function mergePdfs(pdfBuffers: Buffer[]): Promise<Buffer> {
    const mergedPdf = await PDFDocument.create();

    for (const pdfBuffer of pdfBuffers) {
        const pdfDoc = await PDFDocument.load(pdfBuffer);
        const pageCount = pdfDoc.getPageCount();

        // Copy all pages from this PDF
        const copiedPages = await mergedPdf.copyPages(pdfDoc, [...Array(pageCount).keys()]);
        copiedPages.forEach((page) => {
            mergedPdf.addPage(page);
        });
    }

    const mergedPdfBytes = await mergedPdf.save();
    return Buffer.from(mergedPdfBytes);
}

// Endpoint to handle PDF merging
app.post('/merge-pdfs', upload.array('pdfs'), async (req: Request, res: Response) => {
    try {
        const files = req.files as Express.Multer.File[];

        if (!files || files.length === 0) {
            res.status(400).json({ error: 'No PDF files uploaded' });
            return;
        }

        if (files.length === 1) {
            res.status(400).json({ error: 'Please upload at least 2 PDF files to merge' });
            return;
        }

        // Collect all PDF buffers in the order they were uploaded
        const pdfBuffers = files.map(file => file.buffer);

        // Merge all PDFs
        const mergedPdfBuffer = await mergePdfs(pdfBuffers);

        // Set response headers
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', 'attachment; filename="merged.pdf"');

        // Send the merged PDF
        res.send(mergedPdfBuffer);

        console.log(`Successfully merged ${files.length} PDF(s) into one file`);
    } catch (error) {
        console.error('Error merging PDFs:', error);
        res.status(500).json({ error: 'Failed to merge PDF files' });
    }
});

// Endpoint to handle PDF splitting
app.post('/split-pdfs', upload.array('pdfs'), async (req: Request, res: Response) => {
    try {
        const files = req.files as Express.Multer.File[];

        if (!files || files.length === 0) {
            res.status(400).json({ error: 'No PDF files uploaded' });
            return;
        }

        // Process all PDFs and collect all pages
        const allPages: { name: string; data: Buffer }[] = [];

        for (const file of files) {
            const pages = await splitPdfIntoPages(file.buffer, file.originalname);
            allPages.push(...pages);
        }

        // Create a ZIP archive
        const archive = archiver('zip', {
            zlib: { level: 9 }, // Maximum compression
        });

        // Set response headers
        res.setHeader('Content-Type', 'application/zip');
        res.setHeader('Content-Disposition', 'attachment; filename="split-pdfs.zip"');

        // Pipe archive data to response
        archive.pipe(res);

        // Add all pages to the archive
        for (const page of allPages) {
            archive.append(page.data, { name: page.name });
        }

        // Finalize the archive
        await archive.finalize();

        console.log(`Successfully processed ${files.length} PDF(s) into ${allPages.length} page(s)`);
    } catch (error) {
        console.error('Error processing PDFs:', error);
        res.status(500).json({ error: 'Failed to process PDF files' });
    }
});

// Health check endpoint
app.get('/health', (req: Request, res: Response) => {
    res.json({ status: 'OK' });
});

// Root endpoint
app.get('/', (req: Request, res: Response) => {
    res.json({
        message: 'PDF Splitter Service',
        usage: 'POST /split-pdfs with multipart/form-data containing PDF files under "pdfs" field',
    });
});

app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
    console.log(`Upload PDFs to http://localhost:${PORT}/split-pdfs`);
});
