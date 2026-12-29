import { useState, useRef, useEffect } from "react"
import {
    fetchSavedJobs,
    postSavedJob,
    analyzePosition,
    analyzeJD,
    extractJD,
    extractJDSections,
    fetchHistory
} from "./api.js"
import { requirementState, normalizeJd } from "../../skills.js"
import { attachJdCandidates } from "../../jdCandidates.js"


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

export function useAnalysis({skills, setSkills, setError, setLoading}){
  const [requiredSkills, setRequiredSkills] = useState("")
  const [position, setPosition] = useState("")
  const [histories, setHistories] = useState([])
  const [result, setResult] = useState({
    matched: [],
    missing: [],
    rate: 0
  })

  const [hasAnalyzed, setHasAnalyzed] = useState(false)
  const [historyError, setHistoryError] = useState("")
  const [hasLoadedHistory, setHasLoadedHistory] = useState(false)
  const [historyLoading, setHistoryLoading] = useState(false)
  const [showHistory, setShowHistory] = useState(false)
  const [jd, setJd] = useState("")
  const [originalExtractedSkills, setOriginalExtractedSkills] = useState(null)
  const [jdSections, setJdSections] = useState(null)
  const [jdSource, setJdSource] = useState(null)
  const [jobCity, setJobCity] = useState("")
  const [jobCityFilter, setJobCityFilter] = useState("")
  const [savedJobs, setSavedJobs]= useState(() => {
    try {
      return readSavedJobs()
    } catch {
      return []
    }
  })
  const savedJobsLoadRef = useRef(null)
  const [jobSource, setJobSource] = useState("")

  const cities = savedJobs.filter(job => job.city).map(job => job.city)
  const uniqueCities = [... new Set(cities)]
  const visibleJobs =
  jobCityFilter === ""
  ? savedJobs
  : savedJobs.filter(job => job.city === jobCityFilter)

  const requirement = requirementState(jdSource, jd, requiredSkills)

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
      const res = await analyzePosition(data)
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
        const res = await analyzeJD({
            user_skills: userSkills,
            jd: jd,
            position: position,
        })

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
        const response = await fetchHistory()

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
        const res = await extractJD({ jd })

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

async function handlePreviewJDSections() {
    if (jd.trim() === "") {
        setError("请填写岗位描述")
        return
    }

    setError("")
    setLoading(true)

    try {
        const res = await extractJDSections({ jd })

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
return {
    handleExtractJD,
    handlePreviewJDSections,
    handleUseRequiredSkills,
    handleReuseHistory,
    handleLoadSavedJob,
    handleLoadHistory,
    handleSaveJob,
    handleAnalyze,
    handleAnalyzeJD,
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
}
} 