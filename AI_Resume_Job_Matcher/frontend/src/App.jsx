import React, { useEffect, useMemo, useState } from "react";
import { Upload, FileText, BrainCircuit, BriefcaseBusiness, Users, ChartNoAxesCombined, Trash2, Sparkles, CheckCircle2, AlertCircle, LoaderCircle, Search, Menu } from "lucide-react";

const API = "http://127.0.0.1:5000/api";
const sampleJobs = [
  {id:"python",title:"Python Developer",description:"Looking for a Python Developer with Python, Flask, SQL, REST API, Git, data structures and problem solving skills. Experience building backend applications and databases is preferred."},
  {id:"analyst",title:"Data Analyst",description:"Seeking a Data Analyst skilled in Python, SQL, Excel, Pandas, NumPy, Power BI, Tableau, data analysis and data visualization. Must interpret datasets and communicate insights."},
  {id:"ml",title:"Machine Learning Intern",description:"Seeking an ML Intern with Python, machine learning, scikit-learn, pandas, NumPy, statistics and NLP fundamentals. Experience with model evaluation and data preprocessing is useful."},
  {id:"web",title:"Frontend Web Developer",description:"Frontend developer required with HTML, CSS, JavaScript, React, Git, responsive design and REST API integration. Strong problem solving and UI skills preferred."},
  {id:"software",title:"Software Developer",description:"Software Developer with Java or Python, C++, data structures, algorithms, SQL, OOP, Git and problem solving. Ability to build and debug applications."}
];

