const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000"

export async function postJson(path, payload, fallbackMessage) {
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

export async function apiFetch(input, options){
  if (typeof input === "string") {
    return await fetch(`${API_BASE_URL}${input}`, options)
  } else {
    return await fetch(input, options)
  }
}

export function createApiRequest(path, options) {
  const request = new Request(`${API_BASE_URL}${path}`, options)
  return request
}