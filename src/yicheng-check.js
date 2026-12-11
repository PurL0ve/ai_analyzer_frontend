import { findJdCandidate } from "./jdCandidates.js"

export function yicheng(lines,yicheng){
		const reports = yicheng.reports.map((reports)=>{
			const candidate = findJdCandidate(lines,reports)
				return { item: reports , lineNumber: candidate ? candidate.lineNumber : null }
		})
		const decisions = yicheng.decisions.map((decisions)=>{
			const candidate = findJdCandidate(lines,decisions)
				return { item: decisions , lineNumber: candidate ? candidate.lineNumber : null }
		})
		return {
			reports,
			decisions
		}
}
const linesA = [
  "Sprint report",
  "Choose a venue",
  "Sprint report follow-up",
]
const agendaA = {
  reports: ["Sprint report", "Budget report"],
  decisions: ["Choose a venue"],
}

const linesB = ["Kickoff notes", "Approve release"]
const agendaB = {
  reports: [],
  decisions: ["Approve release"],
}

console.dir(yicheng(linesA, agendaA), { depth: null })
console.dir(yicheng(linesB, agendaB), { depth: null })