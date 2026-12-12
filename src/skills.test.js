import test from "node:test"
import assert from "node:assert/strict"
import { normalizeJd, sameSkills, requirementState } from "./skills.js"

test("换行统一", () => {
  assert.equal(normalizeJd("a\r\nb"), "a\nb")
})

test("行内空格折叠", () => {
  assert.equal(normalizeJd("  a   b  "), "a b")
})

test("制表符折叠", () => {
  assert.equal(normalizeJd("a\t\tb"), "a b")
})

test("整体首尾空白", () => {
  assert.equal(normalizeJd("  \n a \n\n"), "a")
})

test("保留中间空行", () => {
  assert.equal(normalizeJd("负责后端\r\n\r\n要求 Python"), "负责后端\n\n要求 Python")
})

test("技能顺序与大小写无关", () => {
  assert.equal(sameSkills("Python,FastAPI", "fastapi,python"), true)
})

test("少一个技能不相等", () => {
  assert.equal(sameSkills("Python", "Python,FastAPI"), false)
})

test("重复项不影响比较", () => {
  assert.equal(sameSkills("Python,Python", "python"), true)
})

test("两边都为空时相等", () => {
  assert.equal(sameSkills("", ""), true)
})

test("一边为空一边有值不相等", () => {
  assert.equal(sameSkills("Python", ""), false)
})

test("没有提取来源时是手工填写", () => {
  assert.deepEqual(requirementState(null, "任意 JD", "Python"), {
    kind: "manual",
    edited: false
  })
})

test("JD 与快照一致且技能未改", () => {
  const source = { jd: "JD A", skills: "Python,FastAPI" }
  assert.deepEqual(requirementState(source, "JD A", "Python,FastAPI"), {
    kind: "current",
    edited: false
  })
})

test("技能被手工删减后标记为已修改", () => {
  const source = { jd: "JD A", skills: "Python,FastAPI" }
  assert.deepEqual(requirementState(source, "JD A", "Python"), {
    kind: "current",
    edited: true
  })
})

test("换掉 JD 后判为过期", () => {
  const source = { jd: "JD A", skills: "Python,FastAPI" }
  assert.deepEqual(requirementState(source, "JD B（Go、K8s）", "Python,FastAPI"), {
    kind: "stale",
    edited: false
  })
})

test("仅大小写变化不算手工修改", () => {
  const source = { jd: "JD A", skills: "Python" }
  assert.deepEqual(requirementState(source, "JD A", "python"), {
    kind: "current",
    edited: false
  })
})