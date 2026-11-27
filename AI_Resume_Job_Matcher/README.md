# AI Resume Analyzer & Job Matcher

A working starter project for analyzing resumes, matching them to job descriptions, identifying skill gaps, and comparing multiple candidates.

## Features
- Upload PDF, DOCX, or TXT resumes (including resumes belonging to other candidates, with their permission).
- Five built-in sample candidate profiles.
- Extract candidate details and technical skills.
- Match resumes to job descriptions using TF-IDF + cosine similarity, with an additional skill-overlap score.
- Show matched, missing, and additional skills for each candidate.
- Generate a Skill Improvement Plan for missing skills, with a suggested learning topic and hands-on next step.
- Compare multiple candidates against predefined or recruiter-entered custom job descriptions.
- Recruitment Analytics: total candidates, shortlisted/not shortlisted counts, average/highest/lowest ATS scores, shortlist rate, score distribution, and candidate-wise ATS score report.
- Best Candidate Recommendation: recommend the highest-ranked candidate meeting the 70% threshold; if nobody reaches it, identify the strongest available match and clearly flag that they are below threshold. Show evidence-based reasons.
- Keep uploaded resumes available for candidate comparison after a page refresh.
- Save analysis history in the database.
- React + Vite frontend and Flask REST API.
- SQLite works out of the box. MySQL schema and configuration are included.

> The match score is a text/skills similarity indicator, not a probability of hiring or a measure of a person's worth. Review candidates fairly and do not use protected or sensitive characteristics in screening.

## Requirements
- Python 3.10+
- Node.js 18+
- Optional: MySQL 8+

## 1. Start the backend (Windows PowerShell)
```powershell
cd backend
py -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
copy .env.example .env
python app.py
```
Backend runs at http://127.0.0.1:5000

If PowerShell blocks activation, run:
```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
.\venv\Scripts\Activate.ps1
```

## 2. Start the frontend (new terminal)
```powershell
cd frontend
npm install
npm run dev
```
Open the URL printed by Vite (usually http://localhost:5173).

## 3. MySQL (optional)
The app uses SQLite by default so it can run immediately without configuring MySQL.
To use MySQL:
1. Create a database named `resume_matcher`.
2. Run `database/schema.sql` in MySQL.
3. In `backend/.env`, set:
```env
DATABASE_URL=mysql+pymysql://root:YOUR_PASSWORD@localhost:3306/resume_matcher
```
4. Install the MySQL driver (already listed in requirements) and restart Flask.

## How to use
1. Open the web app.
2. Choose one of the sample resumes or upload a candidate resume.
3. Select a sample job or paste your own job description.
4. Click **Analyze match**.
5. Use **Compare candidates** to rank multiple selected/uploaded profiles against the same job.
6. Review **Skill Improvement Plan** to see which missing job skills to learn and what practical work to do next.
7. Review **Recruitment Analytics** for the candidate count, shortlisting summary, ATS score statistics, score bands, and each candidate's score.
8. Review **Best Candidate Recommendation** and its reasons. A score below 70% is flagged as below the shortlist threshold, not presented as a qualified shortlist.

## Project structure
```text
AI_Resume_Job_Matcher/
├── backend/
│   ├── app.py
│   ├── matcher.py
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   ├── package.json
│   ├── index.html
│   └── src/
│       ├── App.jsx
│       ├── main.jsx
│       └── style.css
├── database/schema.sql
├── sample_resumes/
└── docs/
    ├── architecture.md
    └── viva_questions.md
```

## Important notes
- PDF extraction uses `pdfplumber`; DOCX extraction uses `python-docx`.
- Scikit-learn's TF-IDF and cosine similarity perform the matching.
- Skill extraction uses a transparent keyword dictionary that you can extend in `backend/matcher.py`.
- The starter does not scrape job sites or send resumes to external AI services.
- This is a college-project starter, not a production recruitment platform. Add authentication, role-based access, malware scanning, encryption, audit logging, and legal/privacy review before real-world deployment.
