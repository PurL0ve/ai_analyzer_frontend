import AnalysisResult from "../../AnalysisResult.jsx"
import { findJdCandidate } from "../../jdCandidates.js"
import { normalizeJd } from "../../skills.js"
import SkillPicker from "./SkillPicker.jsx"

export default function AnalysisPage({
    activeView,
    loading,
    skills,
    model,
    handleBringToA,
    handleBringToB
}) {
    const {
        requiredSkills,
        position,
        histories,
        result,
        hasAnalyzed,
        historyError,
        hasLoadedHistory,
        historyLoading,
        showHistory,
        jd,
        originalExtractedSkills,
        jdSections,
        jdSource,
        jobCity,
        jobCityFilter,
        jobSource,

        uniqueCities,
        visibleJobs,
        requirement,
        jdLines,
        previewSections,
        addedSkills,
        removedSkills,

        setHasAnalyzed,
        setJd,
        setJdSections,
        setJdSource,
        setJobCity,
        setJobCityFilter,
        setJobSource,
        setOriginalExtractedSkills,
        setPosition,
        setRequiredSkills,
        setShowHistory,

        handleSaveJob,
        handleAnalyze,
        handleAnalyzeJD,
        handleLoadHistory,
        handleExtractJD,
        handleUseRequiredSkills,
        handleReuseHistory,
        handleLoadSavedJob,
        handlePreviewJDSections
    } = model

    return (
        <section id="analysis-view" aria-label="岗位分析" hidden={activeView !== "analysis"}>
        <div className="input-row">
          <label htmlFor="position-name">岗位名称</label>
          <input
            id="position-name"
            value={position}
            onChange={(event) => {
              setPosition(event.target.value)
              setJobSource("")
              setJobCity("")
              setHasAnalyzed(false)
            }}
            disabled={loading}
          />
        </div>

        <SkillPicker skills={skills} />

        <div className="input-row">
          <label htmlFor="position-description">岗位描述</label>
          <textarea
            id="position-description"
            placeholder="粘贴岗位描述"
            value={jd}
            onChange={(event) => {
              setJd(event.target.value)
              setJobSource("")
              setJobCity("")
              setOriginalExtractedSkills(null)
              setHasAnalyzed(false)
              setJdSections(null)
            }}
            disabled={loading}
          />
        </div>
        <div className="input-row">
            <label htmlFor="job-source">招聘来源</label>
            <input
              id="job-source"
              value={jobSource}
              onChange={(event) => setJobSource(event.target.value)}
              disabled={loading}
          />
            <label htmlFor = "job-city">城市</label>
            <input
              id = "job-city"
              value = {jobCity}
              onChange = {(event) => setJobCity(event.target.value)}
              disabled = {loading}
            />

        </div>
        <div className="form-actions action-group action-group-end">
          <button
            type="button"
            className="skills-action-button button-outline"
            onClick={handleExtractJD}
            disabled={loading}
          >
            先提取技能
          </button>
          <button
            type="button"
            className="skills-action-button button-outline"
            onClick={handlePreviewJDSections}
            disabled={loading}
          >
            预览 JD 三组
          </button>
        </div>

        {jdSections !== null && (
          <div className = "jd-preview">
            <p>职责：</p>
            {previewSections.responsibilities.length === 0 && <p>无</p>}
            <ul>
              {previewSections.responsibilities.map((record , index) => {
                const candidate = record.candidate
                return (
                  <li key = {index}>
                    {record.item}
                    <div>
                      {candidate ? "第" + candidate.lineNumber + "行 · " + candidate.text : "未找到原文候选"}
                    </div>
                  </li>
                )
              })}
            </ul>
            <p>必需技能：</p>
            <button
              className = "skills-action-button"
              type="button"
              onClick={() => handleUseRequiredSkills()}
              disabled={loading || previewSections.required_skills.length === 0}
            >
              使用必需项
            </button>
            {previewSections.required_skills.length === 0 && <p>无</p>}
            <ul>
              {previewSections.required_skills.map((record , index) => {
                const candidate = record.candidate
                return (
                  <li key = {index}>
                    {record.item}
                    <div>
                      {candidate ? "第" + candidate.lineNumber + "行 · " + candidate.text : "未找到原文候选"}
                    </div>
                  </li>
                )
              })}
            </ul>
            <p>加分项技能：</p>
            {previewSections.preferred_skills.length === 0 && <p>无</p>}
            <ul>
              {previewSections.preferred_skills.map((record , index) => {
                const candidate = record.candidate
                return (
                  <li key = {index}>
                    {record.item}
                    <div>
                      {candidate ? "第" + candidate.lineNumber + "行 · " + candidate.text : "未找到原文候选"}
                    </div>
                  </li>
                )
              })}
            </ul>
          </div>
        )}
        {(requiredSkills.trim() !== "" || jdSource !== null) && (
          <p className = "requirement-source">
            {requirement.kind === "manual" && "手工填写的岗位要求"}
            {requirement.kind === "current" && "岗位要求来自当前 JD"
            + (requirement.edited ? "（已手工修改）" : "")}
            {requirement.kind === "stale" && "岗位要求来自上一份 JD，与当前描述不一致"}
          </p>
        )}
        {requirement.kind === "stale" && (
          <div className = "action-group">
            <button 
              type = "button"
              className = "skills-action-button"
              onClick = {handleExtractJD}
              disabled={loading}
              >
                按新 JD 重新提取
              </button>
            <button
                type="button"
                className="skills-action-button"
                onClick={() => setJdSource(null)}
                disabled={loading}
              >
                保留这份要求（作为手工要求）
            </button>
          </div>
        )}
        <div className="input-row">
          <label htmlFor="required-skills">岗位要求</label>
          <input
            id="required-skills"
            value={requiredSkills}
            onChange={(event) => {
              setRequiredSkills(event.target.value)
              setHasAnalyzed(false)
            }}
            disabled={loading}
          />
        </div>
        <div className="form-actions action-group action-group-end">
          <button
            type="button"
            className="skills-action-button button-text"
            onClick={() => handleSaveJob()}
            disabled={loading || requirement.kind === "stale"}
          >
            保存岗位卡
          </button>
          <button
            type="button"
            className="skills-action-button button-text"
            onClick={() => handleBringToA()}
            disabled={loading || requirement.kind === "stale"}
          >
            带入岗位A
          </button>
          <button
            type="button"
            className="skills-action-button button-text"
            onClick={() => handleBringToB()}
            disabled={loading || requirement.kind === "stale"}
          >
            带入岗位B
          </button>
        </div>

        {originalExtractedSkills !== null && (
          <div className="extraction-preview">
            <p>原始提取技能</p>
            {originalExtractedSkills.length === 0 && <p>未提取到技能</p>}

            {originalExtractedSkills.map((skill, index) => {
              const candidate = findJdCandidate(jdLines, skill)

              return (
                <p key={index}>
                  {skill}
                  <span className="jd-candidate">
                    {" · "}{candidate ? `第 ${candidate.lineNumber} 行 · ${candidate.text}` : "未找到原文候选"}
                  </span>
                </p>
              )
            })}
            <p>新增技能：{addedSkills.length > 0 ? addedSkills.join("、") : "无"}</p>
            <p>移除技能：{removedSkills.length > 0 ? removedSkills.join("、") : "无"}</p>
            {(addedSkills.length > 0 || removedSkills.length > 0) && (
              <button
                className="skills-action-button"
                type="button"
                onClick={() => {
                  setRequiredSkills(originalExtractedSkills.join(","))
                  setHasAnalyzed(false)
                }}
              >
                恢复提取结果
              </button>
            )}
          </div>
        )}

        <div className="form-actions action-group action-group-end">
          <button
            className="button-outline"
            onClick={() => handleAnalyze()}
            disabled={loading || requirement.kind === "stale"}
          >
            {loading ? "分析中..." : "开始分析"}
          </button>

          <button
            className="analyze-button"
            onClick={() => handleAnalyzeJD()}
            disabled={loading}
          >
            {loading ? "分析中.." : "从JD分析"}
          </button>
        </div>

        {hasAnalyzed &&
          result.submittedJD &&
          (result.matched.length + result.missing.length > 0) && (
            <button
              className="skills-action-button"
              type="button"
              onClick={() => {
                const skillsCombined = result.matched.concat(result.missing).join(",")
                setJdSource({ jd: normalizeJd(result.submittedJD), skills: skillsCombined })
                setRequiredSkills(skillsCombined)
              }
            }
            >
              将提取技能填入岗位要求
            </button>
          )}
        {hasAnalyzed && <AnalysisResult result={result} />}

        <section className="history-section">
          <header className="history-header action-group">
            <h2>历史记录</h2>

            <div className="action-group">
              <button
                className="history-button button-outline"
                onClick={() => handleLoadHistory()}
                disabled={historyLoading}
              >
                {historyLoading ? "加载中..." : "加载历史"}
              </button>

              {hasLoadedHistory && (
                <button
                  className="history-button button-text"
                  onClick={() => setShowHistory(!showHistory)}
                >
                  {showHistory ? "收起历史" : "展开历史"}
                </button>
              )}
            </div>
          </header>

          <p className="error-message">{historyError}</p>

          {showHistory && hasLoadedHistory && (
            <div>
              <p>已加载历史记录：{histories.length} 条</p>

              {histories.length === 0 && <p>暂无历史记录</p>}

              <ul>
                {histories.map((history) => (
                  <li key={history.id}>
                    {history.position}-{(history.rate * 100).toFixed(1)}%
                    -(分析编号：{history.id})
                    来源:{history.source === "manual" ? "手动输入分析" : history.source === "jd" ? "JD提取分析" : "历史未标记"}
                    <button
                      className = "history-reuse-button"
                      type="button"
                      onClick={() => handleReuseHistory(history)}
                      disabled = {loading}
                    >
                      复用记录
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
        <section className="saved-section">
          <header className="saved-header action-group">
             <p>已保存岗位</p>
             <label htmlFor="saved-job-city-filter">城市</label>
             <select
             id = "saved-job-city-filter"
             value = {jobCityFilter}
             onChange = {(event) => {
             setJobCityFilter(event.target.value)
             }}>
              <option value = "">全部城市</option>
              {uniqueCities.map(city => (
                <option key={city} value={city}>{city}</option>
              ))}
             </select>
          </header>

        {visibleJobs.map((job) => (
          <details key={job.id}>
            <summary>{job.position}</summary>
            <p>岗位 ID：{job.id}</p>
            <p>招聘来源：{job.source}</p>
            <p>岗位要求：{job.requiredSkills}</p>
            <p>城市：{job.city || "未填写"}</p>
            <p style={{ whiteSpace: "pre-wrap" }}>{job.jd}</p>

          <button
            className = "load-button"
            type = "button"
            onClick = {() => handleLoadSavedJob(job)}
            disabled = {loading}
            >
              载入分析
            </button>
          </details>
        ))}
        </section>
      </section>
    )
}