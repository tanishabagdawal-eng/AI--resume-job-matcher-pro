import re
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

# Canonical skill names used consistently in the report.
SKILLS = [
    "python", "java", "c", "c++", "c#", "javascript", "typescript", "html", "css",
    "react", "angular", "vue", "node.js", "express", "flask", "django", "fastapi",
    "sql", "mysql", "mongodb", "postgresql", "sqlite", "machine learning", "deep learning",
    "nlp", "natural language processing", "scikit-learn", "tensorflow", "pytorch",
    "pandas", "numpy", "matplotlib", "seaborn", "power bi", "tableau", "excel",
    "data analysis", "data analytics", "data visualization", "statistics", "data cleaning",
    "data preprocessing", "git", "github", "docker", "aws", "azure", "linux",
    "rest api", "api", "communication", "problem solving", "data structures",
    "algorithms", "oop", "object oriented programming", "bootstrap", "tailwind css",
    "jquery", "php", "laravel", "spring boot", ".net", "cypress", "selenium",
    "jest", "unit testing", "manual testing", "agile", "scrum", "jira", "figma",
    "ui/ux", "wordpress", "redis", "kubernetes", "machine learning model evaluation",
    "model evaluation", "generative ai", "large language models", "llm", "prompt engineering",
    "cybersecurity", "networking", "communication skills", "leadership", "teamwork",
    "time management", "critical thinking", "ms office", "powerpoint", "word"
]

ALIASES = {
    "js": "javascript", "react.js": "react", "node": "node.js", "nodejs": "node.js",
    "express.js": "express", "expressjs": "express", "scikit learn": "scikit-learn",
    "sklearn": "scikit-learn", "powerbi": "power bi", "ms excel": "excel",
    "microsoft excel": "excel", "excel (advanced)": "excel", "restful api": "rest api",
    "rest apis": "rest api", "apis": "api", "problem-solving": "problem solving",
    "data-structures": "data structures", "object-oriented programming": "oop",
    "object oriented programming": "oop", "natural-language processing": "natural language processing",
    "communication skills": "communication", "team work": "teamwork", "ml": "machine learning",
    "ai": "artificial intelligence", "llms": "large language models", "prompt-engineering": "prompt engineering",
    "power bi desktop": "power bi", "postgres": "postgresql", "mongo db": "mongodb"
}


def clean_text(text):
    return re.sub(r"\s+", " ", str(text or "")).strip()


def _contains_phrase(text, phrase):
    # Flexible boundaries allow punctuation variants such as REST APIs / REST API.
    escaped = re.escape(phrase.lower()).replace(r"\ ", r"\s+")
    return bool(re.search(r"(?<![a-z0-9])" + escaped + r"(?![a-z0-9])", text.lower()))


def canonical_skill(skill):
    value = clean_text(skill).lower().strip(" ,.;:-")
    value = ALIASES.get(value, value)
    return value


def extract_skills(text):
    low = clean_text(text).lower()
    found = set()
    # Check longer phrases first; final output is unique and alphabetically sorted.
    for skill in sorted(SKILLS, key=len, reverse=True):
        if _contains_phrase(low, skill):
            found.add(canonical_skill(skill))
    for alias, canonical in ALIASES.items():
        if _contains_phrase(low, alias):
            found.add(canonical)
    # Avoid counting a generic term twice when a more specific skill is present.
    if "rest api" in found:
        found.discard("api")
    if "natural language processing" in found:
        found.discard("nlp")
    if "object oriented programming" in found:
        found.discard("oop")
    if "c++" in found or "c#" in found:
        found.discard("c")
    if "communication" in found:
        found.discard("communication skills")
    return sorted(found, key=str.lower)


def parse_explicit_skills(skills_text):
    if isinstance(skills_text, list):
        parts = skills_text
    else:
        parts = re.split(r"[,;\n|]+", str(skills_text or ""))
    output = []
    for item in parts:
        skill = canonical_skill(item)
        if skill and skill not in output:
            output.append(skill)
    return output


def extract_candidate_name(text, filename=""):
    ignored = {"resume", "curriculum vitae", "cv", "profile", "professional summary"}
    for line in (text or "").splitlines():
        candidate = re.sub(r"[^A-Za-z .'-]", "", line).strip()
        if candidate and len(candidate) <= 60 and candidate.lower() not in ignored:
            words = candidate.split()
            if 2 <= len(words) <= 4 and all(w[0].isalpha() for w in words):
                return candidate
    return filename.rsplit(".", 1)[0].replace("_", " ").replace("-", " ").title() or "Candidate"



