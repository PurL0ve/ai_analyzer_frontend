export function normalizeJd(text){
  return String(text ?? "")
  .replace(/\r\n?/g, "\n")
  .split("\n")
  .map((line) => line.replace(/[ \t]+/g, " ").trim())
  .join("\n")
  .trim()
}

export function sameSkills(a, b){
  const left = new Set(String(a ?? "").split(",").map((skill) => skill.trim().toLowerCase()).filter(Boolean))
  const right = new Set(String(b ?? "").split(",").map((skill) => skill.trim().toLowerCase()).filter(Boolean))

  if (left.size !== right.size)
    return false
  for (const skill of left){
    if (!right.has(skill))
      return false
  }
  return true
}


//manual 手工填写岗位要求
//current 当前岗位要求
//stale 过期的岗位要求
export function requirementState(source,jdText,requiredText){
  if (source === null)
    return {
      kind: "manual", // 手工填写
      edited: false   // 未修改
    }

  const stale = normalizeJd(source.jd) !== normalizeJd(jdText)

  return {
    kind: stale ? "stale" : "current",
    edited: !sameSkills(source.skills, requiredText)
  }
}