import "./KnowledgePage.css"
import AnswerResults from "./AnswerResults.jsx"
import SearchResults from "./SearchResults.jsx"

export default function KnowledgePage({ 
  activeView, 
  loading,
  model,
  gapContext,
}) {
  const {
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
  } = model

return (
  <section
    id="knowledge-view"
    className="knowledge-page"
    aria-label="知识库"
    hidden={activeView !== "knowledge"}
  >
    <div className="knowledge-panel">
      <h2>知识库文档</h2>
      {gapContext && (
        <div className = "knowledge-gap">
          {gapContext.snapshotId && (
            <p>快照ID: {gapContext.snapshotId}</p>
          )}
           <p>关联岗位: {gapContext.position}</p>
           <p>A/B岗标识: {gapContext.side}</p>
           <p>技能名称: {gapContext.skill}</p>
        </div>
      )}

      <div className="knowledge-upload">
        <input type="file" onChange={handlePdfChange} />
        <button
          type="button"
          onClick={handleImport}
          disabled={loading || regSearching}
        >
          导入
        </button>
      </div>
    </div>

    {pdfError && <p className="knowledge-error" role="alert">{pdfError}</p>}
    {regError && <p className="knowledge-error" role="alert">{regError}</p>}
    {regResult !== null && regResult.length === 0 && (
      <p className="knowledge-empty">未找到相关片段</p>
    )}

    {pdfResult && (
      <div>
        <div className="knowledge-stats">
          <div>
            <span>页数</span>
            <strong>{pdfResult.pageCount}</strong>
          </div>

          <div>
            <span>片段数</span>
            <strong>{pdfResult.chunks.length}</strong>
          </div>
        </div>

        <div className="knowledge-panel">
          <label htmlFor="knowledge-query">查询文档</label>

          <input
            id="knowledge-query"
            value={regQuery}
            onChange={handleQueryChange}
            disabled={regSearching}
            placeholder="请输入你想查询的问题"
          />

          <div className="knowledge-actions">
            <button
              type="button"
              onClick={handleSearch}
              disabled={regSearching}
            >
              搜索
            </button>

            <button
              type="button"
              className="knowledge-primary"
              onClick={handleAnswer}
              disabled={regSearching}
            >
              生成回答
            </button>
          </div>
        </div>

        <AnswerResults
          answerPoints={answerPoints}
          semanticChecks={semanticChecks}
          pdfResult={pdfResult}
          refusal={refusal}
        />

        <SearchResults
          regResult={regResult}
          pdfResult={pdfResult}
        />
      </div>
    )}
  </section>
)
}