import { createApiRequest, apiFetch } from "../../shared/api/client.js"

export function createDocumentRequest(file) {
  const draft = createApiRequest("/rag/documents", {
    method: "POST",
    headers: {
      "Content-Type": "application/pdf"
    },
    body: file,
  })

  return draft
}

export function createSearchRequest(query, chunks) {
  const payload = {
    query,
    chunks,
  }

  const draft = createApiRequest("/rag/search", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(payload),
  })

  return draft
}

export function createAnswerRequest(query, chunks) {
  const payload = {
    query,
    chunks,
  }

  const draft = createApiRequest("/rag/answer", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(payload),
  })

  return draft
}

export function sendKnowledgeRequest(request) {
  return apiFetch(request)
}