// Part 1 Task 1: C. Import necessary modules
const { ChromaClient } = require('chromadb');
const { HfInference } = require('@huggingface/inference');
const jobPostings = require('./jobPostings.js');

// Initialize Hugging Face inference client
const hf = new HfInference(''); // Replace with your actual API key

// Part 1 Task 1: E. Create the collection or table
const collectionName = 'job_collection';

// Part 1 Task 3: A. Create the function to classify text and add labels
async function classifyText(word, labels) {
    // Use zeroShotClassification instead of deprecated request method
    const response = await hf.zeroShotClassification({
        model: 'facebook/bart-large-mnli',
        inputs: word,
        parameters: {
            candidate_labels: labels
        }
    });
    
    // Debug: log the response structure
    console.log('Classification response:', JSON.stringify(response, null, 2));
    
    return response;
}

// Part 1 Task 3: B. Create a function to extract the criteria
async function extractFilterCriteria(query) {
    const criteria = {
        location: null,
        jobTitle: null,
        jobType: null,
        company: null
    };
    
    const labels = ['location', 'job title', 'company', 'job type'];
    const words = query.split(' ');
    
    for (const word of words) {
        try {
            const result = await classifyText(word, labels);
            
            // Handle different possible response structures
            let classification;
            if (Array.isArray(result)) {
                classification = result[0];
            } else if (result.labels && result.scores) {
                classification = result;
            } else {
                console.log('Unexpected response structure for word:', word);
                continue;
            }
            
            // Check if classification has the expected properties
            if (!classification.labels || !classification.scores) {
                console.log('Missing labels or scores for word:', word);
                continue;
            }
            
            // Find the label with highest score
            let highestScoreLabel = '';
            let highestScore = 0;
            
            for (let i = 0; i < classification.labels.length; i++) {
                if (classification.scores[i] > highestScore) {
                    highestScore = classification.scores[i];
                    highestScoreLabel = classification.labels[i];
                }
            }
            
            console.log(`Word "${word}": highest label="${highestScoreLabel}", score=${highestScore}`);
            
            // If score is greater than 0.5, update criteria
            if (highestScore > 0.5) {
                switch (highestScoreLabel) {
                    case 'location':
                        criteria.location = word;
                        break;
                    case 'job title':
                        criteria.jobTitle = word;
                        break;
                    case 'company':
                        criteria.company = word;
                        break;
                    case 'job type':
                        criteria.jobType = word;
                        break;
                }
            }
        } catch (error) {
            console.error(`Error classifying word "${word}":`, error.message);
            // Continue with next word even if one fails
            continue;
        }
    }
    
    return criteria;
}

// Part 1 Task 2: B. Create function to generate embeddings
async function generateEmbeddings(texts) {
    const results = await hf.featureExtraction({
        model: 'sentence-transformers/all-MiniLM-L6-v2',
        inputs: texts
    });
    return results;
}

// Part 1 Task 4: Create a function to perform the similarity search
async function performSimilaritySearch(collection, queryTerm, jobPostings) {
    try {
        // Generate embeddings for the query
        const queryEmbedding = await generateEmbeddings([queryTerm]);
        
        // Query the collection
        const results = await collection.query({
            queryEmbeddings: queryEmbedding,
            nResults: 3
        });
        
        // Handle no results
        if (!results || !results.ids || results.ids.length === 0 || results.ids[0].length === 0) {
            console.log('No similar results found.');
            return [];
        }
        
        // Map the top matching job postings
        const topJobPostings = results.ids[0].map((id, index) => {
            // Parse the index from the unique ID (format: "job_{index}")
            const jobIndex = parseInt(id.replace('job_', ''));
            const job = jobPostings[jobIndex];
            return {
                ...job,
                score: results.distances ? results.distances[0][index] : 0
            };
        }).filter(job => job.jobId !== undefined); // Filter out undefined matches
        
        // Sort by score (ascending order for cosine similarity)
        topJobPostings.sort((a, b) => a.score - b.score);
        
        return topJobPostings;
        
    } catch (error) {
        console.error('Error in similarity search:', error.message);
        return [];
    }
}

