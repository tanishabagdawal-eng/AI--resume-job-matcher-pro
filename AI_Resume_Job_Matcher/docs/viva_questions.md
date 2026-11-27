# Viva Questions and Answers

**1. What is the objective of this project?**  
To analyze resume content, compare it with job requirements, identify relevant and missing skills, and help users review candidate-job fit.

**2. Where is AI/ML used?**  
Scikit-learn's TF-IDF vectorizer converts text into numerical vectors, and cosine similarity estimates how similar the resume and job description are. A skill matching layer gives interpretable skill coverage.

**3. What is TF-IDF?**  
Term Frequency-Inverse Document Frequency gives higher weight to terms that are important in a document but not common across all documents.

**4. What is cosine similarity?**  
It measures the cosine of the angle between two vectors. A higher value indicates more similar text direction.

**5. What is NLP?**  
Natural Language Processing is a field of AI that helps computers process and analyze human language.

**6. How are skills extracted?**  
The current prototype checks resume text against an editable skill dictionary. A more advanced version could use named-entity recognition or a trained skill extraction model.

**7. What is skill gap analysis?**  
It lists job-required skills that were not detected in the resume. It is a prompt for review, not proof that the candidate lacks a skill.

**8. Why use Flask?**  
Flask provides lightweight Python APIs and connects the frontend to the text-processing and ML code.

**9. Why use MySQL?**  
MySQL can persist structured records such as resumes, jobs, users and match history. SQLite is configured as the easy local default.

**10. Is the match score a hiring probability?**  
No. It is a heuristic similarity score. Human review and consistent, job-related criteria are necessary.
