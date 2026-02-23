 I can't directly create downloadable files, but I can provide you with the complete markdown content that you can easily save yourself.

Here's the full content for your `README.md` file:

```markdown
# Job Recommendation System

A vector-based job recommendation system built with Node.js, ChromaDB, and Hugging Face AI models. The system provides intelligent job matching using natural language processing and semantic similarity search.

## Overview

This project consists of two recommendation systems:

- **Part 1: Text-Based Job Recommendation** (`jobRecommendationSystem.js`) - Search jobs using text queries with NLP classification
- **Part 2: PDF Resume Job Recommendation** (`smartRecommendationSystem.js`) - Upload a resume PDF and get matched jobs based on skills

## Features

- 🔍 **Semantic Search**: Uses sentence transformers for vector embeddings
- 🤖 **AI-Powered Classification**: BART-large-MNLI model for query understanding
- 📄 **PDF Resume Parsing**: Extract text from PDF resumes automatically
- 🎯 **Top-K Matching**: Returns top 5 most relevant job postings
- 🗄️ **Vector Database**: ChromaDB for efficient similarity search

## Technologies

- **Runtime**: Node.js v18+
- **Vector Database**: ChromaDB (Docker)
- **AI/ML**: Hugging Face Inference API
  - `sentence-transformers/all-MiniLM-L6-v2` for embeddings
  - `facebook/bart-large-mnli` for text classification
- **PDF Parsing**: pdf-parse
- **Languages**: JavaScript (ES6+)

## Project Structure

```
vectordb-project/
├── jobRecommendationSystem.js      # Part 1: Text-based search
├── smartRecommendationSystem.js   # Part 2: PDF resume search
├── jobPostings.js                 # Job dataset
├── testResume.pdf                 # Sample resume for testing
├── package.json
└── README.md
```

## Prerequisites

- Node.js v18 or higher
- Docker Desktop (for ChromaDB)
- Hugging Face API token ([Get one free](https://huggingface.co/settings/tokens))

## Installation

### 1. Clone or create project directory

```bash
mkdir vectordb-project
cd vectordb-project
```

### 2. Install dependencies

```bash
npm install chromadb @huggingface/inference pdf-parse
```

### 3. Start ChromaDB (Docker)

```bash
docker run -p 8000:8000 chromadb/chroma:latest
```

Keep this terminal open throughout the project.

### 4. Download dataset and test files

```bash
# Job postings data
wget https://cf-courses-data.s3.us.cloud-object-storage.appdomain.cloud/PuG2Nqinq_7G71t1NPOJeQ/jobPostings.js

# Test resume for Part 2
wget https://cf-courses-data.s3.us.cloud-object-storage.appdomain.cloud/4V1kcXr8NDjTN6Sof83-4w/testResume.pdf
```

### 5. Configure API key

Replace `YOUR_HUGGINGFACE_API_KEY` in both JavaScript files with your actual token:

```javascript
const hf = new HfInference('hf_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxx');
```

## Usage

### Part 1: Text-Based Job Search

Search for jobs using natural language queries:

```bash
node jobRecommendationSystem.js
```

**Example query** (pre-set in code):
```javascript
const query = "Creative Studio";
```

**Sample Output:**
```
=== Top Job Recommendations ===

--- Recommendation 1 ---
Job Title: UX/UI Designer
Company: Creative Solutions
Job Type: Full-Time
Location: Austin, TX
Description: Seeking a creative UX/UI Designer to craft intuitive interfaces...
Similarity Score: 0.2341
```

### Part 2: PDF Resume Job Search

Match jobs based on your resume:

```bash
node smartRecommendationSystem.js
```

**Interactive prompt:**
```
Please enter the path to your resume PDF file: testResume.pdf
```

**Sample Output:**
```
=== Top 5 Job Recommendations Based on Your Resume ===

