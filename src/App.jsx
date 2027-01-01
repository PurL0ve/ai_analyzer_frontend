import "./App.css"
import { useState } from "react"
import KnowledgePage from "./features/knowledge/KnowledgePage.jsx"
import { useProfile } from "./features/profile/useProfile.js"
import ProfilePage from "./features/profile/ProfilePage.jsx"
import { useAnalysis } from "./features/analysis/useAnalysis.js"
import AnalysisPage from "./features/analysis/AnalysisPage.jsx"
import { useCompare } from "./features/compare/useCompare.js"
import ComparePage from "./features/compare/ComparePage.jsx"
import { useKnowledge } from "./features/knowledge/useKnowledge.js"


function App() {
  const [skills, setSkills] = useState("")
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)
  const [activeView, setActiveView] = useState("analysis")
  const [gapContext, setGapContext] = useState(null)

  const [archive, setArchive] = useState(() => {
    try {
      const text = localStorage.getItem(`asa.profile.resume-excerpt`)
      if (text === null){
        return null
      }
      return JSON.parse(text)
    }catch{
      return null
    }
  })
  
  const compareModel = useCompare({
      skills,
      archive,
      setError,
      setLoading
  })

  const {
      setPositionA,
      setPositionB,
      setRequiredSkillsA,
      setRequiredSkillsB,
      setJdTextA,
      setJdTextB,
      setEducationA,
      setEducationB,
      setMajorA,
      setMajorB,
      setGraduationTimeA,
      setGraduationTimeB,
      setJdSourceA,
      setJdSourceB,
      setCompareJobSources,
      setBringSource
  } = compareModel

  const profileModel = useProfile({
    skills,
    archive,
    setArchive,
    setError,
  })
  const analysisModel = useAnalysis({
      skills,
      setSkills,
      setError,
      setLoading
  })

  const {
      position,
      requiredSkills,
      jd,
      jdSource,
      jobSource,
      requirement,
      setHasAnalyzed
  } = analysisModel

  const knowledgeModel = useKnowledge()

  function handleViewChange(view) {
    if (view === activeView) return

    setActiveView(view)
    setError("")
  }

  async function handleBringToA(){
    setPositionA(position)
    setRequiredSkillsA(requiredSkills)
    setJdTextA(jd)
    setEducationA("")
    setMajorA("")
    setGraduationTimeA("")
    setJdSourceA(jdSource)
    setCompareJobSources(prev => ({...prev, A: jobSource}))

    setBringSource(prev => ({...prev, A: requirement.kind === "current" ? "jd" : "manual"}))

    handleViewChange("compare")
  }
  async function handleLearnGap(gap){
    if (loading || knowledgeModel.regSearching) {
      return
    }
    setGapContext(gap)
    knowledgeModel.handleGapQuery(gap.skill)
    handleViewChange("knowledge")
  }

  async function handleBringToB(){
    setPositionB(position)
    setRequiredSkillsB(requiredSkills)
    setJdTextB(jd)
    setEducationB("")
    setMajorB("")
    setGraduationTimeB("")
    setJdSourceB(jdSource)
    setCompareJobSources(prev => ({...prev, B: jobSource}))

    setBringSource(prev => ({...prev, B: requirement.kind === "current" ? "jd" : "manual"}))
    handleViewChange("compare")
  }

  async function handleSaveSkillProfile(){
    const skill = skills.trim()

    if (skill === "") {
      return
    }

    localStorage.setItem("asa.profile.skills", skill)
  }

  async function handleLoadSkillProfile(){
    const savedProfile = localStorage.getItem("asa.profile.skills")
    
    if (savedProfile === null) {
      return
    }
    setSkills(savedProfile)
    setHasAnalyzed(false)
  }

  return (
    <div className="container">
      <h1 className="page-title">AI Skill Analyzer</h1>

      <nav className="view-nav action-group" aria-label="分析功能">
        <button
          type="button"
          aria-controls="analysis-view"
          aria-pressed={activeView === "analysis"}
          onClick={() => handleViewChange("analysis")}
          disabled={loading}
        >
          岗位分析
        </button>
        <button
          type="button"
          aria-controls="compare-view"
          aria-pressed={activeView === "compare"}
          onClick={() => handleViewChange("compare")}
          disabled={loading}
        >
          双岗位比较
        </button>
        <button
        type = "button"
        aria-controls = "profile-view"
        aria-pressed = {activeView === "profile"}
        onClick = {() => handleViewChange("profile")}
        disabled = {loading}
        >
        个人档案
        </button>
        <button
          type = "button"
          aria-controls = "knowledge-view"
          aria-pressed = {activeView === "knowledge"}
          onClick = {() => handleViewChange("knowledge")}
          disabled = {loading}
        >
        知识库
        </button>
      </nav>

      {activeView !== "knowledge" && (
      <div className = "input-row">
        <label htmlFor="profile-skills">我的技能</label>
        <div className="field-with-actions">
          <input
            id="profile-skills"
            value={skills}
            onChange={(event) => {
              setSkills(event.target.value)
              setHasAnalyzed(false)
            }}
            disabled={loading}
          />
          <div className="action-group">
            <button 
              type="button"
              className="skills-action-button button-outline"
              onClick={() => handleSaveSkillProfile()}
              disabled={loading}
            >
              保存技能清单
            </button>
            <button 
              type="button"
              className="skills-action-button button-outline"
              onClick={() => handleLoadSkillProfile()}
              disabled={loading}
            >
              使用已保存技能
            </button>
          </div>
        </div>
      </div>
      )}
      <p className="error-message">{error}</p>

      <AnalysisPage
        activeView={activeView}
        loading={loading}
        skills={skills}
        model={analysisModel}
        handleBringToA={handleBringToA}
        handleBringToB={handleBringToB}
      />

      <KnowledgePage 
        activeView={activeView} 
        loading={loading} 
        model={knowledgeModel}
        gapContext={gapContext}
      />

      <ProfilePage
        activeView={activeView}
        loading={loading}
        archive={archive}
        model={profileModel}
      />
      <ComparePage
        activeView={activeView}
        loading={loading}
        archive={archive}
        model={compareModel}
        handleLearnGap={handleLearnGap}
        gapLearningDisabled={loading || knowledgeModel.regSearching}
      />
    </div>
  )
}

export default App