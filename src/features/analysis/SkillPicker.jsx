import { useState } from "react"
function SkillPicker({skills}){
    const skillList = skills
    const skill = skillList.split(",").map(skill => skill.trim()).filter(skill => skill !== "")
    const [selectedSkill, setSelectedSkill] = useState("")
    const validSelectedSkill = skill.includes(selectedSkill) ? selectedSkill : "" // 确保选择的技能在技能列表中
    const [summary, setSummary] = useState("")
    const [source, setSource] = useState("")

    return (
      <>
        <div className="input-row">
          <label htmlFor="evidence-skill">证据技能</label>
          <select
            id="evidence-skill"
            className="skill-picker"
            value={validSelectedSkill}
            onChange={(event) => {
              setSelectedSkill(event.target.value)
              const nextSkill = event.target.value.toLowerCase()
              const record = JSON.parse(localStorage.getItem(`asa.profile.evidence.${nextSkill}`) || "{}")
              setSummary(record.summary || "")
              setSource(record.source || "")
            }}
          >
            <option value="">请选择技能</option>
            {skill.map((skill, index) => (
              <option key={index} value={skill}>
                {skill}
              </option>
            ))}
          </select>
        </div>

        {validSelectedSkill && (
          <>
            <div className="input-row">
              <label htmlFor="evidence-summary">证据摘要</label>
              <input
                id="evidence-summary"
                type="text"
                placeholder="填写这项技能的使用经历"
                value={summary}
                onChange={(event) => setSummary(event.target.value)}
              />
            </div>
            <div className="input-row">
              <label htmlFor="evidence-source">证据来源</label>
              <input
                id="evidence-source"
                type="text"
                placeholder="例如学习笔记或项目记录"
                value={source}
                onChange={(event) => setSource(event.target.value)}
              />
            </div>
            <div className="form-actions">
              <button
                className="skills-action-button"
                type="button"
                onClick={() => {
                  const evidence = JSON.stringify({
                    summary,
                    source
                  })
                  if (!validSelectedSkill || summary.trim() === "") {
                    return
                  }
                  localStorage.setItem(`asa.profile.evidence.${validSelectedSkill.toLowerCase()}`, evidence)
                }}
              >
                保存证据
              </button>
            </div>
          </>
        )}
      </>
    )
}

export default SkillPicker