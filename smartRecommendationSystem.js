// Part 2 Task 2: Import and Initialize
const fs = require('fs');
const pdfParse = require('pdf-parse');
const { HfInference } = require('@huggingface/inference');
const readline = require('readline');
const { ChromaClient } = require('chromadb');
const jobPostings = require('./jobPostings.js');

// Create Hugging Face instance
const hf = new HfInference(''); // Replace with your actual API key

// Initialize database and collection name
const collectionName = 'resume_job_collection';
const client = new ChromaClient();

// Part 2 Task 3: A. Extract text from the PDF
async function extractTextFromPDF(filePath) {
    try {
        const dataBuffer = fs.readFileSync(filePath);
        const data = await pdfParse(dataBuffer);
        
        // Normalize text: replace newlines and multiple spaces with single space
        const normalizedText = data.text
            .replace(/\n/g, ' ')
            .replace(/\s+/g, ' ')
            .trim();
            
        return normalizedText;
    } catch (error) {
        console.error('Error extracting text from PDF:', error.message);
        throw error;
    }
}

// Part 2 Task 3: B. Generate embeddings
async function generateEmbeddings(text) {
    try {
        const results = await hf.featureExtraction({
            model: 'sentence-transformers/all-MiniLM-L6-v2',
            inputs: text
        });
        
        // FIX: Ensure embeddings are in the correct format for ChromaDB
        if (Array.isArray(results) && Array.isArray(results[0])) {
            return results;
        } else if (Array.isArray(results)) {
            return [results];
        } else {
            throw new Error('Unexpected embedding format');
        }
    } catch (error) {
        console.error('Error generating embeddings:', error.message);
        throw error;
    }
}

// Part 2 Task 4: A. Prompt for user input
function promptUserInput() {
    const rl = readline.createInterface({
        input: process.stdin,
        output: process.stdout
    });
    
    return new Promise((resolve) => {
        rl.question('Please enter the path to your resume PDF file: ', (filePath) => {
            rl.close();
            resolve(filePath.trim());
        });
    });
}

// Part 2 Task 4: B. Extract from PDF
async function extractFromPDF(filePath) {
    try {
        const text = await extractTextFromPDF(filePath);
        return text;
    } catch (error) {
        console.error('Error in extractFromPDF:', error.message);
        throw error;
    }
}

// Part 2 Task 5: Store Embeddings
async function storeEmbeddings(jobPostings) {
    const jobEmbeddings = [];
    
    // Create metadata with actual content instead of empty objects
    const metadatas = jobPostings.map((job, index) => ({
        jobId: index.toString(),
        jobTitle: job.jobTitle,
        company: job.company
    }));
    
    // Iterate over job postings and generate embeddings
    for (const job of jobPostings) {
        // Combine relevant fields for embedding
        const jobText = `${job.jobTitle} ${job.jobDescription} ${job.jobResponsibilities} ${job.preferredQualifications}`.toLowerCase();
        const embedding = await generateEmbeddings(jobText);
        jobEmbeddings.push(embedding[0]);
    }
    
    // Create unique IDs based on index
    const ids = jobPostings.map((_, index) => index.toString());
    
    // Map job titles for documents
    const jobTexts = jobPostings.map(job => job.jobTitle);
    
    try {
        // Get or create collection
        const collection = await client.getOrCreateCollection({
            name: collectionName
        });
        
        // Add embeddings to collection
        await collection.add({
            ids: ids,
            documents: jobTexts,
            embeddings: jobEmbeddings,
            metadatas: metadatas
        });
        
        console.log('Stored embeddings in Chroma DB successfully.');
    } catch (error) {
        console.error('Error storing embeddings in Chroma DB:', error);
        throw error;
    }
}

// Part 2 Task 6: Create the Main Function
async function main() {
    try {
        console.log('=== Smart Job Recommendation System ===\n');
        
        // Store job embeddings first
        console.log('Storing job postings in database...');
        await storeEmbeddings(jobPostings);
        
        // Prompt user for PDF path
        const filePath = await promptUserInput();
        
        // Extract text from PDF
        console.log('\nExtracting text from resume...');
        const text = await extractTextFromPDF(filePath);
        console.log('Resume text extracted successfully.');
        console.log(`Extracted text preview: ${text.substring(0, 200)}...\n`);
        
        // Generate embeddings for resume
        console.log('Generating embeddings for resume...');
        const resumeEmbedding = await generateEmbeddings(text);
        
        // Retrieve collection
        const collection = await client.getOrCreateCollection({
            name: collectionName
        });
        
        // Query for top 5 similar jobs
        console.log('Searching for matching jobs...\n');
        
        const results = await collection.query({
            queryEmbeddings: resumeEmbedding,
            nResults: 5
        });
        
        // Check if results exist
        if (!results || !results.ids || results.ids.length === 0 || results.ids[0].length === 0 || results.ids[0][0] === '') {
            console.log('No matching jobs found.');
            return;
        }
        
        // Display top 5 recommendations
        console.log('=== Top 5 Job Recommendations Based on Your Resume ===\n');
        
        results.ids[0].forEach((id, index) => {
            const jobIndex = parseInt(id);
            const job = jobPostings[jobIndex];
            
            if (job) {
                console.log(`\n--- Recommendation ${index + 1} ---`);
                console.log(`Job Title: ${job.jobTitle}`);
                console.log(`Company: ${job.company}`);
                console.log(`Location: ${job.location}`);
                console.log(`Job Type: ${job.jobType}`);
                console.log(`Salary: ${job.salary}`);
                
                // FIX: Handle non-string description
                const description = typeof job.jobDescription === 'string' ? job.jobDescription : JSON.stringify(job.jobDescription);
                console.log(`Description: ${description.substring(0, 200)}...`);
                
                // FIX: Handle non-string responsibilities
                let responsibilities = '';
                if (typeof job.jobResponsibilities === 'string') {
                    responsibilities = job.jobResponsibilities;
                } else if (Array.isArray(job.jobResponsibilities)) {
                    responsibilities = job.jobResponsibilities.join(', ');
                } else if (job.jobResponsibilities) {
                    responsibilities = JSON.stringify(job.jobResponsibilities);
                } else {
                    responsibilities = 'Not specified';
                }
                console.log(`Responsibilities: ${responsibilities.substring(0, 150)}...`);
                
                if (results.distances && results.distances[0]) {
                    console.log(`Match Score: ${results.distances[0][index].toFixed(4)}`);
                }
                console.log(`Application Deadline: ${job.applicationDeadline}`);
                console.log('----------------------------------------');
            }
        });
        
    } catch (error) {
        console.error('Error in main function:', error.message);
        throw error;
    }
}

// Execute main function
main();