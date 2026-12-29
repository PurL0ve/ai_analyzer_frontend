export default function SearchResults({ regResult, pdfResult }) {
  return (
    <>
      {regResult && regResult.length > 0 && <h3>检索结果</h3>}

      {regResult && regResult.map((chunk) => (
        <article className="knowledge-panel" key={chunk.chunkNo}>
          <div className="knowledge-meta">
            <span>第 {chunk.page} 页</span>
            <span>片段 {chunk.chunkNo}</span>
            <span>相似度 {chunk.score}</span>
          </div>

          <p className="knowledge-source-text">{chunk.text.replaceAll("\uF041\uF042\uF042", "ABB")}</p>

          <a href={`${pdfResult.sourceUrl}#page=${chunk.page}`} target="_blank">
            打开原页
          </a>
        </article>
      ))}

      {regResult === null && <h3>文档片段</h3>}

      {regResult === null && pdfResult.chunks.map((chunk) => (
        <article className="knowledge-panel" key={chunk.chunkNo}>
          <div className="knowledge-meta">
            <span>第 {chunk.page} 页</span>
            <span>片段 {chunk.chunkNo}</span>
          </div>

          <p className="knowledge-source-text">{chunk.text.replaceAll("\uF041\uF042\uF042", "ABB")}</p>

          <a href={`${pdfResult.sourceUrl}#page=${chunk.page}`} target="_blank">
            打开原页
          </a>
        </article>
      ))}
    </>
  )
}