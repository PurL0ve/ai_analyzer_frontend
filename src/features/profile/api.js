import { apiFetch, postJson } from "../../shared/api/client.js"

export async function fetchProfileVersions() {
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), 10_000)

    try {
      const response = await apiFetch("/profile-versions", {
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

export function saveProfileVersion(profile) {
  return postJson("/profile-versions", profile, "保存档案失败")
}