--- Recommendation 1 ---
Job Title: MERN Stack Developer
Company: Tech Innovators inc
Location: San Francisco, CA (Remote)
Job Type: Full-Time
Salary: $90,000 - $120,000
Description: Looking for a MERN Stack Developer...
Responsibilities: Develop React components, Build Node.js APIs...
Match Score: 0.1847
Application Deadline: 2024-12-31
----------------------------------------
```

## System Architecture

### Data Flow

```
User Query/PDF → Text Extraction → Hugging Face Embeddings → 
ChromaDB Vector Search → Similarity Ranking → Top 5 Results
```

### Key Components

| Component | Function |
|-----------|----------|
| `generateEmbeddings()` | Converts text to 384-dimension vectors |
| `classifyText()` | BART model for query classification |
| `extractFilterCriteria()` | Extracts location, title, company, type |
| `performSimilaritySearch()` | Cosine similarity search in ChromaDB |
| `extractTextFromPDF()` | PDF text extraction and normalization |

## API Reference

### Part 1 Functions

| Function | Description |
|----------|-------------|
| `classifyText(word, labels)` | Zero-shot classification using BART |
| `extractFilterCriteria(query)` | Extract structured criteria from query |
| `generateEmbeddings(texts)` | Create vector embeddings |
| `performSimilaritySearch(collection, query, jobs)` | Vector similarity search |
| `main()` | Orchestrates the recommendation flow |

### Part 2 Functions

| Function | Description |
|----------|-------------|
| `extractTextFromPDF(filePath)` | Extract and normalize PDF text |
| `promptUserInput()` | CLI prompt for PDF path |
| `storeEmbeddings(jobs)` | Batch embed and store jobs |
| `main()` | Resume-based recommendation workflow |

## Data Schema

### Job Posting Object
```javascript
{
  jobId: "12345",
  jobTitle: "Software Engineer",
  company: "Tech Corp",
  location: "San Francisco, CA",
  jobType: "Full-Time",
  salary: "$100,000 - $150,000",
  jobDescription: "Develop scalable applications...",
  jobResponsibilities: ["Code review", "Architecture design"],
  preferredQualifications: "3+ years experience",
  applicationDeadline: "2024-12-31"
}
```

## Troubleshooting

### Common Issues

| Error | Solution |
|-------|----------|
| `Cannot instantiate collection` | Install `@chroma-core/default-embed` or ignore (embeddings provided directly) |
| `pdfParse is not a function` | Ensure `pdf-parse@1.1.1` is installed: `npm install pdf-parse@1.1.1` |
| `Expected metadata to be non-empty` | Metadata must have at least one property (e.g., `{jobId: "1"}`) |
| `e.every is not a function` | Embeddings must be 2D array: `[[0.1, 0.2, ...]]` |
| API rate limit | Wait 1 hour; Hugging Face free tier has hourly limits |

### Docker Issues

```bash
# Check if ChromaDB is running
docker ps

# Restart ChromaDB if needed
docker stop <container_id>
docker run -p 8000:8000 chromadb/chroma:latest
```

## Performance Notes

- **Embedding generation**: ~50-100ms per job posting
- **Batch storage**: Jobs are embedded sequentially to respect API limits
- **Query time**: <500ms for similarity search
- **Rate limiting**: Hugging Face free tier allows ~1000 requests/hour

## Future Enhancements

- [ ] Add support for MongoDB/PostgreSQL/Cassandra
- [ ] Implement filtering by salary range
- [ ] Add job application tracking
- [ ] Support for multiple resume formats (DOCX, TXT)
- [ ] Web interface using Express.js
- [ ] Caching layer for frequent queries

## License

This project is part of the Vector Databases course. Educational use only.

## Acknowledgments

- **Data**: IBM Skills Network Cloud IDE
- **Models**: Hugging Face `sentence-transformers/all-MiniLM-L6-v2` and `facebook/bart-large-mnli`
- **Vector DB**: ChromaDB team

---

**Author**: Richa Arora, Bethany Hudnutt  
**Course**: Vector Databases for AI Applications  
**Institution**: IBM / Coursera
```

---

**To save this file:**

1. **Option 1 - Terminal ( quickest )**:
   ```bash
   cat > README.md << 'EOF'
   [paste the content above here]
   EOF
   ```

2. **Option 2 - Using a text editor**:
   ```bash
   # Use nano
   nano README.md
   
   # Or use vim
   vim README.md
   
   # Or use VS Code
   code README.md
   ```

3. **Option 3 - Copy and paste**:
   - Select all the markdown content above
   - Create a new file in your IDE/text editor
   - Paste and save as `README.md`

The file will be saved in your `vectordb-project` directory alongside your other project files.