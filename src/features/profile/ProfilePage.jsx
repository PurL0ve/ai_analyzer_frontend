export default function ProfilePage({
  activeView,
  loading,
  archive,
  model,
}) {
  const {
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
  } = model

  return (
          <section id = "profile-view" hidden = {activeView !== "profile"}>
          <div className = "input-row">
            <label htmlFor = "profile-excerpt">个人档案</label>
            <textarea
              id = "profile-excerpt"
              placeholder = "粘贴一段简历短摘"
              value = {profile}
              onChange={handleProfileChange}
              disabled = {loading}
            />
            <label htmlFor = "profile-item">核对项</label>
            <textarea
              id = "profile-item"
              placeholder = "核对项"
              value = {profileItem}
              onChange={handleProfileItemChange}
              disabled = {loading}
            />
            <label htmlFor = "profile-source">个人档案来源</label>
            <textarea
              id = "profile-source"
              placeholder = "个人档案来源"
              value = {profileSource}
              onChange={handleProfileSourceChange}
              disabled = {loading}
            />
          </div>
          <div className = "form-action">
          <button 
            type = "button"
            className = "skills-action-button"
            onClick={handlePreviewProfile}
            disabled = {loading || profile.trim() === ""}
          >
            简历短摘预览
          </button>	
          </div>
    
          {previewBrowse !== null && (
            <>
              <p style={{ whiteSpace: "pre-wrap" }}>{previewBrowse.excerpt}</p>
              <p style={{ whiteSpace: "pre-wrap" }}>{previewBrowse.item}</p>
              <p style={{ whiteSpace: "pre-wrap" }}>{previewBrowse.source}</p>
    
              <div className="form-actions">
                <button
                  type="button"
                  className="skills-action-button"
                  disabled={loading || profileSaving||profile.trim() === ""}
                  onClick={handleConfirmProfile}
                >
                  确认入档
                </button>
              </div>
            </>
          )}
          {archive?.current && (
          <>
            <div>
              <h3>已保存档案</h3>
              <p style = {{ whiteSpace: "pre-wrap" }}>{archive.current.excerpt}</p>
              <p>核对项: {archive.current.item}</p>
              <p>来源: {archive.current.source}</p>
            </div>
            <button
              type = "button"
              className = "skills-action-button"
              onClick={handleEditArchive}
            >
              编辑档案
            </button>
          </>
          )}
          {archive?.previous && (
            <details>
              <summary>上一份档案</summary>
              <p style = {{ whiteSpace: "pre-wrap" }}>{archive.previous.excerpt}</p>
              <p>核对项: {archive.previous.item}</p>
              <p>来源: {archive.previous.source}</p>
            </details>
          )
          }
          </section>
  )
}