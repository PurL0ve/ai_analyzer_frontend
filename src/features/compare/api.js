import { apiFetch, postJson } from "../../shared/api/client.js"

export function comparePositions(data){
  return postJson("/compare", data, "对比请求失败，请稍后重试")
}

export function postCompareSnapshot(snapshot, failureMessage){
  return postJson("/compare-snapshot", { snapshot }, failureMessage)
}

export function normalizeSnapshot(snapshot){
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

export async function fetchCompareSnapshots() {
    const response = await apiFetch("/compare-snapshot")

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`)
    }

    const responseData = await response.json()
    return responseData.snapshots
    .filter(snapshot => Array.isArray(snapshot?.input?.request?.positions))
    .map(normalizeSnapshot)
    .filter(Boolean)
  }