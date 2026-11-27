import os, re
from pathlib import Path
from datetime import datetime
from flask import Flask, request, jsonify
from flask_cors import CORS
from flask_sqlalchemy import SQLAlchemy
from dotenv import load_dotenv
import pdfplumber
from docx import Document
from matcher import extract_skills, extract_candidate_name, score_match

load_dotenv()
ROOT = Path(__file__).resolve().parent
app = Flask(__name__)
app.config["SQLALCHEMY_DATABASE_URI"] = os.getenv(
    "DATABASE_URL", "sqlite:///" + str(ROOT / "instance" / "resume_matcher.db")
)
app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False
app.config["MAX_CONTENT_LENGTH"] = int(os.getenv("MAX_CONTENT_LENGTH_MB", "8")) * 1024 * 1024
CORS(app)
db = SQLAlchemy(app)

class Resume(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    candidate_name = db.Column(db.String(120), nullable=False)
    filename = db.Column(db.String(255), nullable=False)
    text = db.Column(db.Text, nullable=False)
    skills = db.Column(db.Text, nullable=False, default="")
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

class Analysis(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    resume_id = db.Column(db.Integer, db.ForeignKey("resume.id"), nullable=False)
    job_title = db.Column(db.String(180), nullable=False)
    score = db.Column(db.Integer, nullable=False)
    result_json = db.Column(db.Text, nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

SAMPLE_JOBS = [
    {"id":"python","title":"Python Developer","description":"Looking for a Python Developer with Python, Flask, SQL, REST API, Git, data structures and problem solving skills. Experience building backend applications and databases is preferred."},
    {"id":"analyst","title":"Data Analyst","description":"Seeking a Data Analyst skilled in Python, SQL, Excel, Pandas, NumPy, Power BI, Tableau, data analysis and data visualization. Must interpret datasets and communicate insights."},
    {"id":"ml","title":"Machine Learning Intern","description":"Seeking an ML Intern with Python, machine learning, scikit-learn, pandas, NumPy, statistics and NLP fundamentals. Experience with model evaluation and data preprocessing is useful."},
    {"id":"web","title":"Frontend Web Developer","description":"Frontend developer required with HTML, CSS, JavaScript, React, Git, responsive design and REST API integration. Strong problem solving and UI skills preferred."},
    {"id":"software","title":"Software Developer","description":"Software Developer with Java or Python, C++, data structures, algorithms, SQL, OOP, Git and problem solving. Ability to build and debug applications."}
]

def read_upload(file):
    name = file.filename or "resume"
    ext = Path(name).suffix.lower()
    if ext == ".pdf":
        with pdfplumber.open(file) as pdf:
            text = "\n".join(page.extract_text() or "" for page in pdf.pages)
    elif ext == ".docx":
        doc = Document(file)
        text = "\n".join(p.text for p in doc.paragraphs)
        for table in doc.tables:
            for row in table.rows:
                text += "\n" + " ".join(cell.text for cell in row.cells)
    elif ext == ".txt":
        text = file.read().decode("utf-8", errors="ignore")
    else:
        raise ValueError("Only PDF, DOCX and TXT files are supported.")
    if not text.strip():
        raise ValueError("No readable text found. Try a text-based PDF or DOCX file.")
    return text

def resume_json(r):
    return {"id":r.id, "name":r.candidate_name, "filename":r.filename,
            "skills":[x for x in r.skills.split("|") if x], "created_at":r.created_at.isoformat()}

@app.get("/api/health")
def health():
    return jsonify({"status":"ok", "message":"AI Resume Matcher API is running"})

@app.get("/api/jobs")
def jobs():
    return jsonify(SAMPLE_JOBS)

@app.get("/api/samples")
def samples():
    folder = ROOT.parent / "sample_resumes"
    data = []
    for path in sorted(folder.glob("*.txt")):
        text = path.read_text(encoding="utf-8")
        name = extract_candidate_name(text, path.name)
        data.append({"key":path.stem, "name":name, "filename":path.name,
                     "skills":extract_skills(text), "text":text})
    return jsonify(data)

@app.post("/api/resumes")
def upload_resume():
    if "file" not in request.files:
        return jsonify({"error":"Choose a resume file first."}), 400
    file = request.files["file"]
    if not file.filename:
        return jsonify({"error":"No file selected."}), 400
    try:
        text = read_upload(file)
        name = request.form.get("candidate_name", "").strip() or extract_candidate_name(text, file.filename)
        skills = extract_skills(text)
        record = Resume(candidate_name=name[:120], filename=file.filename[:255],
                        text=text, skills="|".join(skills))
        db.session.add(record); db.session.commit()
        return jsonify({"resume":{**resume_json(record), "text":text}, "extracted_text_preview":text[:1200]}), 201
    except ValueError as e:
        return jsonify({"error":str(e)}), 400
    except Exception as e:
        return jsonify({"error":"Could not read this file. Check that it is a valid PDF/DOCX/TXT."}), 400

@app.get("/api/resumes")
def list_resumes():
    rows = Resume.query.order_by(Resume.created_at.desc()).all()
    return jsonify([{**resume_json(r), "text": r.text} for r in rows])

@app.post("/api/analyze")
def analyze():
    data = request.get_json(silent=True) or {}
    resume_id = data.get("resume_id")
    job_text = (data.get("job_description") or "").strip()
    job_title = (data.get("job_title") or "Custom Job").strip()
    if not job_text:
        return jsonify({"error":"Add a job description."}), 400
    resume = Resume.query.get(resume_id) if resume_id else None
    resume_text = resume.text if resume else (data.get("resume_text") or "")
    candidate = resume.candidate_name if resume else (data.get("candidate_name") or "Sample Candidate")
    if not resume_text.strip():
        return jsonify({"error":"Select or upload a resume first."}), 400
    required_skills = data.get("required_skills") or ""
    result = score_match(resume_text, job_text, required_skills)
    result.update({"candidate_name":candidate, "job_title":job_title,
                   "status":"Shortlisted" if result["score"] >= 70 else "Not Shortlisted"})
    if resume:
        import json
        db.session.add(Analysis(resume_id=resume.id, job_title=job_title,
                                score=result["score"], result_json=json.dumps(result)))
        db.session.commit()
    return jsonify(result)

@app.post("/api/compare")
def compare():
    data = request.get_json(silent=True) or {}
    job_text = (data.get("job_description") or "").strip()
    candidates = data.get("candidates") or []
    required_skills = data.get("required_skills") or ""
    if not job_text or not candidates:
        return jsonify({"error":"Provide a job description and at least one candidate."}), 400
    output = []
    for c in candidates:
        candidate_text = (c.get("text") or "").strip()
        if not candidate_text:
            continue
        result = score_match(candidate_text, job_text, required_skills)
        output.append({"candidate_name":c.get("name") or "Candidate", **result,
                       "status":"Shortlisted" if result["score"] >= 70 else "Not Shortlisted"})
    # Use skill coverage as a tie-breaker so candidates with stronger requirement
    # coverage rank ahead when their rounded overall ATS scores are equal.
    output.sort(key=lambda x:(x["score"], x["skill_score"], len(x["matched_skills"]), x["similarity_score"]), reverse=True)
    for i, item in enumerate(output, 1):
        item["rank"] = i
        reasons = []
        reasons.append(f"Ranked #{i} out of {len(output)} candidates for this target job.")
        reasons.append(f"ATS match score is {item['score']}% (skill coverage {item['skill_score']}%).")
        reasons.append(f"Matches {len(item['matched_skills'])} of {len(item['required_skills'])} identified job skills.")
        if item["missing_skills"]:
            reasons.append(f"Still needs to develop {len(item['missing_skills'])} required skill(s): {', '.join(item['missing_skills'][:5])}.")
        else:
            reasons.append("All identified required skills were found in the resume.")
        if item["similarity_score"] >= 50:
            reasons.append("Resume wording and experience show good relevance to the job description.")
        item["recommendation_reasons"] = reasons
        item["status"] = "Shortlisted" if item["score"] >= 70 else "Not Shortlisted"
        item["recommendation_eligible"] = item["score"] >= 70
    return jsonify(output)

@app.get("/api/history")
def history():
    rows = Analysis.query.order_by(Analysis.created_at.desc()).limit(30).all()
    output = []
    for a in rows:
        r = Resume.query.get(a.resume_id)
        output.append({"id":a.id, "candidate":r.candidate_name if r else "Unknown",
                       "job_title":a.job_title, "score":a.score,
                       "status":"Shortlisted" if a.score >= 70 else "Not Shortlisted",
                       "created_at":a.created_at.isoformat()})
    return jsonify(output)

@app.delete("/api/resumes/<int:resume_id>")
def delete_resume(resume_id):
    r = Resume.query.get_or_404(resume_id)
    Analysis.query.filter_by(resume_id=r.id).delete()
    db.session.delete(r); db.session.commit()
    return jsonify({"message":"Resume and related analysis history deleted."})

@app.errorhandler(413)
def too_large(_):
    return jsonify({"error":"File is too large. Maximum size is 8 MB."}), 413

with app.app_context():
    (ROOT / "instance").mkdir(exist_ok=True)
    db.create_all()

if __name__ == "__main__":
    app.run(debug=os.getenv("FLASK_DEBUG","true").lower()=="true", port=5000)