# Practical learning guidance shown for each missing job skill. These are
# suggested learning steps, not claims that a candidate has no ability.
LEARNING_GUIDE = {
    "python": ("Python fundamentals", "Practice variables, loops, functions, collections and file handling; then build a small CLI project."),
    "sql": ("SQL and database querying", "Learn SELECT, filtering, JOINs, GROUP BY, subqueries and basic database design; practice on a sample database."),
    "excel": ("Excel for analysis", "Practice formulas, sorting/filtering, pivot tables, lookup functions and charts using a real dataset."),
    "power bi": ("Power BI dashboards", "Learn data import, Power Query cleaning, data modelling, DAX basics and build an interactive dashboard."),
    "tableau": ("Tableau data visualization", "Connect a dataset, create calculated fields, build charts and publish a dashboard with clear insights."),
    "pandas": ("Pandas data manipulation", "Practice Series/DataFrames, filtering, groupby, merge, missing-value handling and exporting results."),
    "numpy": ("NumPy fundamentals", "Practice arrays, indexing, vectorized operations, aggregation and basic numerical calculations."),
    "machine learning": ("Machine learning foundations", "Study supervised vs unsupervised learning, train/test split, preprocessing, model training and evaluation."),
    "scikit-learn": ("Scikit-learn workflow", "Practice preprocessing, pipelines, model fitting, cross-validation and metrics using a small classification dataset."),
    "statistics": ("Statistics for data work", "Revise mean, median, variance, probability, distributions, correlation and hypothesis-testing basics."),
    "javascript": ("JavaScript fundamentals", "Practice variables, functions, arrays, objects, DOM events, async/await and fetch by building a small web app."),
    "html": ("HTML page structure", "Learn semantic elements, forms, tables, accessibility basics and create a multi-section webpage."),
    "css": ("CSS and responsive layouts", "Practice box model, Flexbox, Grid, typography, media queries and responsive page styling."),
    "react": ("React fundamentals", "Learn components, props, state, events, hooks and API calls; build a small CRUD interface."),
    "node.js": ("Node.js backend basics", "Learn npm, modules, asynchronous code, Express routes and build a small REST API."),
    "express": ("Express REST APIs", "Practice routing, middleware, request validation, error handling and connect an API to a database."),
    "flask": ("Flask web development", "Build routes, handle forms/JSON, validate inputs, connect SQLite and return structured API responses."),
    "rest api": ("REST API concepts", "Learn HTTP methods, status codes, JSON, request/response design and test endpoints with Postman."),
    "git": ("Git version control", "Practice init, add, commit, branch, merge, pull and resolve a simple merge conflict."),
    "github": ("GitHub collaboration", "Push a project, write a README, use branches and pull requests, and track issues."),
    "data structures": ("Data structures", "Practice arrays, strings, linked lists, stacks, queues, trees and hash maps with coding problems."),
    "algorithms": ("Algorithms and problem solving", "Study searching, sorting, recursion, greedy methods and basic time/space complexity."),
    "communication": ("Professional communication", "Practice explaining a project in 2 minutes, writing concise updates and answering mock interview questions."),
    "problem solving": ("Structured problem solving", "Break tasks into smaller steps, write pseudocode, test edge cases and explain your approach aloud."),
    "docker": ("Docker basics", "Learn images, containers, Dockerfiles, ports and volumes; containerize a small application."),
    "aws": ("AWS cloud fundamentals", "Learn IAM, EC2, S3 and basic deployment concepts; deploy a small practice application."),
}

def build_learning_plan(missing_skills):
    plan = []
    for skill in missing_skills:
        title, action = LEARNING_GUIDE.get(
            skill,
            (f"Learn {skill}", f"Start with the core concepts of {skill}, complete a beginner tutorial, then build a small hands-on project that demonstrates it."),
        )
        plan.append({"skill": skill, "topic": title, "action": action})
    return plan


def score_match(resume_text, job_text, required_skills=None):
    resume_text, job_text = clean_text(resume_text), clean_text(job_text)
    explicit = parse_explicit_skills(required_skills or [])
    resume_skills = set(extract_skills(resume_text))
    # Also evaluate user-entered custom skills, even if they are not in the built-in dictionary.
    resume_skills.update(skill for skill in explicit if _contains_phrase(resume_text, skill))
    job_skills = set(extract_skills(job_text)) | set(explicit)

    if not resume_text or not job_text:
        return {"score": 0, "similarity_score": 0, "skill_score": 0,
                "matched_skills": [], "missing_skills": sorted(job_skills),
                "resume_skills": sorted(resume_skills), "required_skills": sorted(job_skills),
                "additional_skills": sorted(resume_skills - job_skills),
                "learning_plan": build_learning_plan(sorted(job_skills - resume_skills))}

    try:
        matrix = TfidfVectorizer(stop_words="english", ngram_range=(1, 2)).fit_transform([resume_text, job_text])
        similarity = float(cosine_similarity(matrix[0:1], matrix[1:2])[0][0]) * 100
    except ValueError:
        similarity = 0.0

    matched = sorted(resume_skills & job_skills, key=str.lower)
    missing = sorted(job_skills - resume_skills, key=str.lower)
    additional = sorted(resume_skills - job_skills, key=str.lower)
    skill_score = (len(matched) / len(job_skills) * 100) if job_skills else similarity

    # Skill coverage is weighted more heavily than raw wording similarity.
    # This reduces false-low scores when equivalent experience is described differently.
    overall = (0.90 * skill_score) + (0.10 * similarity) if job_skills else similarity
    return {
        "score": round(overall),
        "similarity_score": round(similarity),
        "skill_score": round(skill_score),
        "matched_skills": matched,
        "missing_skills": missing,
        "resume_skills": sorted(resume_skills, key=str.lower),
        "required_skills": sorted(job_skills, key=str.lower),
        "additional_skills": additional,
        "learning_plan": build_learning_plan(missing)
    }
