import { apiFetch, postJson } from "../../shared/api/client.js"

export async function fetchSavedJobs() {
  const response = await apiFetch("/saved-jobs")

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`)
  }

  const responseData = await response.json()
  return responseData.jobs
}

export async function postSavedJob(job){
  const response = await apiFetch("/saved-jobs", {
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

export function analyzePosition(data){
  return postJson("/analyze", data, "分析请求失败，请稍后重试")
}

export function analyzeJD(data){
  return postJson("/analyze-jd", data, "JD分析请求失败，请稍后重试")
}

export function extractJD(data){
  return postJson("/extract-jd", data, "技能提取请求失败，请稍后重试")
}

export function extractJDSections(data){
  return postJson("/extract-jd-sections", data, "技能提取请求失败，请稍后重试")
}

export function fetchHistory(){
  return apiFetch("/history")
}