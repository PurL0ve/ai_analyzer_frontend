import "./App.css"
import { useState, useEffect, useRef } from "react"
import AnalysisResult from "./AnalysisResult"
import { findJdCandidate } from "./jdCandidates"
import { attachJdCandidates } from "./jdCandidates"
import { normalizeJd, requirementState } from "./skills.js"
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000"

async function postJson(path, payload, fallbackMessage) {
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), 35_000)

  try {
    let response
    try {
      response = await fetch(`${API_BASE_URL}${path}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
        signal: controller.signal,
      })
    } catch {
      if (controller.signal.aborted) {
        return {
          "ok": false,
          "message": "请求等待超时，请稍后重试",
        }
      } else {
        return {
          "ok": false,
          "message": "无法连接分析服务，请确认后端已启动后重试"
        }
      }
    }

    if (!response.ok) {
      const errorData = await response.json()
      const message = errorData.detail

      if (typeof message === "string" && message.trim() !== "") {
        return {
          "ok": false,
          "message": message
        }
      }
      return {
        "ok": false,
        "message": fallbackMessage
      }
    }

    const data = await response.json()
    return {
      "ok": true,
      "body": data,
      "status": response.status,
    }

  } catch {
    if (controller.signal.aborted) {
      return {
        "ok": false,
        "message": "请求等待超时，请稍后重试",
      }
    } else {
      return {
        "ok": false,
        "message": fallbackMessage
      }
    }
  } finally {
    clearTimeout(timeoutId)
  }
}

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

  function readLegacyCompareSnapshots() {
    const savedText = localStorage.getItem("asa.compare-snapshot")

    if (savedText === null) {
      return []
    }

    try {
      const parsed = JSON.parse(savedText)

      if (Array.isArray(parsed)) {
        return parsed
      }

      if (parsed !== null && typeof parsed === "object") {
        return [parsed]
      }

      return []
    } catch {
      return []
    }
  }
  function readSavedJobs(){
    const savedText = localStorage.getItem("asa.saved-jobs")

      let existingJobs

      if (savedText === null){
        existingJobs = []
      } else {
        existingJobs = JSON.parse(savedText)
      }
      if (!Array.isArray(existingJobs)){
        return []
      }

      return existingJobs.filter(job =>
        typeof job?.id === "string" &&
        typeof job.position === "string" &&
        typeof job.source === "string" &&
        typeof job.requiredSkills === "string" &&
        typeof job.jd === "string"
      )

  }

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

function normalizeSnapshot(snapshot){
    if (typeof snapshot?.id !== "string") return null

    const jdA = snapshot.jdTexts?.A
    const jdB = snapshot.jdTexts?.B

    const sourceA = snapshot.input?.jobSources?.A
    const sourceB = snapshot.input?.jobSources?.B

    const positions = snapshot.input?.request?.positions
    const requiredA = positions?.[0]?.required_skills
    const requiredB = positions?.[1]?.required_skills

    const safeRequiredA = Array.isArray(requiredA)
      ? requiredA.filter(skill => typeof skill === "string")
      : []
    const safeRequiredB = Array.isArray(requiredB)
      ? requiredB.filter(skill => typeof skill === "string")
      : []

    const result = Array.isArray(snapshot.result)
      ? snapshot.result.slice(0, 2).map(item => {
          if (typeof item?.position !== "string") return null

          return {
            ...item,
            rate: Number.isFinite(item.rate) ? item.rate : null,
            matched: Array.isArray(item.matched)
              ? item.matched.filter(skill => typeof skill === "string")
              : null,
          }
        })
      : []

    const normalizeReviews = reviews =>
      reviews !== null && typeof reviews === "object" && !Array.isArray(reviews)
        ? reviews
        : {}

    const savedProfileVersion = snapshot.input?.profileVersion
    const savedProfile = snapshot.input?.profile

    return {
      ...snapshot,
      result,
      jdTexts: {
        A: typeof jdA === "string" ? jdA : "",
        B: typeof jdB === "string" ? jdB : "",
      },
      input: {
        ...snapshot.input,
         profileVersion: typeof savedProfileVersion === "string" ? savedProfileVersion : "",
            profile: savedProfile && typeof savedProfile === "object" && !Array.isArray(savedProfile)
            ? {
            ...savedProfile,
            source: typeof savedProfile.source === "string" ? savedProfile.source : "",
            }
        : null,
        jobSources: {
          A: typeof sourceA === "string" ? sourceA : sourceA === null ? null : undefined,
          B: typeof sourceB === "string" ? sourceB : sourceB === null ? null : undefined,
        },
        request: {
          ...snapshot.input?.request,
          positions: [
            { ...positions?.[0], required_skills: safeRequiredA },
            { ...positions?.[1], required_skills: safeRequiredB },
          ],
        },
      },
      requirementReviews: {
        A: normalizeReviews(snapshot.requirementReviews?.A),
        B: normalizeReviews(snapshot.requirementReviews?.B),
      },
    }
  }

    async function fetchCompareSnapshots() {
    const response = await fetch(`${API_BASE_URL}/compare-snapshot`)

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`)
    }

    const responseData = await response.json()
    return responseData.snapshots
    .filter(snapshot => Array.isArray(snapshot?.input?.request?.positions))
    .map(normalizeSnapshot)
    .filter(Boolean)
  }

  async function loadCompareSnapshots() {
  const snapshots = await fetchCompareSnapshots()
  const serverIds = new Set(snapshots.map(snapshot => snapshot.id))

  const snapshotsToUpload = readLegacyCompareSnapshots().filter(snapshot =>
    typeof snapshot?.id === "string" &&
    Array.isArray(snapshot.input?.request?.positions) &&
    !serverIds.has(snapshot.id)
  )

  let uploadFailed = false

  for (const snapshot of snapshotsToUpload) {
    if (serverIds.has(snapshot.id)) continue

    const result = await postJson(
      "/compare-snapshot",
      { snapshot },
      "迁移旧比较快照失败"
    )

    if (!result.ok) {
      uploadFailed = true
      continue
    }

    serverIds.add(snapshot.id)
    snapshots.push(normalizeSnapshot(snapshot))
  }

  return { snapshots, uploadFailed }
}

  async function fetchProfileVersions() {
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), 10_000)

    try {
      const response = await fetch(`${API_BASE_URL}/profile-versions`, {
        signal: controller.signal,
      })

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`)
      }

      return await response.json()
    } finally {
      clearTimeout(timeoutId)
    }
  }

  async function fetchSavedJobs() {
    const response = await fetch(`${API_BASE_URL}/saved-jobs`)

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`)
    }

    const responseData = await response.json()
    return responseData.jobs
  }

  async function postSavedJob(job){
    const response = await fetch(`${API_BASE_URL}/saved-jobs`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(job),
    })

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`)
    }
  }

    async function loadSavedJobs(){
    let localJobs = []
    try{
      localJobs = readSavedJobs()
    } catch {
      console.warn("无法读取浏览器里的旧岗位卡")
    }
    const serverJobs = await fetchSavedJobs()

    const serverIds = new Set(serverJobs.map(job => job.id))
    const jobsToUpload = localJobs.filter(job => !serverIds.has(job.id))

    const migratedJobs = []
    let uploadFailed = false

    for (const job of jobsToUpload) {
      if (serverIds.has(job.id)) continue

      try {
        await postSavedJob(job)
        serverIds.add(job.id)
        migratedJobs.push(job)
      } catch {
        uploadFailed = true
      }
    }

    return { jobs: [...serverJobs, ...migratedJobs], uploadFailed }
      }

function App() {
  const [skills, setSkills] = useState("")
  const [requiredSkills, setRequiredSkills] = useState("")
  const [position, setPosition] = useState("")
  const [histories, setHistories] = useState([])
  const [result, setResult] = useState({
    matched: [],
    missing: [],
    rate: 0
  })
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)
  const [hasAnalyzed, setHasAnalyzed] = useState(false)
  const [historyError, setHistoryError] = useState("")
  const [hasLoadedHistory, setHasLoadedHistory] = useState(false)
  const [historyLoading, setHistoryLoading] = useState(false)
  const [showHistory, setShowHistory] = useState(false)
  const [jd, setJd] = useState("")
  const [originalExtractedSkills, setOriginalExtractedSkills] = useState(null)
  const [jdSections, setJdSections] = useState(null)
  const [positionA, setPositionA] = useState("")
  const [educationA, setEducationA] = useState("")
  const [educationB, setEducationB] = useState("")
  const [majorA, setMajorA] = useState("")
  const [majorB, setMajorB] = useState("")
  const [graduationTimeA, setGraduationTimeA] = useState("")
  const [graduationTimeB, setGraduationTimeB] = useState("")
  const [positionB, setPositionB] = useState("")
  const [requiredSkillsA, setRequiredSkillsA] = useState("")
  const [requiredSkillsB, setRequiredSkillsB] = useState("")
  const [jdTextB, setJdTextB] = useState("")
  const [jdSourceB, setJdSourceB] = useState(null)
  const [submittedJdTextB, setSubmittedJdTextB] = useState("")
  const [jdTextA, setJdTextA] = useState("")
  const [jdSourceA, setJdSourceA] = useState(null)
  const [submittedJdTextA, setSubmittedJdTextA] = useState("")
  const [compareResult, setCompareResult] = useState([])
  const [requirementReviews, setRequirementReviews] = useState({ A: {}, B: {} })
  const [partialCoverageDetails, setPartialCoverageDetails] = useState({ A: {}, B: {} })
  const [bringSource, setBringSource] = useState({ A: null, B: null })
  const [submittedBringSource, setSubmittedBringSource] = useState({ A: null, B: null })
  const [activeView, setActiveView] = useState("analysis")
  const [jdSource, setJdSource] = useState(null)
  const [jobCity, setJobCity] = useState("")
  const [jobCityFilter, setJobCityFilter] = useState("")
  const [profile, setProfile] = useState("")
  const [previewBrowse,setPreViewBrowse] = useState(null)
  const [archiveEdit, setArchiveEdit] = useState(null)
  const [profileSaving, setProfileSaving] = useState(false)
  const profileSaveInFlightRef = useRef(false)
  const [profileItem, setProfileItem] = useState("")
  const [profileSource, setProfileSource] = useState("")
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
  const [savedJobs, setSavedJobs]= useState(() => {
    try {
      return readSavedJobs()
    } catch {
      return []
    }
  })
  const savedJobsLoadRef = useRef(null)
  const cities = savedJobs.filter(job => job.city).map(job => job.city)
  const uniqueCities = [... new Set(cities)]
  const visibleJobs =
  jobCityFilter === ""
  ? savedJobs
  : savedJobs.filter(job => job.city === jobCityFilter)
  const [jobSource, setJobSource] = useState("")
  const [submittedCompareInput, setSubmittedCompareInput] = useState(null)
  const [compareJobSources, setCompareJobSources] = useState({A: null, B: null})
  const [compareProfileVersion, setCompareProfileVersion] = useState("")
  const [savedCompareSnapshots, setSavedCompareSnapshots] = useState([])
  const compareSnapshotsLoadRef = useRef(null)
  const [pdfResult, setPdfResult] = useState(null)
  const [pdfError, setPdfError] = useState("")
  const [regQuery, setRegQuery] = useState("")
  const [regResult, setRegResult] = useState(null)
  const [regError, setRegError] = useState("")
  const [regSearching, setRegSearching] = useState(false)

  useEffect(() => {
    if (compareSnapshotsLoadRef.current === null) {
      compareSnapshotsLoadRef.current = loadCompareSnapshots()
    }

    compareSnapshotsLoadRef.current
      .then(({ snapshots, uploadFailed }) => {
        const loadedIds = new Set(snapshots.map(snapshot => snapshot.id))

        setSavedCompareSnapshots(currentSnapshots => [
          ...currentSnapshots.filter(snapshot => !loadedIds.has(snapshot.id)),
          ...snapshots,
        ])

        if (uploadFailed) {
          setError("部分旧比较快照迁移失败，请刷新后重试")
        }
      })
      .catch(() => {
        setError("加载比较快照失败，请刷新后重试")
      })
  }, [])

  useEffect(() =>{
    async function loadProfileVersions(){
      try{

        const serverArchive = await fetchProfileVersions()

      if (serverArchive.current){
        setArchive(serverArchive)
      }
    }catch(error){
      console.error("加载个人档案失败", error)
    }
  }
    loadProfileVersions()
  }, [])
  useEffect(() => {
    if (savedJobsLoadRef.current === null){
      savedJobsLoadRef.current = loadSavedJobs()
    }
    savedJobsLoadRef.current.then(({ jobs, uploadFailed }) => {
      setSavedJobs(currentJobs => {
        const loadedIds = new Set(jobs.map(job => job.id))
        return [...jobs, ...currentJobs.filter(job => !loadedIds.has(job.id))]
      })
      if (uploadFailed) {
        setError("部分旧岗位卡迁移失败，请刷新后重试")
      }
    }).catch(() =>
      setError("加载岗位卡失败，请刷新后重试")
    )
  }, [])

  const [files,setfiles] = useState(null)
  function handlePdfChange(event){
    const file = event.target.files[0]
    if (!file) return
    setfiles(file)
  }

  async function inspectDraft() {
    if(!files) return
    setRegSearching(true)
    try{
    const draft = new Request(`${API_BASE_URL}/rag/documents`, {
      method: "POST",
    headers:{
      "Content-Type": "application/pdf"
    },
      body: files,
    })
    const response = await fetch(draft)
    const data = await response.json()
    if(!response.ok){
      setPdfError(data.detail || "PDF 导入失败,请重试")
      return
    }
    setPdfError("")

    const address = URL.createObjectURL(files)
    setPdfResult({ ...data, sourceUrl: address })
  }catch(error){
    setPdfError("PDF 导入失败,请重试")
  }finally{
    setRegSearching(false)
  }
}

  async function handleRagSearch(){
    if(!pdfResult) {
      setRegError("请先上传 PDF 文件")
      return
    }

    const search = new Request(`${API_BASE_URL}/rag/search`, {
      method: "POST",
      headers:{
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        query: regQuery,
        chunks: pdfResult?.chunks,
      })
    }
  )
    setRegSearching(true)
    try{
      const response = await fetch(search)
      const data = await response.json()

    if(!response.ok){
      setRegError(data.detail || "RAG 搜索失败,请重试")
      return
    }
    setRegError("")
    setRegResult(data.results)
  }catch(error){
    setRegError("RAG 搜索失败,请重试")
  }finally{
    setRegSearching(false)
  }
}

  function formatConfirmedGaps(reviews, targetStatus = "已确认缺失"){
  return Object.keys(reviews).filter((skill) =>
	  reviews[skill] === targetStatus
    ).join("、") || "无"
  }

    async function handleSaveJob() {

    if (
      position.trim() === "" ||
      jd.trim() === "" ||
      requiredSkills.trim() === "" ||
      jobSource.trim() === ""
    ) {
      setError("请填写岗位名称、JD 原文、岗位要求和招聘来源")
      return
    }

    try{
      const newJob = {
        id: crypto.randomUUID(),
        position: position,
        jd: jd,
        source: jobSource,
        requiredSkills: requiredSkills,
        city: jobCity.trim(),
      }

      await postSavedJob(newJob)

      setSavedJobs(currentJobs => [...currentJobs, newJob])
      setError("")
      }catch{
        setError("保存岗位卡失败，请重试")
      }
    }
  function handleViewChange(view) {
    if (view === activeView) return

    setActiveView(view)
    setError("")
  }
  function handleRequirementReview(side, skill, nextStatus){
    setRequirementReviews(prev => (
      {
        ...prev,
        [side]: {...prev[side], [skill]: nextStatus}
      }
    ))

    if (nextStatus !== "部分覆盖") {
      setPartialCoverageDetails(previous => {
        const sideDetails = { ...previous[side] }
        delete sideDetails[skill]
        return { ...previous, [side]: sideDetails }
      })
    }
  }

  function handlePartialCoverageChange(side, skill, field, value) {
    setPartialCoverageDetails(previous => ({
      ...previous,
      [side]: {
        ...previous[side],
        [skill]: { ...previous[side][skill], [field]: value },
      },
    }))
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
  async function handleAnalyze() {
    if (requirement.kind === "stale") {
      setError("岗位要求来自上一份 JD，请先重新提取或确认按手工要求继续")
      return
    }

    const userSkills = skills
      .split(",")
      .map(skill => skill.trim())
      .filter((skill) => skill !== "")

    const requiredSkillsList = requiredSkills
      .split(",")
      .map(skill => skill.trim())
      .filter((skill) => skill !== "")

    if (
      userSkills.length === 0 ||
      requiredSkillsList.length === 0 ||
      position.trim() === ""
    ) {
      setError("请填写岗位名称、我的技能和岗位要求")
      setHasAnalyzed(false)
      return
    }

    setHasAnalyzed(false)
    setLoading(true)

    const data = {
      user_skills: userSkills,
      required_skills: requiredSkillsList,
      position: position
    }

    setError("")

    try {
      const res = await postJson(
        `/analyze`,
        data,
        "分析请求失败，请稍后重试"
      )

      if (!res.ok) {
        setError(res.message)
        setHasAnalyzed(false)
        return
      }

      setHasAnalyzed(true)
      setResult({ ...res.body.data, submittedRequiredSkills: requiredSkillsList })
    } catch {
      setError("分析请求失败，请稍后重试")
      setHasAnalyzed(false)
    } finally {
      setLoading(false)
    }
  }

  async function handleCompare() {
    if (requirementA.kind === "stale" || requirementB.kind === "stale") {
      setError("岗位要求来自上一份 JD，请先重新提取或确认按手工要求继续")
      return
    }

    const jdTextBAtSubmit = jdTextB
    const jdTextAAtSubmit = jdTextA
    const educationAAtSubmit = educationA.trim()
    const educationBAtSubmit = educationB.trim()
    const majorAAtSubmit = majorA.trim()
    const graduationTimeAAtSubmit = graduationTimeA.trim()
    const majorBAtSubmit = majorB.trim()
    const graduationTimeBAtSubmit = graduationTimeB.trim()
    const jobSourceAtSubmit = {...compareJobSources}
    const profileAtSubmit = archive?.[compareProfileVersion] ?? null

    const submittedBringSourceA = bringSource.A
    const submittedBringSourceB = bringSource.B

    const parsedA = requiredSkillsA
      .split(",")
      .map(skill => skill.trim())
      .filter(skill => skill !== "")
    const parsedB = requiredSkillsB
      .split(",")
      .map(skill => skill.trim())
      .filter(skill => skill !== "")

    if (parsedA.length === 0 || parsedB.length === 0) {
      setError("请填写岗位要求")
      setCompareResult([])
      return
    }

    const manualSkills = skills
    .split(",")
    .map(skill => skill.trim())
    .filter(skill => skill !== "")

    const archivedSkills = profileAtSubmit?.skills
    const user_skills = Array.isArray(archivedSkills)
      ? archivedSkills
      : manualSkills

    if (user_skills.length === 0) {
      setError("请填写我的技能")
      setCompareResult([])
      return
    }

    const data = {
      user_skills: user_skills,
      positions: [
        { position: positionA, required_skills: parsedA },
        { position: positionB, required_skills: parsedB },
      ]
    }
    setCompareResult([])
    setLoading(true)

    setError("")

    try {
      const res = await postJson(
        `/compare`,
        data,
        "对比请求失败，请稍后重试"
      )

      if (!res.ok) {
        setError(res.message)
        setCompareResult([])
        return
      }

      const result = [...res.body.data]
      setCompareResult(result)
      setSubmittedCompareInput({
        request: data,
        jobSources: jobSourceAtSubmit,
        profileVersion: compareProfileVersion,
        profile: profileAtSubmit,
        hardConditions: {
          A : { education: educationAAtSubmit ,major: majorAAtSubmit, graduationTime: graduationTimeAAtSubmit,},
          B : { education: educationBAtSubmit ,major: majorBAtSubmit, graduationTime: graduationTimeBAtSubmit},
        },
      })

      setRequirementReviews({ A: {}, B: {} })
      setPartialCoverageDetails({ A: {}, B: {} })
      setSubmittedJdTextB(jdTextBAtSubmit)
      setSubmittedJdTextA(jdTextAAtSubmit)

      setSubmittedBringSource(prev => ({ ...prev, A: submittedBringSourceA, B: submittedBringSourceB }))
    } catch {
      setError("对比请求失败，请稍后重试")
      setCompareResult([])
    } finally {
      setLoading(false)
    }

  }
   async function handleSaveCompareSnapshot(){
    if (submittedCompareInput === null || compareResult.length === 0) {
      setError("请先完成一次岗位比较")
      return
    }
    try{
      const snapshot = {
      id: crypto.randomUUID(),
      input: submittedCompareInput,
      jdTexts: {
        A: submittedJdTextA,
        B: submittedJdTextB,
      },
      result: compareResult,
      requirementReviews: requirementReviews,
      partialCoverageDetails,
    }
      const saveResponse =await postJson(
        "/compare-snapshot",
        { snapshot },
        "保存对比快照失败"
      )
      if (!saveResponse.ok) {
        setError(saveResponse.message)
        return
      }
      setSavedCompareSnapshots(previousSnapshots => [
        normalizeSnapshot(snapshot),
        ...previousSnapshots
      ])
      setError("")

    }catch {
      setError("保存对比快照失败，请稍后重试")
      return
    }
  }


  async function handleAnalyzeJD() {
    const userSkills = skills
      .split(",")
      .map(skill => skill.trim())
      .filter(skill => skill !== "")

    if (jd.trim() === "" || userSkills.length === 0) {
      setError("请填写我的技能和岗位描述")
      setHasAnalyzed(false)
      return
    }

    if (position.trim() === "") {
      setError("请填写岗位名称")
      setHasAnalyzed(false)
      return
    }

    setHasAnalyzed(false)
    setLoading(true)
    setError("")

    try {
      const res = await postJson(
        `/analyze-jd`,
        {
          user_skills: userSkills,
          jd: jd,
          position: position,
        },
        "JD分析请求失败，请稍后重试"
      )

      if (!res.ok) {
        setError(res.message)
        setHasAnalyzed(false)
        return
      }

      setHasAnalyzed(true)
      setResult({ ...res.body.data, submittedJD: jd })
    } catch {
      setError("JD分析请求失败，请稍后重试")
      setHasAnalyzed(false)
    } finally {
      setLoading(false)
    }
  }

    async function handleLoadHistory() {
    setHistoryError("")
    setHistoryLoading(true)

    try {
      const response = await fetch(`${API_BASE_URL}/history`)   // 注意：没写 method = GET

      if (!response.ok) {
        throw new Error(`HTTP${response.status}`)
      }

      const responseData = await response.json()

      setHistories(responseData.data)
      setHasLoadedHistory(true)
      setShowHistory(true)
    } catch (error) {
      setHistoryError("加载历史记录失败，请稍后重试")
      console.error("加载历史记录失败:", error)
    } finally {
      setHistoryLoading(false)
    }
  }

  async function handleExtractJD() {
    if (jd.trim() === "") {
      setError("请填写岗位描述")
      return
    }

    setError("")
    setHasAnalyzed(false)
    setLoading(true)

    try {
      const res = await postJson(
        `/extract-jd`,
        { jd },
        "技能提取请求失败，请稍后重试"
      )

      if (!res.ok) {
        setError(res.message)
        return
      }

      const extractedSkills = res.body.data.required_skills

      if (extractedSkills.length === 0) {
        setError("未提取到技能，已保留原有岗位要求")
        return
      }

      setOriginalExtractedSkills(extractedSkills)
      setRequiredSkills(extractedSkills.join(","))
      setJdSource({ jd: normalizeJd(jd), skills: extractedSkills.join(",") })
    } catch {
      setError("技能提取请求失败，请稍后重试")
    } finally {
      setLoading(false)
    }
  }

  async function handleUseRequiredSkills() {
    if (jdSections === null) {
      return;
    }
    if (jdSections.required_skills.length === 0) {
      return;
    }

    const required_skills = jdSections.required_skills.map(skill =>
      skill.trim()
    )
    const required_skills_pre = required_skills.join(",")

    setJdSource({ jd: normalizeJd(jd), skills: required_skills_pre })

    return setRequiredSkills(required_skills_pre)
  }

  async function handleReuseHistory(history) {
    setPosition(history.position)
    setSkills(history.user_skills)
    setRequiredSkills(history.required_skills)
    setHasAnalyzed(false)

    setJd("")
    setJobSource("")
    setJobCity("")
    setJdSections(null)
    setOriginalExtractedSkills(null)
    setJdSource(null)
  }
  async function handleLoadSavedJob(job){
    setPosition(job.position)
    setJd(job.jd)
    setRequiredSkills(job.requiredSkills)
    setJobSource(job.source)
    setJobCity(job.city || "")

    setHasAnalyzed(false)
    setJdSections(null)
    setOriginalExtractedSkills(null)
    setJdSource(null)

    setError("")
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

  const requirement = requirementState(jdSource, jd, requiredSkills)
  const requirementA = requirementState(jdSourceA, jdTextA, requiredSkillsA)
  const requirementB = requirementState(jdSourceB, jdTextB, requiredSkillsB)

  const jdLines = jd.split(/\r?\n/)
  const previewSections = jdSections === null ? null : attachJdCandidates(jdLines, jdSections)

  const addedSkills = []
  const removedSkills = []

  if (originalExtractedSkills !== null) {
    const originalKeys = new Set()
    const currentKeys = new Set()
    const addedKeys = new Set()
    const removedKeys = new Set()

    // 1. 用真实的原始提取结果建集合
    for (const item of originalExtractedSkills) {
      const name = item.trim()
      if (name === "") continue

      originalKeys.add(name.toLowerCase())
    }

    // 2. 算新增，同时记下当前输入的所有有效技能
    const items = requiredSkills.split(",")

    for (const item of items) {
      const name = item.trim()
      if (name === "") continue

      const key = name.toLowerCase()
      currentKeys.add(key)

      if (!originalKeys.has(key) && !addedKeys.has(key)) {
        addedSkills.push(name)
        addedKeys.add(key)
      }
    }

    // 3. 算移除，用上一段填好的 currentKeys 查找
    for (const item of originalExtractedSkills) {
      const name = item.trim()
      if (name === "") continue

      const key = name.toLowerCase()

      if (!currentKeys.has(key) && !removedKeys.has(key)) {
        removedSkills.push(name)
        removedKeys.add(key)
      }
    }
  }

  async function handlePreviewJDSections() {
    if (jd.trim() === "") {
      setError("请填写岗位描述")
      return
    }

    setError("")
    setLoading(true)

    try {
      const res = await postJson(
        `/extract-jd-sections`,
        { jd },
        "技能提取请求失败，请稍后重试"
      )

      if (!res.ok) {
        setError(res.message)
        return
      }

      setJdSections(res.body.data)
    } catch {
      setError("技能提取请求失败，请稍后重试")
    } finally {
      setLoading(false)
    }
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

      <div className="input-row">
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
      <p className="error-message">{error}</p>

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

       <section id = "knowledge-view" aria-label = "知识库" hidden = {activeView !== "knowledge"}>
          <input
            type = "file"
            onChange = {handlePdfChange}
          />
        <button
          type = "button"
          onClick = {() => {
            setRegResult(null)
            setRegError(null)
            inspectDraft()
          }}
          disabled = {loading || regSearching}
        >
        导入
        </button>
        {pdfError && <p role = "alert">{pdfError}</p>}
        {regError && <p role = "alert">{regError}</p>}
        {regResult !== null && regResult.length === 0 &&<p>未找到相关片段</p>}
        {pdfResult && (
          <div>
            <p>页数: {pdfResult.pageCount}</p>
            <p>片段数: {pdfResult.chunks.length}</p>
            <input
              value = {regQuery}
              onChange = {(event) =>
                setRegQuery(event.target.value)
              }
              disabled = {regSearching}
            />
            <button
              type = "button"
              onClick = {() => {
                setRegResult(null)
                setRegError(null)
                handleRagSearch()
              }}
              disabled = {regSearching}
            >
              搜索
            </button>
            {regResult && regResult.map((chunk) => (
              <div key = {chunk.chunkNo}>
                <p>page: {chunk.page}</p>
                <p>chunkNo: {chunk.chunkNo}</p>
                <p>text: {chunk.text}</p>
                <p>score: {chunk.score}</p>
                <a href = {`${pdfResult.sourceUrl}#page=${chunk.page}`} target="_blank">
                  打开原页
                </a>
              </div>
            ))}
            {regResult === null && pdfResult.chunks.map((chunk) => (
              <div key={chunk.chunkNo}>
                <p>page: {chunk.page}</p>
                <p>chunkNo: {chunk.chunkNo}</p>
                <p>text: {chunk.text}</p>
                <a href={`${pdfResult.sourceUrl}#page=${chunk.page}`} target="_blank">
                  打开原页
                </a>
              </div>
            ))}
          </div>
        )}
       </section>

      <section id = "profile-view" hidden = {activeView !== "profile"}>
      <div className = "input-row">
        <label htmlFor = "profile-excerpt">个人档案</label>
        <textarea
          id = "profile-excerpt"
          placeholder = "粘贴一段简历短摘"
          value = {profile}
          onChange = {(event) => {
          setProfile(event.target.value)
          }}
          disabled = {loading}
        />
        <label htmlFor = "profile-item">核对项</label>
        <textarea
          id = "profile-item"
          placeholder = "核对项"
          value = {profileItem}
          onChange = {(event) => {
          setProfileItem(event.target.value)
          }}
          disabled = {loading}
        />
        <label htmlFor = "profile-source">个人档案来源</label>
        <textarea
          id = "profile-source"
          placeholder = "个人档案来源"
          value = {profileSource}
          onChange = {(event) => {
          setProfileSource(event.target.value)
          }}
          disabled = {loading}
        />
      </div>
      <div className = "form-action">
      <button 
        type = "button"
        className = "skills-action-button"
        onClick={() => {
          setError("")
          const savedArchive = archiveEdit?.record

          if (archiveEdit?.skillInput === skills && Array.isArray(savedArchive?.skills)) {
            setPreViewBrowse({
              ...savedArchive,
              excerpt: profile,
              item: profileItem,
              source: profileSource,
            })
            return
          }

          const archivedSkills = skills
          .split(",")
          .map(skill => skill.trim())
          .filter(skill => skill !== "")

          const evidence = Object.create(null)

          for (const skill of archivedSkills) {
            const key = skill.toLowerCase()


          try {
            const text =localStorage.getItem(`asa.profile.evidence.${key}`)
            if (text === null)
              continue

            const record = JSON.parse(text)

            if (typeof record?.summary === "string"
              && record.summary.trim()
            ) {
              evidence[key] = {
                summary: record.summary,
                source: typeof record.source === "string" ? record.source : "",
              }
            }
          } catch {
            continue
          }
        }
            setPreViewBrowse({
              excerpt: profile,
              item: profileItem,
              source: profileSource,
              skills: archivedSkills,
              evidence,
            })
      }}
        disabled = {loading || profile.trim() === ""}
      >
        简历短摘预览
      </button>	
      </div>

      {previewBrowse !== null && (
        <>
          <p style={{ whiteSpace: "pre-wrap" }}>{previewBrowse.excerpt}</p>
          <p style={{ whiteSpace: "pre-wrap" }}>{previewBrowse.item}</p>
          <p style={{ whiteSpace: "pre-wrap" }}>{previewBrowse.source}</p>

          <div className="form-actions">
            <button
              type="button"
              className="skills-action-button"
              disabled={loading || profileSaving||profile.trim() === ""}
              onClick={async () => {
                if(profileSaveInFlightRef.current){
                  return
                }
                if (profile !== previewBrowse?.excerpt
                  || profileItem !== previewBrowse?.item
                  || profileSource !== previewBrowse?.source
                ){
                  setError("内容已修改，请重新预览")
                  return
                }
                

                const archiveRecord = archive?.current ?? null

                
                if (archiveRecord?.excerpt === previewBrowse?.excerpt && archiveRecord?.item === previewBrowse?.item && archiveRecord?.source === previewBrowse?.source && JSON.stringify(archiveRecord?.skills) === JSON.stringify(previewBrowse.skills) && JSON.stringify(archiveRecord?.evidence) === JSON.stringify(previewBrowse.evidence)) {
                  return
                }
                setError("")
                profileSaveInFlightRef.current = true
                setProfileSaving(true)

                try {
                  const result = await postJson("/profile-versions", previewBrowse, "保存档案失败")

                  if (!result.ok || result.body?.saved !== true) {
                    setError(result.message || "保存档案失败")
                    return
                  }

                  try {
                    const serverArchive = await fetchProfileVersions()
                    setArchive(serverArchive)
                  } catch {
                    setArchive({
                      current: previewBrowse,
                      previous: null,
                    })
                    setError("档案已保存，版本回查失败，请刷新页面")
                  }

                  if (archiveEdit) {
                    setArchiveEdit({ record: previewBrowse, skillInput: skills })
                  }
                } finally {
                  profileSaveInFlightRef.current = false
                  setProfileSaving(false)
                }
              }}
            >
              确认入档
            </button>
          </div>
        </>
      )}
      {archive?.current && (
      <>
        <div>
          <h3>已保存档案</h3>
          <p style = {{ whiteSpace: "pre-wrap" }}>{archive.current.excerpt}</p>
          <p>核对项: {archive.current.item}</p>
          <p>来源: {archive.current.source}</p>
        </div>
        <button
          type = "button"
          className = "skills-action-button"
          onClick = {() => {
            setProfile(archive.current.excerpt)
            setProfileItem(archive.current.item)
            setProfileSource(archive.current.source)
            setArchiveEdit({ record: archive.current, skillInput: skills })
            setPreViewBrowse(null)
          }}
        >
          编辑档案
        </button>
      </>
      )}
      {archive?.previous && (
        <details>
          <summary>上一份档案</summary>
          <p style = {{ whiteSpace: "pre-wrap" }}>{archive.previous.excerpt}</p>
          <p>核对项: {archive.previous.item}</p>
          <p>来源: {archive.previous.source}</p>
        </details>
      )
      }
      </section>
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
                        return <span key={skill}>
                          {skill}({status})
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
    </div>
  )
}

export default App
