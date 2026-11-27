# System Architecture

```text
Candidate / Recruiter
        |
        v
React Frontend (Vite)
  | upload / select / compare
  v
Flask REST API
  |----------------------|
  v                      v
PDF/DOCX/TXT parser    Resume & Job data
  |                      |
  v                      v
NLP skill extraction  Database (SQLite/MySQL)
  |
  v
TF-IDF Vectorization + Cosine Similarity
  |
  v
Skill overlap + gap analysis
  |
  v
Match report / Candidate ranking / History
```

## Matching logic
1. Extract text from the uploaded resume.
2. Normalize whitespace and identify known skills using a configurable skill dictionary.
3. Vectorize resume and job description using TF-IDF.
4. Calculate cosine similarity.
5. Calculate skill coverage: matched required skills divided by detected required skills.
6. Combine the two: 45% text similarity + 55% skill coverage.

The final score is a heuristic relevance score. It is not calibrated as a probability and must not be used as the sole basis for hiring.
