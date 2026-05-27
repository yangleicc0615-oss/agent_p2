const workers = [
  { id: "zhangsan", name: "张三", task: "字段抽取", color: "#62efa3", state: "coding", pass: 74 },
  { id: "linzhou", name: "林舟", task: "Prompt 优化", color: "#ff5f52", state: "review", pass: 81 },
  { id: "maya", name: "Maya", task: "样例标注", color: "#8b5cff", state: "coding", pass: 68 },
  { id: "chen", name: "Chen", task: "等待分派", color: "#219bff", state: "sleeping", pass: 42 },
  { id: "max", name: "Max", task: "测试补齐", color: "#ffcf58", state: "testing", pass: 88 },
  { id: "iris", name: "Iris", task: "Schema 接入", color: "#31e6df", state: "coding", pass: 79 }
];

const files = [
  {
    name: "README.md",
    lang: "Markdown",
    icon: "MD",
    content: `# resume-parser-opc

目标：构建一个简历字段抽取器。

验收标准：
- 输出 JSON Schema 固定
- 字段准确率 >= 92%
- 至少 40 条边界样例
- Agent 成本低于 2200 pts`
  },
  {
    name: "src/parser.py",
    lang: "Python",
    icon: "PY",
    content: `import json
import re


def normalize(text: str) -> str:
    return re.sub(r"\\s+", " ", text.strip())


def extract_resume(text: str) -> dict:
    text = normalize(text)
    skills = re.findall(r"Python|TypeScript|React|SQL|LLM|Prompt", text, re.I)
    years = re.search(r"(\\d+)\\s*年", text)
    return {
        "name": "待抽取",
        "skills": sorted(set(skill.title() for skill in skills)),
        "years": int(years.group(1)) if years else 0,
        "latest_role": "待抽取",
        "confidence": 0.72
    }


if __name__ == "__main__":
    sample = "张三，Python 3年，最近岗位 Backend Engineer，熟悉 SQL 和 LLM。"
    print(json.dumps(extract_resume(sample), ensure_ascii=False, indent=2))`
  },
  {
    name: "tests/parser.test.py",
    lang: "Python",
    icon: "PY",
    content: `from src.parser import extract_resume


def test_extract_skills():
    result = extract_resume("候选人熟悉 Python、SQL 和 Prompt，3年经验")
    assert "Python" in result["skills"]
    assert result["years"] == 3`
  },
  {
    name: "data/sample_resume.txt",
    lang: "Text",
    icon: "TXT",
    content: `张三
Backend Engineer / Python Developer

3年 Python、SQL、LLM 应用开发经验。
最近项目：招聘简历解析器，负责字段抽取、Schema 校验和测试样例设计。`
  }
];

let activeFile = 1;
let activeAgent = "@CodeGenAgent";
let cost = 1280;
let passRate = 74;

function qs(selector) {
  return document.querySelector(selector);
}

function renderStationGrid() {
  const grid = qs("#stationGrid");
  if (!grid) return;
  grid.innerHTML = "";
  workers.forEach((worker) => {
    const card = document.createElement("a");
    card.className = `station-card ${worker.state === "sleeping" ? "sleeping" : ""}`;
    card.href = `./workbench.html?opc=${worker.id}`;
    card.style.setProperty("--accent", worker.color);
    card.innerHTML = `
      <div class="station-screen ${worker.state === "sleeping" ? "sleep" : ""}">
        <div class="screen-bars"><i></i><i></i><i></i><i></i><i></i><i></i></div>
      </div>
      <div class="desk"></div>
      <div class="worker ${worker.state === "sleeping" ? "sleeping" : ""}">
        <div class="head"></div>
        <div class="body"></div>
      </div>
      <div class="chair"></div>
      <span class="sleep-mark">Z z</span>
      <div class="station-meta"><span>${worker.name} / ${worker.task}</span><b>${worker.pass}%</b></div>
    `;
    grid.appendChild(card);
  });
}

function currentWorker() {
  const id = new URLSearchParams(location.search).get("opc") || "zhangsan";
  return workers.find((worker) => worker.id === id) || workers[0];
}

function renderWorkbench() {
  const editor = qs("#codeEditor");
  if (!editor) return;

  const worker = currentWorker();
  passRate = worker.pass;
  qs("#workerName").textContent = `${worker.name} 工作台`;
  qs("#taskName").textContent = worker.task;

  renderFiles();
  openFile(activeFile);
  renderChat(worker);
  updateMeters();
  renderTerminalTabs();
}

function renderFiles() {
  const fileList = qs("#fileList");
  const fileTabs = qs("#fileTabs");
  fileList.innerHTML = "";
  fileTabs.innerHTML = "";

  files.forEach((file, index) => {
    const item = document.createElement("button");
    item.className = `file-item ${index === activeFile ? "active" : ""}`;
    item.innerHTML = `<i>${file.icon}</i><span>${file.name}</span><small>${file.lang}</small>`;
    item.addEventListener("click", () => openFile(index));
    fileList.appendChild(item);

    const tab = document.createElement("button");
    tab.className = index === activeFile ? "active" : "";
    tab.textContent = file.name;
    tab.addEventListener("click", () => openFile(index));
    fileTabs.appendChild(tab);
  });
}

