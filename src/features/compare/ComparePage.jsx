import CompareProfilePreview from "./CompareProfilePreview"

const PARTIAL_COVERAGE_FIELDS = [
  ["jdExcerpt", "JD 原句"],
  ["evidenceNote", "已有个人证据"],
  ["remainingGap", "还缺什么"],
]
function formatJobSource(source) {
  if (source === undefined) return "未记录"
  if (source === null || source === "") return "未填写"
  return typeof source === "string" ? source : "未记录"
}

function formatConfirmedGaps(reviews, targetStatus = "已确认缺失"){
  return Object.keys(reviews).filter((skill) =>
	  reviews[skill] === targetStatus
    ).join("、") || "无"
}

export default function ComparePage({
  activeView,
  loading,
  archive,
  model,
  handleLearnGap,
  gapLearningDisabled,
}) {
  const {
    compareJobSources,
    compareProfileVersion,
    compareResult,
    educationA,
    educationB,
    graduationTimeA,
    graduationTimeB,
    jdTextA,
    jdTextB,
    majorA,
    majorB,
    partialCoverageDetails,
    positionA,
    positionB,
    requiredSkillsA,
    requiredSkillsB,
    requirementReviews,
    savedCompareSnapshots,
    submittedBringSource,
    submittedCompareInput,
    submittedJdTextA,
    submittedJdTextB,

    requirementA,
    requirementB,

    setBringSource,
    setCompareJobSources,
    setCompareProfileVersion,
    setEducationA,
    setEducationB,
    setGraduationTimeA,
    setGraduationTimeB,
    setJdSourceA,
    setJdSourceB,
    setJdTextA,
    setJdTextB,
    setMajorA,
    setMajorB,
    setPositionA,
    setPositionB,
    setRequiredSkillsA,
    setRequiredSkillsB,

    handleRequirementReview,
    handlePartialCoverageChange,
    handleCompare,
    handleSaveCompareSnapshot,
  } = model

  const selectedProfile = archive?.[compareProfileVersion]

  return (
    <section id="compare-view" aria-labelledby="compare-view-title" hidden={activeView !== "compare"}>
        <h2 id="compare-view-title">双岗位比较</h2>
        <div className = "input-row">
          <label htmlFor = "compare-profile-version">个人档案版本</label>
          <select
            id = "compare-profile-version"
            value = {compareProfileVersion}
            onChange = {(event) => setCompareProfileVersion(event.target.value)}
          >
            <option value = "">请选择档案版本</option>
            {archive?.current && <option value = "current">当前档案</option>}
            {archive?.previous && <option value = "previous">上一份档案</option>}
          </select>
        </div>
        <CompareProfilePreview
          profile = {selectedProfile}
        />
        <div className="compare-form-grid">
          <div className="compare-form-card">
            <div className = "input-row">
              <label htmlFor = "compare-position-a">A 岗位名</label>
              <input
                id = "compare-position-a"
                value = {positionA}
                onChange = {(event) => {
                  setPositionA(event.target.value)
                  setCompareJobSources(previous => ({ ...previous, A: null }))
                }}
              />
            </div>
            <div className = "input-row">
              <label htmlFor = "requiredSkillsA">A 岗位要求</label>
              <input
                id = "requiredSkillsA"
                value = {requiredSkillsA}
                onChange = {(event) => setRequiredSkillsA(event.target.value)}
              />
            </div>
            <div className = "input-row">
              <label htmlFor = "jdTextA">A 岗位 JD 原文(可选)</label>
              <textarea
                id = "jdTextA"
                value = {jdTextA}
                onChange = {(event) => {
                  setJdTextA(event.target.value)
                  setCompareJobSources(previous => ({ ...previous, A: null }))
                  setEducationA("")
                  setMajorA("")
                  setGraduationTimeA("")
                }
              }
              />
               <label htmlFor="compare-job-source-a">A 岗招聘来源（可选）</label>
               <input
                 id="compare-job-source-a"
                 value={compareJobSources.A ?? ""}
                 onChange={event => {
                   const source = event.target.value
                   setCompareJobSources(previous => ({ ...previous, A: source || null }))
                 }}
                 disabled={loading}
               />
               <label htmlFor = "educationA">A 岗位学历要求</label>
               <input
                 id = "educationA"
                 value = {educationA}
                 onChange = {(event) => setEducationA(event.target.value)}
                 />
               <label htmlFor = "majorA">A 岗位专业要求</label>
               <input
                 id = "majorA"
                 value = {majorA}
                 onChange = {(event) => setMajorA(event.target.value)}
               />
               <label htmlFor = "graduationTimeA">毕业时间要求</label>
               <input
                 id = "graduationTimeA"
                 value = {graduationTimeA}
                 onChange = {(event) => setGraduationTimeA(event.target.value)}
               />
              {requirementA.kind === "stale" && (
                <>
                  <p className="requirement-source">
                    A 岗位的要求来自上一份 JD，与当前描述不一致。
                  </p>
                  <button
                    type="button"
                    className="skills-action-button"
                    onClick={() => {
                      setJdSourceA(null)
                      setBringSource(prev => ({ ...prev, A: "manual" }))
                    }}
                    disabled={loading}
                  >
                    保留这份要求（作为手工要求）
                  </button>
                </>
              )}
            </div>
          </div>
          <div className="compare-form-card">
            <div className = "input-row">
              <label htmlFor = "compare-position-b">B 岗位名</label>
              <input
                id = "compare-position-b"
                value = {positionB}
                onChange = {(event) => {
                  setPositionB(event.target.value)
                  setCompareJobSources(previous => ({ ...previous, B: null }))
                }}
              />
            </div>
            <div className = "input-row">
              <label htmlFor = "requiredSkillsB">B 岗位要求</label>
              <input
                id = "requiredSkillsB"
                value = {requiredSkillsB}
                onChange = {(event) => setRequiredSkillsB(event.target.value)}
              />
            </div>
            <div className = "input-row">
              <label htmlFor = "jdTextB">B 岗位 JD 原文(可选)</label>
              <textarea
                id = "jdTextB"
                value = {jdTextB}
                onChange = {(event) => {
                  setJdTextB(event.target.value)
                  setCompareJobSources(previous => ({ ...previous, B: null }))
                  setEducationB("")
                  setMajorB("")
                  setGraduationTimeB("")
                }
              }
              />
               <label htmlFor="compare-job-source-b">B 岗招聘来源（可选）</label>
               <input
                 id="compare-job-source-b"
                 value={compareJobSources.B ?? ""}
                 onChange={event => {
                   const source = event.target.value
                   setCompareJobSources(previous => ({ ...previous, B: source || null }))
                 }}
                 disabled={loading}
               />
               <label htmlFor = "educationB">B 岗位学历要求</label>
               <input
                 id = "educationB"
                 value = {educationB}
                 onChange = {(event) => setEducationB(event.target.value)}
                 />
               <label htmlFor = "majorB">B 岗位专业要求</label>
               <input
                 id = "majorB"
                 value = {majorB}
                 onChange = {(event) => setMajorB(event.target.value)}
                 />
               <label htmlFor = "graduationTimeB">毕业时间要求</label>
               <input
                 id = "graduationTimeB"
                 value = {graduationTimeB}
                 onChange = {(event) => setGraduationTimeB(event.target.value)}
                 />
              {requirementB.kind === "stale" && (
                <>
                  <p className = "requirement-source">
                    B 岗位的要求来自上一份 JD，与当前描述不一致。
                  </p>
                  <button
                    type="button"
                    className="skills-action-button"
                    onClick={() => {
                      setJdSourceB(null)
                      setBringSource(prev => ({ ...prev, B: "manual" }))
                    }}
                    disabled={loading}
                  >
                    保留这份要求（作为手工要求）
                  </button>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="compare-actions action-group action-group-end">
          <button
            className="compare-button analyze-button"
            onClick={() => handleCompare()}
            disabled={loading}
          >
            对比岗位
          </button>
        </div>
        {compareResult.length > 0 && (
          <section className="compare-results" aria-labelledby="compare-results-title">
            <h3 id="compare-results-title">双岗位比较结果</h3>
            <button
            type = "button"
            className = "compare-button save-button"
            onClick = {() => handleSaveCompareSnapshot()}
            disabled = {loading}
            >
              保存对比快照
            </button>
            <div className="compare-results-grid">
              {compareResult.map((item, index) => {
                  const side = index === 0 ? "A" : "B"
                return (
                  <article className="compare-result-card" key={index}>
                  <h4>岗位 {item.position}</h4>
                  <p className = "requirement-source">
                    {submittedBringSource[side] === "jd" && "要求来源：来自 JD"}
                    {submittedBringSource[side] === "manual" && "要求来源：手工填写"}
                  </p>
                  <p className="compare-result-label">匹配率</p>
                  <p className="compare-result-rate">{(item.rate * 100).toFixed(1)}%</p>
                  {side === "A" && (
                     <p>
                        学历要求: {submittedCompareInput?.hardConditions?.A?.education || "未录入"}
                     </p>
                  )}
                  {side === "B" && (
                     <p>
                        学历要求: {submittedCompareInput?.hardConditions?.B?.education || "未录入"}
                     </p>
                  )}
                  <p>专业要求：{submittedCompareInput?.hardConditions?.[side]?.major || "未录入"}</p>
                  <p>毕业时间要求：{submittedCompareInput?.hardConditions?.[side]?.graduationTime || "未录入"}</p>
                  <ul>
                    {item.matched.map((skill) => {
                      const evidenceSkills = item.matched_options?.[skill] ?? [skill]
                      const submittedProfile = submittedCompareInput?.profile
                      let record = null

                      for (const evidenceSkill of evidenceSkills) {
                        const key = evidenceSkill.toLowerCase()
                        let candidate

                        if (Array.isArray(submittedProfile?.skills)) {
                          candidate = submittedProfile.evidence?.[key]
                        } else {
                          try {
                            const text = localStorage.getItem(`asa.profile.evidence.${key}`)
                            candidate = text === null ? null : JSON.parse(text)
                          } catch {
                            continue
                          }
                        }

                        if (typeof candidate?.summary === "string" && candidate.summary.trim()) {
                          record = {
                            summary: candidate.summary,
                            source: typeof candidate.source === "string" ? candidate.source : "",
                          }
                          break
                        }
                      }

                      return (
                        <li key={skill}>
                          <div>{skill}</div>
                          {record ? (
                            <div>
                              <div>摘要：{record.summary}</div>
                              <div>来源：{record.source || "未填写"}</div>
                            </div>
                          ) : (
                            <div>暂无个人证据</div>
                          )}
                        </li>
                      )
                    })}
                  </ul>
                  <p className="compare-result-missing">
                    <span>缺失技能</span>
                    <strong>{item.missing.length === 0 ? "无" : item.missing.map((skill) => 
                      {const status = requirementReviews[side]?.[skill] ?? "待确认"
                        return <span className = "missing-skill-item" key={skill}>
                          {skill}({status})
                          <span className = "missing-skill-actions">  
                          {status === "已确认缺失" && (
                            <button
                            type = "button"
                            onClick = {() => handleLearnGap({
                              position: item.position,
                              side: side,
                              skill: skill,
                            })} 
                            disabled = {gapLearningDisabled}
                          >
                            进入知识库
                          </button>
                          )}
                          {status === "待确认" && (
                            <button
                            type = "button"
                            onClick = {() => handleRequirementReview(side, skill, "已确认缺失")}
                          >
                            确认缺失
                          </button>
                          )}
                          {status !== "待确认" && (
                            <button
                            type = "button"
                            onClick = {() => handleRequirementReview(side, skill, "待确认")}
                          >
                            撤回确认
                          </button>
                          )}
                          {status === "待确认" && (
                          <button
                          type = "button"
                          onClick = {() => handleRequirementReview(side, skill, "部分覆盖")}
                          >
                           标记部分覆盖
                           </button>
                           )}
                           </span>
                           {status === "部分覆盖" && (
                             <span style={{ display: "grid", gap: "8px" }}>
                               {PARTIAL_COVERAGE_FIELDS.map(([field, label]) => (
                                 <label key={field}>
                                   {label}
                                   <textarea
                                     aria-label={side + " 岗 " + skill + " " + label}
                                     rows={2}
                                     value={partialCoverageDetails[side]?.[skill]?.[field] ?? ""}
                                     onChange={event =>
                                       handlePartialCoverageChange(side, skill, field, event.target.value)
                                     }
                                   />
                                 </label>
                               ))}
                             </span>
                           )}
                           </span>
                      })}
                    </strong>

                  </p>
                      {index === 1 && (
                        submittedJdTextB.trim() ? (
                          <details>
                            <summary>查看本次 JD 原文</summary>
                            <pre style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>
                              {submittedJdTextB}
                            </pre>
                          </details>
                        ) : (
                          <p>未提供 JD 原文</p>
                        )
                      )}
                      {index === 0 && (
                        submittedJdTextA.trim() ? (
                          <details>
                            <summary>查看本次 JD 原文</summary>
                            <pre style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>
                              {submittedJdTextA}
                            </pre>
                          </details>
                        ) : (
                          <p>未提供 JD 原文</p>
                        )
                      )}
                </article>
                )
              })}
            </div>
          </section>
        )}
        {savedCompareSnapshots.map(snapshot => (
          <details key={snapshot.id}>
            <summary>比较快照 {snapshot.id.slice(0, 8)}</summary>
            {Array.isArray(snapshot.result) &&
            snapshot.result.map((item, index) => item && (
              <div key={index}>
                <p>
                  {index === 0 ? "A" : "B"} 岗 {item.position} ·
                  匹配率 {item.rate === null ? "未记录" : `${(item.rate * 100).toFixed(1)}%`}
                </p>
                  {item.matched === null && <p>匹配技能：未记录</p>}
                  {item.matched?.length === 0 && <p>匹配技能：无</p>}

                  {item.matched?.length > 0 && (
                    <ul>
                      {item.matched.map(skill => {
                        const savedOptions = item.matched_options?.[skill]
                        const candidates = Array.isArray(savedOptions) && savedOptions.length > 0
                          ? savedOptions
                          : [skill]

                        const savedEvidence = snapshot.input.profile?.evidence
                        const record = candidates
                          .filter(candidate => typeof candidate === "string")
                          .map(candidate => savedEvidence?.[candidate.trim().toLowerCase()])
                          .find(evidence =>
                            typeof evidence?.summary === "string" && evidence.summary.trim()
                          )

                        return (
                          <li key={skill}>
                            <p>{skill}：{record ? "有证据" : "暂无已保存证据"}</p>
                            {record && (
                              <>
                                <p>摘要：{record.summary}</p>
                                <p>来源：{typeof record.source === "string" && record.source.trim()
                                  ? record.source
                                  : "未填写"}</p>
                              </>
                            )}
                          </li>
                        )
                      })}
                    </ul>
                  )}
                    {Array.isArray(item.missing) ? (
                        item.missing.length > 0 && (
                          <ul>
                            {item.missing
                              .filter(skill => typeof skill === "string")
                              .map(skill => {
                                const side = index === 0 ? "A" : "B"
                                const savedStatus = snapshot.requirementReviews[side]?.[skill]
                                const status =
                                  savedStatus === "部分覆盖" || savedStatus === "已确认缺失"
                                    ? savedStatus
                                    : "待确认"

                                const detail = snapshot.partialCoverageDetails?.[side]?.[skill]

                                return (
                                  <li key={skill}>
                                    {skill}：{status}
                                    {status === "已确认缺失" && (
                                      <button
                                        type = "button"
                                        onClick = {() => handleLearnGap({
                                          position: item.position,
                                          side: side,
                                          skill: skill,
                                          snapshotId: snapshot.id,
                                        })} 
                                        disabled = {gapLearningDisabled}
                                      >
                                        进入知识库
                                      </button>
                                    )}
                                    {status === "部分覆盖" && (
                                      <dl>
                                        {PARTIAL_COVERAGE_FIELDS.map(([field, label]) => {
                                          const value = detail?.[field]
                                          return (
                                            <div key={field}>
                                              <dt>{label}</dt>
                                              <dd style={{ whiteSpace: "pre-wrap" }}>
                                                {typeof value === "string" && value.trim() ? value : "未记录"}
                                              </dd>
                                            </div>
                                          )
                                        })}
                                      </dl>
                                    )}
                                  </li>
                                )
                              })}
                          </ul>
                        )
                      ) : (
                        <p>缺失项未记录</p>
                      )}
              </div>
            ))}
            <p>快照ID: {snapshot.id}</p>
            <p>A岗原文: {snapshot.jdTexts.A}</p>
            <p>B岗原文: {snapshot.jdTexts.B}</p>
            <p>A岗来源: {formatJobSource(snapshot.input.jobSources.A)}</p>
            <p>B岗来源: {formatJobSource(snapshot.input.jobSources.B)}</p>
            <p>A 岗实际输入：{snapshot.input.request.positions[0].required_skills.join("、")}</p>
            <p>B 岗实际输入：{snapshot.input.request.positions[1].required_skills.join("、")}</p>
            <p>A 岗学历要求: {snapshot.input.hardConditions?.A?.education || "未录入"}</p>
            <p>B 岗学历要求: {snapshot.input.hardConditions?.B?.education || "未录入"}</p>
            <p>A 岗专业要求: {snapshot.input.hardConditions?.A?.major || "未录入"}</p>
            <p>B 岗专业要求: {snapshot.input.hardConditions?.B?.major || "未录入"}</p>
            <p>A 岗毕业时间要求: {snapshot.input.hardConditions?.A?.graduationTime || "未录入"}</p>
            <p>B 岗毕业时间要求: {snapshot.input.hardConditions?.B?.graduationTime || "未录入"}</p>
            <p>本次参评技能: {Array.isArray(snapshot.input.request.user_skills)
              ? snapshot.input.request.user_skills.join("、") || "未记录"
              : "未记录"}
            </p>
            <p>档案版本: {snapshot.input.profileVersion}</p>
            <p>档案来源: {snapshot.input.profile?.source}</p>
            <p>本次档案证据</p>
            {Object.entries(snapshot.input.profile?.evidence ?? {}).map(([skill, record]) => (
              <p key={skill}>
                {skill}：{record?.summary || "未记录摘要"}（来源：{record?.source || "未记录"}）
              </p>
            ))}
            <p>A岗确认缺口: {formatConfirmedGaps(snapshot.requirementReviews.A)}</p>
            <p>A岗部分覆盖: {formatConfirmedGaps(snapshot.requirementReviews.A, "部分覆盖")}</p>
            <p>B岗确认缺口: {formatConfirmedGaps(snapshot.requirementReviews.B)}</p>
            <p>B岗部分覆盖: {formatConfirmedGaps(snapshot.requirementReviews.B, "部分覆盖")}</p>
          </details>
        ))}
      </section>
  )
}