export default function App() {
  const [samples,setSamples]=useState([]), [resumes,setResumes]=useState([]), [jobs,setJobs]=useState(sampleJobs);
  const [selected,setSelected]=useState(""), [jobId,setJobId]=useState("python");
  const [jobTitle,setJobTitle]=useState(sampleJobs[0].title), [jobText,setJobText]=useState(sampleJobs[0].description);
  const [result,setResult]=useState(null), [history,setHistory]=useState([]), [busy,setBusy]=useState(false);
  const [error,setError]=useState(""), [notice,setNotice]=useState(""), [tab,setTab]=useState("analyze");
  const [customTitle,setCustomTitle]=useState(""), [customJob,setCustomJob]=useState("");
  const [requiredSkills,setRequiredSkills]=useState("");
  const [compareKeys,setCompareKeys]=useState([]);
  const [compareCustomTitle,setCompareCustomTitle]=useState("");
  const [compareCustomDescription,setCompareCustomDescription]=useState("");
  const [compareJobId,setCompareJobId]=useState("python");
  const [compareJobTitle,setCompareJobTitle]=useState(sampleJobs[0].title);
  const [compareJobText,setCompareJobText]=useState(sampleJobs[0].description);
  const [compareRequiredSkills,setCompareRequiredSkills]=useState("");
  const [file,setFile]=useState(null);

  async function load() {
    try {
      const [s,h,r]=await Promise.all([fetch(`${API}/samples`),fetch(`${API}/history`),fetch(`${API}/resumes`)]);
      if(!s.ok || !h.ok || !r.ok) throw new Error("Backend unavailable");
      setSamples(await s.json()); setHistory(await h.json()); setResumes(await r.json());
    } catch { setError("Backend not connected. Start Flask using the README instructions."); }
  }
  useEffect(()=>{load()},[]);
  const activeSample=samples.find(x=>x.key===selected);
  const activeResume=resumes.find(x=>String(x.id)===String(selected));
  const activeCandidate=activeSample||activeResume;
  const activeJob=jobs.find(x=>x.id===jobId);
  function chooseJob(id) {
    setJobId(id); const j=jobs.find(x=>x.id===id);
    if(j){setJobTitle(j.title);setJobText(j.description);}
    setResult(null);
  }
  function addCustomJob() {
    const title = customTitle.trim();
    const description = customJob.trim();
    if (!title || !description) {
      setError("Enter both a custom job title and its job description.");
      return;
    }
    const id = `custom-${Date.now()}`;
    const newJob = { id, title, description };
    setJobs(old => [...old, newJob]);
    setJobId(id);
    setJobTitle(title);
    setJobText(description);
    setCustomTitle("");
    setCustomJob("");
    setResult(null);
    setError("");
    setNotice("Custom target job added successfully.");
  }
  async function upload() {
    if(!file){setError("Choose a PDF, DOCX or TXT resume.");return}
    setBusy(true);setError("");setNotice("");
    const fd=new FormData();fd.append("file",file);
    try {
      const r=await fetch(`${API}/resumes`,{method:"POST",body:fd}); const d=await r.json();
      if(!r.ok) throw new Error(d.error||"Upload failed");
      setResumes(old=>[d.resume,...old]);setSelected(String(d.resume.id));setNotice("Resume uploaded and analyzed successfully.");setFile(null);
      document.getElementById("resumeFile").value="";
    } catch(e){setError(e.message)} finally{setBusy(false)}
  }
  async function analyze() {
    if(!activeCandidate){setError("Select a sample resume or upload a candidate resume first.");return}
    setBusy(true);setError("");setResult(null);
    try {
      const body={resume_id:activeResume?.id||null,resume_text:activeSample?.text||"",candidate_name:activeCandidate.name,job_title:jobTitle,job_description:jobText,required_skills:requiredSkills};
      const r=await fetch(`${API}/analyze`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
      const d=await r.json();if(!r.ok)throw new Error(d.error||"Analysis failed");
      setResult(d);setHistory(await (await fetch(`${API}/history`)).json());
    }catch(e){setError(e.message)}finally{setBusy(false)}
  }
  function chooseCompareJob(id) {
    setCompareJobId(id);
    const job = jobs.find(item => item.id === id);
    if (job) {
      setCompareJobTitle(job.title);
      setCompareJobText(job.description);
    }
    setComparison([]);
  }
  function addCompareCustomJob() {
    const title = compareCustomTitle.trim();
    const description = compareCustomDescription.trim();
    if (!title || !description) {
      setError("Enter both a custom job title and its job description.");
      return;
    }
    const id = `compare-custom-${Date.now()}`;
    const newJob = { id, title, description };
    setJobs(old => [...old, newJob]);
    setCompareJobId(id);
    setCompareJobTitle(title);
    setCompareJobText(description);
    setCompareRequiredSkills("");
    setCompareCustomTitle("");
    setCompareCustomDescription("");
    setComparison([]);
    setError("");
    setNotice("Custom comparison target job added successfully.");
  }
  async function compare() {
    const candidates=[...samples,...resumes.map(r=>({...r,key:String(r.id),text:r.text||""}))].filter(c=>compareKeys.includes(c.key));
    if(!candidates.length){setError("Select at least one candidate in Compare candidates.");return}
    setBusy(true);setError("");
    try{
      const full=[];
      for(const c of candidates){
        if(c.text){full.push({name:c.name||c.candidate_name,text:c.text});continue}
        // Uploaded resume text is fetched from the local app's in-memory selection only;
        // samples include full text. Uploaded candidate records are retained server-side.
        const local=resumes.find(r=>String(r.id)===c.key);
        if(local) full.push({name:local.name,text:local.text||""});
      }
      const r=await fetch(`${API}/compare`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({job_title:compareJobTitle,job_description:compareJobText,required_skills:compareRequiredSkills,candidates:full})});
      const d=await r.json();if(!r.ok)throw new Error(d.error||"Comparison failed");
      setComparison(d);
    }catch(e){setError(e.message)}finally{setBusy(false)}
  }
  const [comparison,setComparison]=useState([]);
  async function deleteResume(id){
    if(!confirm("Delete this resume and its analysis history?"))return;
    await fetch(`${API}/resumes/${id}`,{method:"DELETE"});
    setResumes(x=>x.filter(r=>r.id!==id));if(String(selected)===String(id))setSelected("");
    setHistory(await (await fetch(`${API}/history`)).json());
  }
  const allCandidates=[...samples.map(s=>({...s,key:s.key,kind:"Sample"})),...resumes.map(r=>({...r,key:String(r.id),kind:"Uploaded"}))];
  const scoreColor=(n)=>n>=70?"good":n>=45?"mid":"low";
  const shortlistedCount = comparison.filter(c=>c.score>=70).length;
  const notShortlistedCount = comparison.length-shortlistedCount;
  const averageComparisonScore = comparison.length ? Math.round(comparison.reduce((sum,c)=>sum+c.score,0)/comparison.length) : 0;
  const highestComparisonScore = comparison.length ? Math.max(...comparison.map(c=>c.score)) : 0;
  const lowestComparisonScore = comparison.length ? Math.min(...comparison.map(c=>c.score)) : 0;
  const shortlistRate = comparison.length ? Math.round(shortlistedCount / comparison.length * 100) : 0;
  const scoreBands = [
    {label:"80–100%",count:comparison.filter(c=>c.score>=80).length},
    {label:"70–79%",count:comparison.filter(c=>c.score>=70&&c.score<80).length},
    {label:"50–69%",count:comparison.filter(c=>c.score>=50&&c.score<70).length},
    {label:"Below 50%",count:comparison.filter(c=>c.score<50).length}
  ];
  const recommendedCandidate = comparison.find(c=>c.score>=70) || comparison[0] || null;
  const recommendationMeetsThreshold = Boolean(recommendedCandidate && recommendedCandidate.score>=70);
  const topCandidate = comparison[0] || null;

  return <div className="app">
    <aside className="sidebar">
      <div className="brand"><div className="brandIcon"><BrainCircuit size={22}/></div><div><b>TalentMatch</b><small>AI RESUME INTELLIGENCE</small></div></div>
      <div className="navLabel">WORKSPACE</div>
      <button className={tab==="analyze"?"nav active":"nav"} onClick={()=>setTab("analyze")}><Sparkles size={17}/> Resume Analyzer</button>
      <button className={tab==="compare"?"nav active":"nav"} onClick={()=>setTab("compare")}><Users size={17}/> Candidate Comparison</button>
      <button className={tab==="history"?"nav active":"nav"} onClick={()=>setTab("history")}><ChartNoAxesCombined size={17}/> Analysis History</button>
      <div className="sideBottom"><div className="secure"><CheckCircle2 size={16}/><span>Local analysis workspace<br/><small>Your files stay on your server</small></span></div><small className="version">COLLEGE PROJECT · v1.0</small></div>
    </aside>
    <main className="main">
      <header className="topbar"><div><span className="eyebrow">AI-POWERED RECRUITMENT TOOL</span><h1>{tab==="analyze"?"Resume Analyzer":tab==="compare"?"Candidate Comparison":"Analysis History"}</h1></div><div className="topRight"><span className="statusDot"></span> API workspace</div></header>
      <div className="content">
        {error&&<div className="alert error"><AlertCircle size={17}/>{error}<button onClick={()=>setError("")}>×</button></div>}
        {notice&&<div className="alert success"><CheckCircle2 size={17}/>{notice}<button onClick={()=>setNotice("")}>×</button></div>}
        {tab==="analyze"&&<>
          <section className="hero"><div><div className="pill"><Sparkles size={13}/> SMART RESUME SCREENING</div><h2>Find the right fit.<br/><em>Backed by data.</em></h2><p>Analyze candidate resumes, match skills to job requirements, and uncover meaningful gaps in seconds.</p></div><div className="heroArt"><div className="orbit orbit1"></div><div className="orbit orbit2"></div><div className="heroDoc"><FileText size={36}/><span>CV</span></div><div className="floatTag">✦ AI MATCH</div></div></section>
          <div className="sectionHead"><div><h3>01. Candidate resume</h3><p>Choose a built-in sample or upload a candidate's resume.</p></div><span className="step">STEP 1 OF 2</span></div>
          <div className="twoCols">
            <div className="panel"><div className="panelTitle"><span className="iconBox"><FileText size={18}/></span><div><b>Sample resumes</b><small>Try the platform with demo profiles</small></div></div>
              <div className="sampleList">{samples.map(s=><button key={s.key} className={`sample ${selected===s.key?"chosen":""}`} onClick={()=>{setSelected(s.key);setResult(null)}}><span className="avatar">{s.name.split(" ").map(x=>x[0]).slice(0,2).join("")}</span><span className="sampleInfo"><b>{s.name}</b><small>{s.skills.slice(0,4).join(" · ")}</small></span><span className="sampleType">SAMPLE</span></button>)}</div>
            </div>
            <div className="panel"><div className="panelTitle"><span className="iconBox"><Upload size={18}/></span><div><b>Upload a resume</b><small>PDF, DOCX or TXT · Max 8 MB</small></div></div>
              <label className="dropzone" htmlFor="resumeFile"><Upload size={25}/><b>{file?file.name:"Drop a resume here or browse"}</b><span>Supported formats: PDF, DOCX, TXT</span><input id="resumeFile" type="file" accept=".pdf,.docx,.txt" onChange={e=>setFile(e.target.files[0])}/></label>
              <button className="btn secondary full" onClick={upload} disabled={busy||!file}>{busy?<LoaderCircle className="spin" size={16}/>:"Upload & extract resume"}</button>
              {resumes.length>0&&<div className="uploadedList">{resumes.map(r=><div key={r.id} className="uploaded"><button onClick={()=>{setSelected(String(r.id));setResult(null)}} className={String(selected)===String(r.id)?"uploadedName selected":"uploadedName"}><FileText size={15}/>{r.name}</button><button title="Delete resume" onClick={()=>deleteResume(r.id)}><Trash2 size={15}/></button></div>)}</div>}
            </div>
          </div>
          {activeCandidate&&<div className="selectedBanner"><div className="avatar big">{activeCandidate.name.split(" ").map(x=>x[0]).slice(0,2).join("")}</div><div className="selectedText"><b>{activeCandidate.name}</b><small>{activeCandidate.skills?.length||0} detected skills · {activeSample?"Sample profile":"Uploaded candidate"}</small></div><span className="selectedCheck"><CheckCircle2 size={17}/> Selected</span></div>}
          <div className="sectionHead spaceTop"><div><h3>02. Target job</h3><p>Select a role or paste a custom job description.</p></div><span className="step">STEP 2 OF 2</span></div>
          <div className="panel jobPanel"><label className="fieldLabel">PREDEFINED JOB ROLES</label><div className="jobChips">{jobs.map(j=><button key={j.id} onClick={()=>chooseJob(j.id)} className={jobId===j.id?"jobChip active":"jobChip"}><BriefcaseBusiness size={15}/>{j.title}</button>)}</div>
            <label className="fieldLabel">JOB TITLE</label><input className="textInput" value={jobTitle} onChange={e=>setJobTitle(e.target.value)} placeholder="e.g. Junior Python Developer"/>
            <label className="fieldLabel">JOB DESCRIPTION</label><textarea className="jobTextarea" value={jobText} onChange={e=>setJobText(e.target.value)} placeholder="Paste the full job description here..."/>
            <label className="fieldLabel">REQUIRED SKILLS (OPTIONAL, COMMA-SEPARATED)</label><textarea className="jobTextarea skillInput" value={requiredSkills} onChange={e=>setRequiredSkills(e.target.value)} placeholder="e.g. Python, SQL, Excel, Power BI, Communication, Problem Solving"/><small className="fieldHint">Add important skills separately so the matcher can evaluate them clearly.</small>
            <div className="customJobBox">
              <label className="fieldLabel">ADD YOUR OWN TARGET JOB</label>
              <input className="textInput" value={customTitle} onChange={e=>setCustomTitle(e.target.value)} placeholder="Enter custom job title"/>
              <textarea className="jobTextarea" value={customJob} onChange={e=>setCustomJob(e.target.value)} placeholder="Enter the complete job description and required skills..."/>
              <button className="btn secondary" onClick={addCustomJob} disabled={!customTitle.trim()||!customJob.trim()}>＋ Add custom target job</button>
            </div>
            <button className="btn primary" onClick={analyze} disabled={busy||!activeCandidate||!jobText.trim()}>{busy?<><LoaderCircle className="spin" size={17}/> Analyzing...</>:<><Sparkles size={17}/> Analyze match</>}</button>
          </div>
          {result&&<section className="results"><div className="resultHeader"><div><span className="eyebrow">ANALYSIS COMPLETE</span><h3>Candidate match report</h3></div><div className="resultStatusGroup"><span className="resultCandidate">{result.candidate_name}</span><span className={`statusPill ${result.score>=70?"shortlisted":"notShortlisted"}`}>{result.score>=70?"Shortlisted":"Not Shortlisted"}</span></div></div>
            <div className="resultGrid"><div className="scoreCard"><div className="scoreRing" style={{"--score":`${result.score}%`}}><div><strong>{result.score}%</strong><small>MATCH SCORE</small></div></div><p>90% skill coverage + 10% text similarity</p></div>
              <div className="metricCard"><span>Text similarity</span><strong>{result.similarity_score}%</strong><div className="bar"><i style={{width:`${result.similarity_score}%`}}/></div><small>TF-IDF + cosine similarity</small></div>
              <div className="metricCard"><span>Required skill coverage</span><strong>{result.skill_score}%</strong><div className="bar"><i style={{width:`${result.skill_score}%`}}/></div><small>Matched skills / identified job skills</small></div></div>
            <div className="skillReportHeading"><h3>Skill-by-skill breakdown</h3><p>Skills are detected from the resume and compared with the target job requirements.</p></div>
            <div className="twoCols resultSkills"><div className="panel"><h4><CheckCircle2 size={17}/> Matched skills ({result.matched_skills.length})</h4><ul className="skillList matchedList">{result.matched_skills.length?result.matched_skills.map(s=><li key={s}><CheckCircle2 size={14}/>{s}</li>):<li className="noSkill">No matching required skills detected.</li>}</ul></div><div className="panel"><h4><AlertCircle size={17}/> Missing required skills ({result.missing_skills.length})</h4><ul className="skillList missingList">{result.missing_skills.length?result.missing_skills.map(s=><li key={s}><AlertCircle size={14}/>{s}</li>):<li className="noSkill">No missing required skills detected.</li>}</ul></div></div>
            <div className="twoCols resultSkills extraSkills"><div className="panel"><h4><BrainCircuit size={17}/> All skills found in resume ({result.resume_skills?.length||0})</h4><div className="tags">{result.resume_skills?.length?result.resume_skills.map(s=><span className="tag blue" key={s}>{s}</span>):<small>No recognized skills found in this resume.</small>}</div></div><div className="panel"><h4><Sparkles size={17}/> Additional skills ({result.additional_skills?.length||0})</h4><div className="tags">{result.additional_skills?.length?result.additional_skills.map(s=><span className="tag blue" key={s}>{s}</span>):<small>No additional skills outside the job requirements.</small>}</div></div></div>
            <div className="learningPanel"><div className="learningHead"><BrainCircuit size={19}/><div><h3>Skill Improvement Plan</h3><p>What this candidate should learn next for the selected job.</p></div></div>{result.learning_plan?.length?<div className="learningList">{result.learning_plan.map((item,i)=><div className="learningItem" key={item.skill}><span className="learningNumber">{i+1}</span><div><b>{item.topic}</b><small className="learningSkill">Target skill: {item.skill}</small><p>{item.action}</p></div></div>)}</div>:<div className="learningEmpty">No skill gaps found for the identified job requirements. Keep practising and build portfolio projects to demonstrate these skills.</div>}</div>
            <p className="disclaimer">This score is an assistive similarity measure, not a hiring probability or an automatic hiring decision. Review the full resume and assess candidates consistently.</p>
          </section>}
        </>}
        {tab==="compare"&&<><div className="sectionHead"><div><h3>Compare candidates for one role</h3><p>Select multiple sample profiles and uploaded resumes, then rank them against the same job description.</p></div></div>
          <div className="panel"><label className="fieldLabel">SELECT A TARGET JOB</label><select className="textInput" value={compareJobId} onChange={e=>chooseCompareJob(e.target.value)}>{jobs.map(j=><option value={j.id} key={j.id}>{j.title}</option>)}</select>
            <label className="fieldLabel">JOB TITLE</label><input className="textInput" value={compareJobTitle} onChange={e=>{setCompareJobTitle(e.target.value);setComparison([])}} placeholder="e.g. Data Analyst"/>
            <label className="fieldLabel">JOB DESCRIPTION</label><textarea className="jobTextarea" value={compareJobText} onChange={e=>{setCompareJobText(e.target.value);setComparison([])}} placeholder="Paste the complete job description..."/>
            <label className="fieldLabel">REQUIRED SKILLS (OPTIONAL, COMMA-SEPARATED)</label><textarea className="jobTextarea skillInput" value={compareRequiredSkills} onChange={e=>{setCompareRequiredSkills(e.target.value);setComparison([])}} placeholder="e.g. Python, SQL, Excel, Power BI, Communication"/><small className="fieldHint">The same job requirements and 70% shortlisting rule are applied to every selected candidate.</small>
            <div className="customJobBox"><label className="fieldLabel">ADD A CUSTOM TARGET JOB FOR COMPARISON</label><input className="textInput" value={compareCustomTitle} onChange={e=>setCompareCustomTitle(e.target.value)} placeholder="Enter custom job title"/><textarea className="jobTextarea" value={compareCustomDescription} onChange={e=>setCompareCustomDescription(e.target.value)} placeholder="Enter the job description and required skills..."/><button className="btn secondary" onClick={addCompareCustomJob} disabled={!compareCustomTitle.trim()||!compareCustomDescription.trim()}>＋ Add custom comparison job</button></div>
            <label className="fieldLabel">SELECT CANDIDATES</label><div className="compareCandidates">{allCandidates.map(c=><label className="comparePerson" key={c.key}><input type="checkbox" checked={compareKeys.includes(c.key)} onChange={e=>setCompareKeys(old=>e.target.checked?[...old,c.key]:old.filter(x=>x!==c.key))}/><span className="avatar">{c.name.split(" ").map(x=>x[0]).slice(0,2).join("")}</span><span><b>{c.name}</b><small>{c.kind} · {c.skills?.length||0} skills</small></span></label>)}</div><button className="btn primary" disabled={busy||!compareJobText.trim()||!compareJobTitle.trim()} onClick={compare}>{busy?"Comparing...":"Compare selected candidates"}</button></div>
          {comparison.length>0&&<>
            <div className="sectionHead"><div><h3>Recruitment analytics</h3><p>Summary for {comparison.length} candidates against {compareJobTitle}.</p></div></div>
            <div className="analyticsGrid"><div className="analyticsCard"><small>Total candidates</small><strong>{comparison.length}</strong></div><div className="analyticsCard"><small>Shortlisted</small><strong className="good">{shortlistedCount}</strong></div><div className="analyticsCard"><small>Not shortlisted</small><strong className="low">{notShortlistedCount}</strong></div><div className="analyticsCard"><small>Average ATS score</small><strong>{averageComparisonScore}%</strong></div><div className="analyticsCard"><small>Highest ATS score</small><strong className="good">{highestComparisonScore}%</strong></div><div className="analyticsCard"><small>Lowest ATS score</small><strong>{lowestComparisonScore}%</strong></div><div className="analyticsCard"><small>Shortlist rate</small><strong>{shortlistRate}%</strong></div></div>
            <div className="panel analyticsPanel"><div className="analyticsTitle"><h3>ATS score distribution</h3><small>Candidate count by score range</small></div>{scoreBands.map(b=><div className="scoreBand" key={b.label}><span>{b.label}</span><div className="scoreBandTrack"><i style={{width:`${comparison.length?b.count/comparison.length*100:0}%`}}/></div><b>{b.count}</b></div>)}</div>
            <div className="panel atsBreakdown"><h3>Candidate-wise ATS score report</h3><p className="fieldHint">Scores are calculated against the currently selected target job.</p>{comparison.map(c=><div className="atsRow" key={`ats-${c.rank}`}><div><b>#{c.rank} {c.candidate_name}</b><small>{c.status}</small></div><div className="atsBar"><i style={{width:`${c.score}%`}}/></div><strong>{c.score}%</strong></div>)}</div>
            <div className="panel analyticsPanel"><div className="analyticsTitle"><h3>Shortlisting overview</h3><small>70% ATS threshold</small></div><div className="analyticsBar"><i className="analyticsShortlisted" style={{width:`${comparison.length?shortlistedCount/comparison.length*100:0}%`}}/></div><div className="analyticsLegend"><span><i className="legendGreen"/> Shortlisted: {shortlistedCount}</span><span><i className="legendRed"/> Not shortlisted: {notShortlistedCount}</span></div></div>
            <div className="panel recommendationPanel"><div className="recommendationIcon"><Sparkles size={19}/></div><div className="recommendationContent"><span className="eyebrow">BEST CANDIDATE RECOMMENDATION</span>{recommendedCandidate?<><h3>{recommendedCandidate.candidate_name}</h3><p>{recommendationMeetsThreshold?"Recommended candidate meeting the 70% shortlist threshold":"Best available match, but below the 70% shortlist threshold"}. ATS score: {recommendedCandidate.score}%, {recommendedCandidate.matched_skills.length} matched required skills and {recommendedCandidate.missing_skills.length} missing required skills.</p><ul className="reasonList">{(recommendedCandidate.recommendation_reasons||[]).map((reason,i)=><li key={i}>{reason}</li>)}</ul></>:<><h3>No candidate meets the shortlist threshold</h3><p>{topCandidate?`${topCandidate.candidate_name} is the strongest available match at ${topCandidate.score}%, but is below the required 70% shortlist threshold. This is a best-match suggestion, not a shortlist recommendation.`:"No comparison results available."}</p>{topCandidate&&<ul className="reasonList">{(topCandidate.recommendation_reasons||[]).map((reason,i)=><li key={i}>{reason}</li>)}</ul>}</>}</div>{recommendedCandidate&&<span className={`statusPill ${recommendationMeetsThreshold?"shortlisted":"notShortlisted"}`}>{recommendationMeetsThreshold?"Recommended":"Below threshold"}</span>}</div>
            <div className="panel compareResults"><h3>Candidate ranking & skill gap analysis</h3><p className="fieldHint">Missing required skills identify each candidate's skill gaps for this target role.</p>{comparison.map(c=><div className="candidateCompareCard" key={`${c.candidate_name}-${c.rank}`}><div className="rankRow"><b className="rankNo">#{c.rank}</b><div className="rankInfo"><b>{c.candidate_name}</b><small>{c.matched_skills.length} matched · {c.missing_skills.length} missing required skills</small></div><strong className={scoreColor(c.score)}>{c.score}%</strong><span className={`statusPill ${c.score>=70?"shortlisted":"notShortlisted"}`}>{c.score>=70?"Shortlisted":"Not Shortlisted"}</span></div><div className="candidateSkillGrid"><div><h4 className="matchedHeading">Matched skills ({c.matched_skills.length})</h4><div className="tags">{c.matched_skills.length?c.matched_skills.map(s=><span className="tag green" key={s}>{s}</span>):<small>No required skills matched.</small>}</div></div><div><h4 className="missingHeading">Skill gaps / Missing skills ({c.missing_skills.length})</h4><div className="tags">{c.missing_skills.length?c.missing_skills.map(s=><span className="tag red" key={s}>{s}</span>):<small>No missing required skills.</small>}</div></div><div><h4>Additional skills ({c.additional_skills?.length||0})</h4><div className="tags">{c.additional_skills?.length?c.additional_skills.map(s=><span className="tag blue" key={s}>{s}</span>):<small>No additional skills identified.</small>}</div></div><div><h4>All resume skills ({c.resume_skills?.length||0})</h4><div className="tags">{c.resume_skills?.length?c.resume_skills.map(s=><span className="tag blue" key={s}>{s}</span>):<small>No recognized skills found.</small>}</div></div></div><div className="candidateLearning"><h4><BrainCircuit size={15}/> What this candidate should learn next</h4>{c.learning_plan?.length?<div className="candidateLearningGrid">{c.learning_plan.map(item=><div key={item.skill}><b>{item.topic}</b><small>{item.skill}</small><p>{item.action}</p></div>)}</div>:<small>No identified skill gaps for this target role.</small>}</div></div>)}</div>
          </>}
        </>}
        {tab==="history"&&<div className="panel"><div className="panelTitle"><span className="iconBox"><ChartNoAxesCombined size={18}/></span><div><b>Recent analyses</b><small>Latest saved match reports for uploaded resumes</small></div></div>{history.length?history.map(h=><div className="historyRow" key={h.id}><div><b>{h.candidate}</b><small>{h.job_title} · {new Date(h.created_at).toLocaleString()}</small></div><span className={`statusPill ${h.score>=70?"shortlisted":"notShortlisted"}`}>{h.score>=70?"Shortlisted":"Not Shortlisted"}</span><strong className={scoreColor(h.score)}>{h.score}%</strong></div>):<p className="empty">No saved analyses yet. Analyze an uploaded resume to create history.</p>}</div>}
      </div>
      <footer>TalentMatch AI <span>Built with Flask · React · Scikit-learn</span></footer>
    </main>
  </div>
}
