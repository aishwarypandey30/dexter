import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { UploadCloud, CheckCircle2, ChevronRight, FileText, Building2, Loader2, Sparkles } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';

const AspirantDashboard = () => {
  const navigate = useNavigate();
  const inputRef = useRef(null);
  
  // Auth State
  const { user, logout } = useAuth();
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  
  // Pipeline State
  const [mode, setMode] = useState('auto');
  const [step, setStep] = useState(1);
  const [file, setFile] = useState(null);
  
  // NEW: Advanced Loading State
  const [loadingMessage, setLoadingMessage] = useState('');
  
  const [resumeId, setResumeId] = useState(null);
  const [extractedSkills, setExtractedSkills] = useState([]);
  const [matchedRoles, setMatchedRoles] = useState([]);
  
  const [selectedRole, setSelectedRole] = useState(null);
  const [companies, setCompanies] = useState([]);
  const [selectedCompanies, setSelectedCompanies] = useState([]);

  // ------------------------------------------------------------------
  // FLOW 1: MANUAL OVERRIDE (Step-by-Step)
  // ------------------------------------------------------------------
  const handleManualUpload = async () => {
    if (!file) return;
    setLoadingMessage("Parsing resume and matching with top roles...");
    
    const formData = new FormData();
    formData.append("resume", file);
    
    try {
      const res = await axios.post('http://localhost:5000/api/resumes/upload', formData);
      const rId = res.data.data.resumeId;
      setResumeId(rId);
      setExtractedSkills(res.data.data.parsedResume.skills || []);
      
      const roleRes = await axios.post('http://localhost:5000/api/resumes/match-roles', { resumeId: rId });
      setMatchedRoles(roleRes.data.data);
      
      setStep(2);
    } catch (error) {
      console.error("Upload failed", error);
      alert("Failed to process resume.");
    } finally {
      setLoadingMessage('');
    }
  };

  // ------------------------------------------------------------------
  // FLOW 2: AUTOPILOT (One-Click God Mode)
  // ------------------------------------------------------------------
  const handleAutomatedPipeline = async () => {
    if (!file) return;
    setLoadingMessage("Deploying AI Agents to scan for roles and extract HR contacts...");
    
    const formData = new FormData();
    formData.append("resume", file);
    
    try {
      // 1. Upload & Parse
      const uploadRes = await axios.post('http://localhost:5000/api/resumes/upload', formData);
      const rId = uploadRes.data.data.resumeId;
      const parsedData = uploadRes.data.data.parsedResume;

      // 2. Trigger the Heavy Outreach Pipeline
      const pipelineRes = await axios.post('http://localhost:5000/api/resumes/trigger-pipeline', { resumeId: rId });

      // 3. Combine the data and go directly to Results
      const pipelineData = {
        resumeId: rId,
        parsedResume: parsedData,
        outreachResults: pipelineRes.data.data.outreachResults
      };

      navigate('/aspirant/results', { state: { pipelineData } });
    } catch (error) {
      console.error("Automated pipeline failed", error);
      alert("Pipeline execution failed. Please check backend logs.");
      setLoadingMessage(''); // Only clear if failed, otherwise it unmounts during navigate
    }
  };

  // --- Step 2 Actions (Manual Flow) ---
  const handleSelectRole = async (roleTitle) => {
    setSelectedRole(roleTitle);
    setLoadingMessage(`Discovering companies actively hiring for ${roleTitle}...`);
    try {
       const compRes = await axios.post('http://localhost:5000/api/resumes/discover-companies', { roleTitle });
       setCompanies(compRes.data.data);
       setStep(3);
    } catch (error) {
       console.error("Discovery failed", error);
    } finally {
       setLoadingMessage('');
    }
  };

  // --- Step 3 Actions (Manual Flow) ---
  const handleStartOutreach = async () => {
    if(selectedCompanies.length === 0) return;
    setLoadingMessage("Hunting down HR emails and verifying contacts...");
    try {
      const outRes = await axios.post('http://localhost:5000/api/resumes/process-manual-outreach', {
         resumeId,
         roleTitle: selectedRole,
         companies: selectedCompanies
      });
      
      const matchedData = matchedRoles.find(r => r.title === selectedRole);
      
      const pipelineData = {
        resumeId,
        outreachResults: [{
           targetRole: selectedRole,
           matchPercentage: matchedData ? matchedData.matchPercentage : '100%',
           totalFound: outRes.data.data.hrContacts.length,
           hrContacts: outRes.data.data.hrContacts
        }]
      };

      navigate('/aspirant/results', { state: { pipelineData } });
    } catch (error) {
      console.error("Outreach failed", error);
      setLoadingMessage('');
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 font-sans flex flex-col">
      
      {/* Top Navigation Bar */}
      <nav className="bg-white border-b border-gray-200 px-8 py-3 flex justify-between items-center shadow-sm relative z-20 shrink-0">
        <h1 className="text-xl font-bold text-indigo-600 tracking-tight">HireAI</h1>
        
        <div className="relative">
          <button 
            onClick={() => setIsDropdownOpen(!isDropdownOpen)}
            className="flex items-center space-x-3 focus:outline-none p-1 rounded-full hover:bg-gray-50 transition-colors"
          >
            <div className="text-right hidden sm:block">
              <p className="text-sm font-semibold text-gray-700 leading-tight">
                {user?.name || 'Aspirant'}
              </p>
              <p className="text-xs text-gray-500 font-medium">Job Seeker</p>
            </div>
            
            {user?.picture ? (
              <img 
                src={user.picture} 
                alt="Profile" 
                className="w-9 h-9 rounded-full border border-gray-200 object-cover shadow-sm" 
              />
            ) : (
              <div className="w-9 h-9 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-700 font-bold border border-indigo-200 shadow-sm">
                {user?.name ? user.name.charAt(0).toUpperCase() : 'U'}
              </div>
            )}
          </button>

          {isDropdownOpen && (
            <div className="absolute right-0 mt-2 w-48 bg-white rounded-md shadow-lg py-1 border border-gray-200 z-30">
              <div className="px-4 py-2 border-b border-gray-100">
                <p className="text-sm font-medium text-gray-900 truncate">{user?.name}</p>
                <p className="text-xs text-gray-500 truncate">{user?.email}</p>
              </div>
              <button
                onClick={logout}
                className="block w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-gray-50 transition-colors"
              >
                Sign out
              </button>
            </div>
          )}
        </div>
      </nav>

      <main className="flex-1 max-w-4xl w-full mx-auto py-12 px-6 flex flex-col justify-center">
        
        {/* ========================================= */}
        {/* NEW: FULL-SCREEN LOADING UI               */}
        {/* ========================================= */}
        {loadingMessage ? (
          <div className="flex flex-col items-center justify-center py-20 text-center animate-in fade-in zoom-in duration-300">
            <div className="relative mb-8">
               <div className="absolute inset-0 bg-indigo-100 rounded-full blur-xl opacity-50 animate-pulse"></div>
               <div className="relative bg-white p-4 rounded-full shadow-lg border border-indigo-50">
                  <Loader2 size={48} className="animate-spin text-indigo-600" />
               </div>
            </div>
            <h2 className="text-3xl font-bold text-gray-900 mb-3 flex items-center gap-2">
              <Sparkles className="text-indigo-500" size={28} />
              AI Agent Active
            </h2>
            <p className="text-lg text-gray-500 max-w-md font-medium">
              {loadingMessage}
            </p>
          </div>
        ) : (
          <>
            {/* The rest of your UI only shows if NOT loading */}
            
            {/* The Mode Toggle Switch */}
            <div className="flex justify-center mb-8">
              <div className="bg-gray-200 p-1 rounded-lg inline-flex shadow-inner">
                <button 
                  onClick={() => { setMode('auto'); setStep(1); }} 
                  className={`px-6 py-2 text-sm font-medium rounded-md transition-all ${mode === 'auto' ? 'bg-white text-indigo-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
                >
                  Autopilot
                </button>
                <button 
                  onClick={() => { setMode('manual'); setStep(1); }} 
                  className={`px-6 py-2 text-sm font-medium rounded-md transition-all ${mode === 'manual' ? 'bg-white text-indigo-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
                >
                  Manual Override
                </button>
              </div>
            </div>

            {/* Step 1: Upload */}
            {step === 1 && (
              <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-10 text-center transition-all">
                <div className="w-16 h-16 bg-indigo-50 text-indigo-600 rounded-full flex items-center justify-center mx-auto mb-6">
                  <UploadCloud size={32} />
                </div>
                <h2 className="text-2xl font-bold text-gray-900 mb-2">Upload your Resume</h2>
                <p className="text-gray-500 mb-8 max-w-md mx-auto">
                  {mode === 'auto' 
                    ? "We'll completely automate your job search. Upload your resume and let AI find roles, source HR contacts, and draft emails instantly." 
                    : "We'll extract your skills and match you with open roles. You choose exactly which companies to target."}
                </p>
                
                <input 
                  ref={inputRef} type="file" accept=".pdf" className="hidden" 
                  onChange={(e) => setFile(e.target.files[0])} 
                />
                
                <div className="flex flex-col items-center gap-4">
                  <button 
                    onClick={() => inputRef.current.click()} 
                    className="bg-white border border-gray-300 text-gray-700 px-6 py-2.5 rounded-lg hover:bg-gray-50 transition-colors font-medium text-sm"
                  >
                    {file ? file.name : "Select PDF Document"}
                  </button>
                  
                  {file && (
                    <button 
                      onClick={mode === 'auto' ? handleAutomatedPipeline : handleManualUpload} 
                      className="bg-indigo-600 text-white px-8 py-2.5 rounded-lg hover:bg-indigo-700 transition-all font-medium text-sm shadow-sm"
                    >
                      {mode === 'auto' ? "Engage Autopilot" : "Continue Manually"}
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Step 2: Role Matches */}
            {step === 2 && (
              <div className="animate-in fade-in slide-in-from-bottom-4 duration-300">
                <div className="mb-6 flex justify-between items-end">
                  <div>
                    <button onClick={() => setStep(1)} className="text-indigo-600 hover:text-indigo-800 text-sm font-medium mb-2 inline-block">&larr; Back to upload</button>
                    <h2 className="text-2xl font-bold text-gray-900">Recommended Roles</h2>
                    <p className="text-gray-500 text-sm mt-1">Select a role to discover actively hiring companies.</p>
                  </div>
                  <div className="flex items-center gap-2">
                     <span className="text-xs bg-indigo-50 text-indigo-700 px-2.5 py-1 rounded-full font-medium border border-indigo-100">
                       {extractedSkills.length} Skills Extracted
                     </span>
                  </div>
                </div>

                <div className="space-y-4">
                  {matchedRoles.map((role, i) => (
                    <div key={i} className="bg-white border border-gray-200 rounded-xl p-6 hover:shadow-md transition-shadow flex items-center justify-between group">
                      <div className="flex items-start gap-4">
                        <div className="p-3 bg-gray-50 rounded-lg text-gray-500 group-hover:text-indigo-600 transition-colors">
                          <FileText size={24} />
                        </div>
                        <div>
                          <h3 className="text-lg font-bold text-gray-900">{role.title}</h3>
                          <p className="text-gray-500 text-sm mt-1 max-w-xl">{role.description}</p>
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-6">
                        <div className="text-right">
                          <p className="text-2xl font-bold text-indigo-600">{role.matchPercentage}</p>
                          <p className="text-xs text-gray-400 uppercase tracking-wide font-semibold">Match Score</p>
                        </div>
                        <button 
                          onClick={() => handleSelectRole(role.title)}
                          className="text-gray-400 hover:text-indigo-600 p-2 transition-colors bg-gray-50 rounded-lg group-hover:bg-indigo-50"
                        >
                          <ChevronRight size={24} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Step 3: Company Selection */}
            {step === 3 && (
              <div className="animate-in fade-in slide-in-from-bottom-4 duration-300">
                <div className="mb-6">
                  <button onClick={() => setStep(2)} className="text-indigo-600 hover:text-indigo-800 text-sm font-medium mb-4 inline-block">&larr; Back to roles</button>
                  <h2 className="text-2xl font-bold text-gray-900">Targeting: {selectedRole}</h2>
                  <p className="text-gray-500 text-sm mt-1">Select the companies you want our AI to draft outreach emails for.</p>
                </div>

                <div className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden mb-8">
                  <div className="divide-y divide-gray-100 max-h-[500px] overflow-y-auto">
                    {companies.map((c, i) => {
                      const isSelected = selectedCompanies.includes(c.title);
                      return (
                        <div 
                          key={i} 
                          onClick={() => {
                             if(isSelected) setSelectedCompanies(prev => prev.filter(x => x !== c.title));
                             else setSelectedCompanies(prev => [...prev, c.title]);
                          }} 
                          className={`p-5 flex items-start gap-4 cursor-pointer hover:bg-gray-50 transition-colors ${isSelected ? 'bg-indigo-50/30' : ''}`}
                        >
                          <div className={`mt-1 flex-shrink-0 w-5 h-5 rounded border flex items-center justify-center transition-colors ${isSelected ? 'bg-indigo-600 border-indigo-600' : 'border-gray-300 bg-white'}`}>
                            {isSelected && <CheckCircle2 size={14} className="text-white" />}
                          </div>
                          <div>
                            <h4 className="text-md font-bold text-gray-900 flex items-center gap-2">
                              <Building2 size={16} className="text-gray-400" />
                              {c.title}
                            </h4>
                            <p className="text-sm text-gray-500 mt-1">{c.snippet}</p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="flex justify-end">
                  <button 
                    onClick={handleStartOutreach} 
                    disabled={selectedCompanies.length === 0} 
                    className="bg-indigo-600 text-white px-8 py-3 rounded-lg hover:bg-indigo-700 transition-all font-medium disabled:opacity-50 flex items-center gap-2 shadow-sm"
                  >
                    Deploy AI Outreach
                    <ChevronRight size={18} />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
};

export default AspirantDashboard;