// Helper function to filter job postings based on criteria
function filterJobPostings(jobPostings, filterCriteria) {
    return jobPostings.filter(job => {
        let match = true;
        if (filterCriteria.location && !job.location.toLowerCase().includes(filterCriteria.location.toLowerCase())) {
            match = false;
        }
        if (filterCriteria.jobTitle && !job.jobTitle.toLowerCase().includes(filterCriteria.jobTitle.toLowerCase())) {
            match = false;
        }
        if (filterCriteria.company && !job.company.toLowerCase().includes(filterCriteria.company.toLowerCase())) {
            match = false;
        }
        if (filterCriteria.jobType && !job.jobType.toLowerCase().includes(filterCriteria.jobType.toLowerCase())) {
            match = false;
        }
        return match;
    });
}

// Main function
async function main() {
    // Part 1 Task 3: Include query variable
    const query = "Creative Studio";
    
    try {
        // Initialize ChromaDB client
        const client = new ChromaClient();
        
        // Delete existing collection if it exists (to avoid conflicts)
        try {
            await client.deleteCollection({ name: collectionName });
            console.log('Deleted existing collection.');
        } catch (e) {
            // Collection might not exist, that's fine
        }
        
        // Create or get collection
        const collection = await client.getOrCreateCollection({
            name: collectionName
        });
        
        console.log('Collection created/retrieved successfully.');
        
        // Part 1 Task 2: A. Create unique IDs
        const uniqueIds = new Set();
        
        jobPostings.forEach((job, index) => {
            let jobId = job.jobTitle.toString();
            
            // While loop to ensure uniqueness
            while (uniqueIds.has(jobId)) {
                jobId = `${job.jobTitle}_${index}`;
            }
            
            uniqueIds.add(jobId);
        });
        
        // Create text descriptions combining job details
        const jobTexts = jobPostings.map(job => 
            `${job.jobTitle} ${job.jobDescription} ${job.jobType} ${job.location}`
        );
        
        // Generate embeddings for all job texts
        console.log('Generating embeddings for job postings...');
        const embeddingsData = await generateEmbeddings(jobTexts);
        
        // Prepare metadata for each job
        const metadatas = jobPostings.map(job => ({
            jobId: job.jobId,
            company: job.company,
            location: job.location,
            jobType: job.jobType,
            salary: job.salary
        }));
        
        // Create unique IDs using index to avoid duplicates
        const ids = jobPostings.map((_, index) => `job_${index}`);
        
        // Add data to collection
        await collection.add({
            ids: ids,
            documents: jobTexts,
            embeddings: embeddingsData,
            metadatas: metadatas
        });
        
        console.log('Job postings added to collection successfully.');
        
        // Extract filter criteria from query
        console.log(`\nProcessing query: "${query}"`);
        const filterCriteria = await extractFilterCriteria(query);
        console.log('Extracted filter criteria:', filterCriteria);
        
        // Perform similarity search
        const initialResults = await performSimilaritySearch(collection, query, jobPostings);
        
        // Filter results based on extracted criteria
        const filteredResults = filterJobPostings(initialResults, filterCriteria);
        
        // Display top 3 results
        console.log('\n=== Top Job Recommendations ===\n');
        const resultsToShow = filteredResults.length > 0 ? filteredResults : initialResults;
        
        resultsToShow.slice(0, 3).forEach((job, index) => {
            console.log(`\n--- Recommendation ${index + 1} ---`);
            console.log(`Job Title: ${job.jobTitle}`);
            console.log(`Company: ${job.company}`);
            console.log(`Job Type: ${job.jobType}`);
            console.log(`Location: ${job.location}`);
            console.log(`Description: ${job.jobDescription.substring(0, 150)}...`);
            if (job.score !== undefined) {
                console.log(`Similarity Score: ${job.score.toFixed(4)}`);
            }
        });
        
    } catch (error) {
        console.error('Error in main function:', error.message);
        console.error(error.stack);
    }
}

// Execute main function
main();