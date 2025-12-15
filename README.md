# PDF Splitter Service

Express TypeScript service that accepts multiple PDF files, splits them into individual pages, and returns them in a ZIP file.

## Features

- Upload multiple PDF files
- Automatically splits each PDF into individual pages
- Names pages as `filename-page1.pdf`, `filename-page2.pdf`, etc.
- Returns all pages in a single ZIP file

## Installation

```bash
npm install
```

## Usage

### Development

```bash
npm run dev
```

### Production

```bash
npm run build
npm start
```

The server will start on `http://localhost:3000` by default.

## API Endpoint

### POST /split-pdfs

Upload one or more PDF files to split them into individual pages.

**Request:**
- Method: POST
- Content-Type: multipart/form-data
- Field name: `pdfs` (can upload multiple files)

**Response:**
- Content-Type: application/zip
- Returns a ZIP file containing all split pages

**Example using curl:**

```bash
curl -X POST -F "pdfs=@pdf1.pdf" -F "pdfs=@pdf2.pdf" http://localhost:3000/split-pdfs -o split-pdfs.zip
```

**Example using Postman:**
1. Set method to POST
2. Set URL to `http://localhost:3000/split-pdfs`
3. Go to Body tab
4. Select form-data
5. Add key `pdfs` with type `File`
6. Select one or more PDF files
7. Send request
8. Download the ZIP file

## Example

If you upload:
- `pdf1.pdf` (3 pages)
- `pdf2.pdf` (2 pages)

You'll get a ZIP file containing:
- `pdf1-page1.pdf`
- `pdf1-page2.pdf`
- `pdf1-page3.pdf`
- `pdf2-page1.pdf`
- `pdf2-page2.pdf`

## Environment Variables

- `PORT` - Server port (default: 3000)
# pdf-splitAndMerge
