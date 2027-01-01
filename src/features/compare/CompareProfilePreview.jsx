export default function CompareProfilePreview({
  profile,
}) {
   if (!profile) {
    return  <p>未选择个人档案，本次使用手动填写的技能。</p> 
   }
   const entries = Object.entries(profile.evidence ?? {})
   return (
      <div>
        <p>本次参评档案</p>
        <p>简历短摘: {profile.excerpt}</p>
        <p>核对项: {profile.item}</p>
        <p>档案来源: {profile.source}</p>
        { Array.isArray(profile?.skills) ? 
          (
             <div>
               <p>技能: {profile?.skills.length > 0 ? profile?.skills.join("、") : "当前档案未保存任何技能"}</p>
             </div>
          ) : (
            <p>该档案未记录技能列表，本次使用手动填写的技能。</p>
          )
        }
        <p>技能证据</p>

        { entries.length > 0 ? (
          entries.map(([skill, { summary, source }]) => (
            <div key={skill}>
              <p>技能名称：{skill}</p>
              <p>证据摘要：{summary}</p>
              <p>证据来源: {source}</p>
            </div>
          ))
        ) : (
          <p>该档案暂无技能证据。</p>
        )
      }
      </div>
   )
}