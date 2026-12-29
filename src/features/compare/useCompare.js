import { fetchCompareSnapshots, normalizeSnapshot, postCompareSnapshot, comparePositions } from "./api.js"
import { useState, useRef, useEffect } from "react"
import { requirementState } from "../../skills.js"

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

    const result = await postCompareSnapshot(
      snapshot,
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

export function useCompare({ skills, archive, setError, setLoading}) {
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

  const [submittedCompareInput, setSubmittedCompareInput] = useState(null)
  const [compareJobSources, setCompareJobSources] = useState({A: null, B: null})
  const [compareProfileVersion, setCompareProfileVersion] = useState("")
  const [savedCompareSnapshots, setSavedCompareSnapshots] = useState([])
  const compareSnapshotsLoadRef = useRef(null)

  const requirementA = requirementState(jdSourceA, jdTextA, requiredSkillsA)
  const requirementB = requirementState(jdSourceB, jdTextB, requiredSkillsB)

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
      const res = await comparePositions(data)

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
      const saveResponse = await postCompareSnapshot(
        snapshot,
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

  return {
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
  }
}