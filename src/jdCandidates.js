export function findJdCandidate(lines, skill) {
  const index = lines.findIndex((line) =>
    line.toLowerCase().includes(skill.toLowerCase())
  )
  if (index === -1) {
    return undefined
  }
  return {
    lineNumber: index + 1,
    text: lines[index]
  }
}

export function attachJdCandidates(lines, sections){
    const responsibilities = sections.responsibilities.map((responsibility) => {
    const candidate = findJdCandidate(lines, responsibility)
        return { item: responsibility, candidate }
    })
    const required_skills = sections.required_skills.map((required) => {
    const candidate = findJdCandidate(lines, required)
        return { item: required, candidate }
    })
    const preferred_skills = sections.preferred_skills.map((preferred) => {
    const candidate = findJdCandidate(lines, preferred)
        return { item: preferred, candidate }
    })
    return {
      responsibilities,
      required_skills,
      preferred_skills
    }
}

