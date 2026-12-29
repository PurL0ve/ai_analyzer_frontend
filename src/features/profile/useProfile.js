import { useState, useRef, useEffect } from "react"
import { fetchProfileVersions, saveProfileVersion } from "./api.js"
function stringifyProfileEvidence(evidence) {
  return JSON.stringify(evidence, (_, value) => {
    if (value === null || typeof value !== "object" || Array.isArray(value)) return value

    return Object.fromEntries(
      Object.keys(value).sort().map(key => [key, value[key]])
    )
  })
}

export function useProfile({
  skills,
  archive,
  setArchive,
  setError,
}) {



const [profile, setProfile] = useState("")
const [previewBrowse,setPreViewBrowse] = useState(null)
const [archiveEdit, setArchiveEdit] = useState(null)
const [profileSaving, setProfileSaving] = useState(false)
const profileSaveInFlightRef = useRef(false)
const [profileItem, setProfileItem] = useState("")
const [profileSource, setProfileSource] = useState("")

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

function handleProfileChange(event) {
  setProfile(event.target.value)
}

function handleProfileItemChange(event) {
  setProfileItem(event.target.value)
}

function handleProfileSourceChange(event) {
  setProfileSource(event.target.value)
}

function handlePreviewProfile() {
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
      const text = localStorage.getItem(`asa.profile.evidence.${key}`)

      if (text === null)
        continue

      const record = JSON.parse(text)

      if (typeof record?.summary === "string" && record.summary.trim()) {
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
}

async function handleConfirmProfile() {
  if (profileSaveInFlightRef.current) {
    return
  }

  if (
    profile !== previewBrowse?.excerpt ||
    profileItem !== previewBrowse?.item ||
    profileSource !== previewBrowse?.source
  ) {
    setError("内容已修改，请重新预览")
    return
  }

  const archiveRecord = archive?.current ?? null

  if (
    archiveRecord?.excerpt === previewBrowse?.excerpt &&
    archiveRecord?.item === previewBrowse?.item &&
    archiveRecord?.source === previewBrowse?.source &&
    JSON.stringify(archiveRecord?.skills) === JSON.stringify(previewBrowse.skills) &&
    stringifyProfileEvidence(archiveRecord?.evidence) === stringifyProfileEvidence(previewBrowse.evidence)
  ) {
    return
  }

  setError("")
  profileSaveInFlightRef.current = true
  setProfileSaving(true)

  try {
    const result = await saveProfileVersion(previewBrowse)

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
}

function handleEditArchive() {
  setProfile(archive.current.excerpt)
  setProfileItem(archive.current.item)
  setProfileSource(archive.current.source)
  setArchiveEdit({ record: archive.current, skillInput: skills })
  setPreViewBrowse(null)
}

return {
  profile,
  previewBrowse,
  profileSaving,
  profileItem,
  profileSource,
  handleProfileChange,
  handleProfileItemChange,
  handleProfileSourceChange,
  handlePreviewProfile,
  handleConfirmProfile,
  handleEditArchive,
}
}