function openFile(index) {
  activeFile = index;
  const file = files[index];
  qs("#codeEditor").value = file.content;
  qs("#activeFile").textContent = file.name;
  qs("#fileLang").textContent = file.lang;
  updateLines();
  renderFiles();
  updateJson();
}

function updateLines() {
  const lines = qs("#codeEditor").value.split("\n").length;
  qs("#lineNumbers").innerHTML = Array.from({ length: lines }, (_, i) => `<span>${i + 1}</span>`).join("");
}

function renderChat(worker) {
  const stream = qs("#chatStream");
  stream.innerHTML = `
    <div class="chat-card"><b>CodeGenAgent</b><p>已进入 ${worker.name} 的任务上下文：${worker.task}。</p></div>
    <div class="chat-card"><b>P2 Meter</b><p>Agent 调用会计入成本，并影响验收预估和效率系数。</p></div>
  `;
}

function updateMeters() {
  qs("#passRate").textContent = `${passRate}%`;
  qs("#miniRate").textContent = `${passRate}%`;
  qs("#passBar").style.width = `${passRate}%`;
  qs("#miniBar").style.width = `${passRate}%`;
  qs("#costValue").textContent = cost.toLocaleString("zh-CN");
}

function updateJson() {
  const json = `{
  "name": "张三",
  "skills": ["Python", "SQL", "LLM"],
  "years": 3,
  "latest_role": "Backend Engineer",
  "acceptance_pass_rate": "${passRate}%"
}`;
  qs("#jsonView").textContent = json;
}

function renderTerminalTabs() {
  document.querySelectorAll("[data-terminal]").forEach((button) => {
    button.addEventListener("click", () => {
      document.querySelectorAll("[data-terminal]").forEach((tab) => tab.classList.remove("active"));
      document.querySelectorAll(".terminal-view").forEach((view) => view.classList.remove("active"));
      button.classList.add("active");
      qs(`#${button.dataset.terminal}View`).classList.add("active");
    });
  });
}

function runTask() {
  qs("#terminalView").textContent = `p2@opc:~/resume-parser-opc$ python src/parser.py
{
  "name": "待抽取",
  "skills": ["Llm", "Python", "Sql"],
  "years": 3,
  "latest_role": "待抽取",
  "confidence": 0.72
}
运行完成。`;
  showTerminal("terminal");
}

function runTests() {
  passRate = Math.min(96, passRate + 9);
  qs("#testView").innerHTML = `
    <div class="test-chip pass"><b>PASS</b><span>schema_required_fields</span></div>
    <div class="test-chip pass"><b>PASS</b><span>extract_skills</span></div>
    <div class="test-chip ${passRate >= 90 ? "pass" : "fail"}"><b>${passRate >= 90 ? "PASS" : "FAIL"}</b><span>edge_cases_40</span></div>
  `;
  updateMeters();
  updateJson();
  showTerminal("tests");
}

function showTerminal(name) {
  document.querySelectorAll("[data-terminal]").forEach((tab) => tab.classList.toggle("active", tab.dataset.terminal === name));
  document.querySelectorAll(".terminal-view").forEach((view) => view.classList.remove("active"));
  qs(`#${name}View`).classList.add("active");
}

function setupWorkbenchEvents() {
  if (!qs("#codeEditor")) return;
  qs("#codeEditor").addEventListener("input", updateLines);
  qs("#runTask").addEventListener("click", runTask);
  qs("#runTests").addEventListener("click", runTests);
  document.querySelectorAll("[data-agent]").forEach((button) => {
    button.addEventListener("click", () => {
      activeAgent = button.dataset.agent;
      document.querySelectorAll("[data-agent]").forEach((tab) => tab.classList.remove("active"));
      button.classList.add("active");
    });
  });
  qs("#agentForm").addEventListener("submit", (event) => {
    event.preventDefault();
    const text = qs("#agentPrompt").value.trim();
    if (!text) return;
    cost += 220;
    passRate = Math.min(96, passRate + 4);
    qs("#chatStream").insertAdjacentHTML("beforeend", `<div class="chat-card"><b>我</b><p>${activeAgent} ${text}</p></div>`);
    qs("#chatStream").insertAdjacentHTML("beforeend", `<div class="chat-card"><b>${activeAgent.slice(1)}</b><p>已生成修改建议，并同步到任务上下文。</p></div>`);
    qs("#chatStream").scrollTop = qs("#chatStream").scrollHeight;
    updateMeters();
  });
}

renderStationGrid();
renderWorkbench();
setupWorkbenchEvents();
