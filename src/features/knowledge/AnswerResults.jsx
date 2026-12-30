export default function AnswerResults({
  answerPoints,
  semanticChecks,
  pdfResult,
  refusal,
}) {
  return (
    <>
      {answerPoints && answerPoints.map((point) => (
        <article className="knowledge-panel" key={point.pointNo}>
          <h3>回答要点 {point.pointNo}</h3>

          <p className="knowledge-answer">{point.text}</p>

          {point.sources.map((source) => (
            <div className="knowledge-source" key={source.chunkNo}>
              <div className="knowledge-meta">
                <span>第 {source.page} 页</span>
                <span>片段 {source.chunkNo}</span>
                <span>相似度 {source.score}</span>
              </div>

              <p className="knowledge-source-text">{source.text.replaceAll("\uF041\uF042\uF042", "ABB")}</p>

              <a href={`${pdfResult.sourceUrl}#page=${source.page}`} target="_blank">
                打开原页
              </a>
            </div>
          ))}
        </article>
      ))}

      {answerPoints && answerPoints.length === 0 && (
        <p className="knowledge-empty">
          {refusal || "未生成回答"}
        </p>
      )}

      {semanticChecks && semanticChecks.map((check) => (
        <article className="knowledge-panel" key={check.pointNo}>
          <div className="knowledge-check-heading">
            <h3>要点 {check.pointNo} · 语义校验</h3>
            <span className="knowledge-status" data-status={check.status}>
              {check.status}
            </span>
          </div>

          <p>{check.reason}</p>
        </article>
      ))}
    </>
  )
}