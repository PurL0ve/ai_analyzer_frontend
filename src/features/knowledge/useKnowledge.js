import { useState } from "react"

import {
  createDocumentRequest,
  createSearchRequest,
  createAnswerRequest,
  sendKnowledgeRequest,
} from "./api.js"

export function useKnowledge() {
  const [pdfResult, setPdfResult] = useState(null)
  const [pdfError, setPdfError] = useState("")
  const [regQuery, setRegQuery] = useState("")
  const [regResult, setRegResult] = useState(null)
  const [regError, setRegError] = useState("")
  const [regSearching, setRegSearching] = useState(false)
  const [answerPoints, setAnswerPoints] = useState(null)
  const [semanticChecks, setSemanticChecks] = useState(null)
  const [refusal, setRefusal] = useState(null)
  const [files,setFiles] = useState(null)

  function handlePdfChange(event){
    const file = event.target.files[0]
    if (!file) return
    setFiles(file)
  }

  async function inspectDraft() {
    if(!files) return
    setRegSearching(true)
    try{
    const draft = createDocumentRequest(files)
    const response = await sendKnowledgeRequest(draft)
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

    const search = createSearchRequest(regQuery, pdfResult?.chunks)
    setRegSearching(true)
    try{
      const response = await sendKnowledgeRequest(search)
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
async function handleRagAnswer() {
  if (!pdfResult) {
    setRegError("请先上传 PDF 文件")
    return
  }

  setRegSearching(true)
  const answer = createAnswerRequest(regQuery, pdfResult?.chunks)

  try {
    const response = await sendKnowledgeRequest(answer)
    const data = await response.json()

    if (!response.ok) {
      setRegError(data.detail || "RAG 回答失败,请重试")
      return
    }
    setRegError("")
    setAnswerPoints(data.answerPoints)
    setSemanticChecks(data.semanticChecks)
    setRefusal(data.refusal || null)
    setRegResult(data.results)
  } catch (error) {
    setRegError("RAG 回答失败,请重试")
  } finally {
    setRegSearching(false)
  }
}
function handleImport() {
  setRegResult(null)
  setRegError(null)
  setAnswerPoints(null)
  setSemanticChecks(null)
  setRefusal(null)
  inspectDraft()
}

function handleQueryChange(event) {
  setRegQuery(event.target.value)
  setAnswerPoints(null)
  setSemanticChecks(null)
  setRefusal(null)
}

function handleSearch() {
  setRegResult(null)
  setRegError(null)
  setAnswerPoints(null)
  setSemanticChecks(null)
  setRefusal(null)
  handleRagSearch()
}

function handleAnswer() {
  setRegResult(null)
  setRegError(null)
  setAnswerPoints(null)
  setSemanticChecks(null)
  setRefusal(null)
  handleRagAnswer()
}

function handleGapQuery(string) {
  setRegQuery(string)
  setRegResult(null)
  setRegError(null)
  setAnswerPoints(null)
  setSemanticChecks(null)
  setRefusal(null)
}

return {
  pdfResult,
  pdfError,
  regQuery,
  regResult,
  regError,
  regSearching,
  answerPoints,
  semanticChecks,
  refusal,
  handlePdfChange,
  handleImport,
  handleQueryChange,
  handleSearch,
  handleAnswer,
  handleGapQuery,
}
}