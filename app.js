const files = [
  {
    name: "README.md",
    icon: "MD",
    lang: "Markdown",
    content: `# resume-parser-opc

目标：构建一个简历字段抽取器。

验收标准：
- 输出 JSON Schema 固定
- 字段准确率 >= 92%
- 至少 40 条边界样例
- Agent 成本低于 2200 pts
`
  },
  {
    name: "src/parser.py",
    icon: "PY",
    lang: "Python",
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
    print(json.dumps(extract_resume(sample), ensure_ascii=False, indent=2))
`
  },
  {
    name: "src/schema.ts",
    icon: "TS",
    lang: "TypeScript",
    content: `export type ResumeProfile = {
  name: string;
  skills: string[];
  years: number;
  latest_role: string;
  confidence: number;
};

export const requiredFields = [
  "name",
  "skills",
  "years",
  "latest_role",
  "confidence"
];
`
  },
  {
    name: "tests/parser.test.py",
    icon: "PY",
    lang: "Python",
    content: `from src.parser import extract_resume


def test_extract_skills():
    result = extract_resume("候选人熟悉 Python、SQL 和 Prompt，3年经验")
    assert "Python" in result["skills"]
    assert result["years"] == 3


def test_missing_fields_have_fallback():
    result = extract_resume("")
    assert "name" in result
    assert "latest_role" in result
`
  },
  {
    name: "data/sample_resume.txt",
    icon: "TXT",
    lang: "Text",
    content: `张三
Backend Engineer / Python Developer

3年 Python、SQL、LLM 应用开发经验。
最近项目：招聘简历解析器，负责字段抽取、Schema 校验和测试样例设计。
`
  }
];

const tasks = [
  { title: "定义输出 Schema", status: "done", badge: "DONE" },
  { title: "实现字段抽取", status: "hot", badge: "NOW" },
  { title: "补齐边界测试", status: "open", badge: "TODO" },
  { title: "降低 Agent 成本", status: "open", badge: "TODO" },
  { title: "申请自动验收", status: "open", badge: "LOCK" }
];

const tests = [
  { name: "schema_required_fields", status: "pass", detail: "5/5 fields" },
  { name: "extract_skills", status: "pass", detail: "Python, SQL" },
  { name: "missing_fields", status: "pass", detail: "fallback ok" },
  { name: "edge_cases_40", status: "fail", detail: "18/40 samples" }
];

const opcWorkers = [
  { name: "张三", task: "字段抽取", color: "#65f0a3", state: "coding", file: 1, pass: 74 },
  { name: "林舟", task: "Prompt 优化", color: "#ff4838", state: "review", file: 0, pass: 81 },
  { name: "Maya", task: "样例标注", color: "#7f3cff", state: "coding", file: 4, pass: 68 },
  { name: "Chen", task: "休眠等待", color: "#219bff", state: "sleeping", file: 3, pass: 42 },
  { name: "Max", task: "测试补齐", color: "#ffcf5a", state: "testing", file: 3, pass: 88 },
  { name: "Iris", task: "Schema 接入", color: "#31e6df", state: "coding", file: 2, pass: 79 }
];

let activeFile = 1;
let activeOpc = 0;
let activeAgent = "@CodeGenAgent";
let agentCost = 0;
let totalCost = 1280;
let score = 1840;
let passRate = 74;
let efficiency = 1.42;

const fileTree = document.querySelector("#fileTree");
const taskList = document.querySelector("#taskList");
const tabs = document.querySelector("#tabs");
const editor = document.querySelector("#codeEditor");
const lineNumbers = document.querySelector("#lineNumbers");
const activeFileName = document.querySelector("#activeFileName");
const languageState = document.querySelector("#languageState");
const saveState = document.querySelector("#saveState");
const terminalOutput = document.querySelector("#terminalOutput");
const chatLog = document.querySelector("#chatLog");
const coreState = document.querySelector("#coreState");
const reactorPulse = document.querySelector("#reactorPulse");
const opcGrid = document.querySelector("#opcGrid");
const toggleSideButton = document.querySelector("#toggleSideButton");
const toggleAiButton = document.querySelector("#toggleAiButton");
const closeAiButton = document.querySelector("#closeAiButton");
const aiFab = document.querySelector("#aiFab");

function renderFileTree() {
  fileTree.innerHTML = "";
  files.forEach((file, index) => {
    const button = document.createElement("button");
    button.className = `file-item ${index === activeFile ? "active" : ""}`;
    button.type = "button";
    button.innerHTML = `<span class="file-icon">${file.icon}</span><span>${file.name}</span><span class="file-badge">${file.lang}</span>`;
    button.addEventListener("click", () => openFile(index));
    fileTree.appendChild(button);
  });
}

function renderTasks() {
  taskList.innerHTML = "";
  tasks.forEach((task) => {
    const item = document.createElement("button");
    item.className = `task-item ${task.status}`;
    item.type = "button";
    item.innerHTML = `<span class="file-icon">-</span><span>${task.title}</span><span class="task-badge">${task.badge}</span>`;
    taskList.appendChild(item);
  });
}

function renderTabs() {
  tabs.innerHTML = "";
  files.slice(0, 4).forEach((file, index) => {
    const tab = document.createElement("button");
    tab.className = `tab ${index === activeFile ? "active" : ""}`;
    tab.type = "button";
    tab.textContent = file.name;
    tab.addEventListener("click", () => openFile(index));
    tabs.appendChild(tab);
  });
}

function openFile(index) {
  activeFile = index;
  editor.value = files[activeFile].content;
  activeFileName.textContent = files[activeFile].name;
  languageState.textContent = files[activeFile].lang;
  saveState.textContent = "已同步";
  updateLineNumbers();
  renderFileTree();
  renderTabs();
  updatePreview();
}

function updateLineNumbers() {
  const count = Math.max(1, editor.value.split("\n").length);
  lineNumbers.innerHTML = Array.from({ length: count }, (_, index) => `<span>${index + 1}</span>`).join("");
}

function updatePreview() {
  const preview = document.querySelector("#jsonPreview");
  preview.textContent = `{
  "name": "张三",
  "skills": ["Python", "Sql", "Llm"],
  "years": 3,
  "latest_role": "Backend Engineer",
  "confidence": ${Math.min(0.96, passRate / 100).toFixed(2)},
  "acceptance_pass_rate": "${passRate}%"
}`;
}

function renderTests() {
  const grid = document.querySelector("#testGrid");
  grid.innerHTML = "";
  tests.forEach((test) => {
    const card = document.createElement("div");
    card.className = `test-card ${test.status}`;
    card.innerHTML = `<b>${test.status === "pass" ? "PASS" : "FAIL"}</b><span>${test.name}</span><p>${test.detail}</p>`;
    grid.appendChild(card);
  });
}

function renderOpcFloor() {
  opcGrid.innerHTML = "";
  opcWorkers.forEach((worker, index) => {
    const card = document.createElement("button");
    card.className = `opc-station ${worker.state === "sleeping" ? "sleeping" : ""} ${index === activeOpc ? "active" : ""}`;
    card.type = "button";
    card.style.setProperty("--accent", worker.color);
    card.innerHTML = `
      <div class="station-screen ${worker.state === "sleeping" ? "sleep" : ""}">
        <div class="screen-window"><i></i><i></i><i></i><i></i><i></i><i></i></div>
      </div>
      <div class="desk"></div>
      <div class="worker ${worker.state === "sleeping" ? "sleeping" : ""}">
        <div class="head"></div>
        <div class="body"><span class="status-band"></span></div>
      </div>
      <div class="chair"></div>
      <span class="sleep-mark">Z z</span>
      <div class="station-foot"><span>${worker.name}</span><b>${worker.pass}%</b></div>
    `;
    card.addEventListener("click", () => selectOpc(index));
    opcGrid.appendChild(card);
  });
}

function selectOpc(index) {
  activeOpc = index;
  const worker = opcWorkers[index];
  passRate = worker.pass;
  openFile(worker.file);
  coreState.textContent = worker.state === "sleeping" ? "IDLE" : worker.state.toUpperCase().slice(0, 5);
  terminalOutput.textContent = `p2@opc-floor$ inspect ${worker.name}
OPC: ${worker.name}
当前状态: ${worker.task}
验收预估: ${worker.pass}%
打开文件: ${files[worker.file].name}`;
  addChatMessage("system", "P2 Floor", `已切换到 ${worker.name} 的工作台：${worker.task}。`);
  updateMeters();
  renderOpcFloor();
}

function setBottomView(name) {
  document.querySelectorAll(".bottom-tabs button").forEach((button) => {
    button.classList.toggle("active", button.dataset.bottom === name);
  });
  document.querySelectorAll(".bottom-view").forEach((view) => {
    view.classList.toggle("active", view.dataset.view === name);
  });
}

function addChatMessage(kind, title, text) {
  const message = document.createElement("div");
  message.className = `chat-message ${kind}`;
  message.innerHTML = `<b>${title}</b><p>${text}</p>`;
  chatLog.appendChild(message);
  chatLog.scrollTop = chatLog.scrollHeight;
}

function updateMeters() {
  document.querySelector("#agentCost").textContent = agentCost.toLocaleString("zh-CN");
  document.querySelector("#costText").textContent = totalCost.toLocaleString("zh-CN");
  document.querySelector("#scoreText").textContent = score.toLocaleString("zh-CN");
  document.querySelector("#effText").textContent = `${efficiency.toFixed(2)}x`;
  document.querySelector("#passRateText").textContent = `${passRate}%`;
  document.querySelector("#passRateBar").style.width = `${passRate}%`;
  reactorPulse.textContent = `${passRate}%`;
  updatePreview();
}

function applyAgentSuggestion() {
  if (files[activeFile].name !== "src/parser.py") {
    openFile(1);
  }

  const patch = `\n\ndef validate(profile: dict) -> bool:\n    required = [\"name\", \"skills\", \"years\", \"latest_role\", \"confidence\"]\n    return all(key in profile for key in required)\n`;
  if (!editor.value.includes("def validate")) {
    editor.value += patch;
    files[activeFile].content = editor.value;
    saveState.textContent = "AI 已修改";
    updateLineNumbers();
  }
}

function runCommand(type) {
  if (type === "run") {
    coreState.textContent = "RUN";
    terminalOutput.textContent = `p2@opc:~/resume-parser-opc$ python src/parser.py
{
  "name": "待抽取",
  "skills": ["Llm", "Python", "Sql"],
  "years": 3,
  "latest_role": "待抽取",
  "confidence": 0.72
}
运行完成。建议继续提升 name/latest_role 抽取准确率。`;
    setBottomView("terminal");
    return;
  }

  coreState.textContent = "TEST";
  passRate = Math.min(93, passRate + 9);
  tests[3].detail = passRate >= 90 ? "40/40 samples" : "26/40 samples";
  tests[3].status = passRate >= 90 ? "pass" : "fail";
  terminalOutput.textContent = `p2@opc:~/resume-parser-opc$ pytest
tests/parser.test.py::test_extract_skills PASSED
tests/parser.test.py::test_missing_fields_have_fallback PASSED
tests/parser.test.py::test_edge_cases ${passRate >= 90 ? "PASSED" : "FAILED"}

验收预估：${passRate}%`;
  renderTests();
  updateMeters();
  setBottomView("tests");
}

function submitAcceptance() {
  coreState.textContent = passRate >= 90 ? "PASS" : "SCAN";
  document.querySelector("#modalTitle").textContent = `验收预估通过率 ${passRate}%`;
  document.querySelector("#modalBar").style.width = `${passRate}%`;
  document.querySelector("#modalCopy").textContent =
    passRate >= 90
      ? "自动测试、Schema 校验和成本效率均已达到 MVP 标准。下一步进入高级 AI 或真人复核。"
      : "当前还不建议提交。请补齐边界样例，并让 ReviewAgent 检查字段抽取准确率。";
  document.querySelector("#resultModal").classList.add("show");
  document.querySelector("#resultModal").setAttribute("aria-hidden", "false");
}

document.querySelectorAll(".activity").forEach((button) => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".activity").forEach((item) => item.classList.remove("active"));
    document.querySelectorAll(".side-section").forEach((section) => section.classList.remove("active"));
    button.classList.add("active");
    document.querySelector(`[data-side="${button.dataset.panel}"]`).classList.add("active");
  });
});

document.querySelectorAll(".bottom-tabs button").forEach((button) => {
  button.addEventListener("click", () => setBottomView(button.dataset.bottom));
});

document.querySelectorAll(".agent-chip").forEach((button) => {
  button.addEventListener("click", () => {
    activeAgent = button.dataset.agent;
    document.querySelectorAll(".agent-chip").forEach((item) => item.classList.remove("active"));
    button.classList.add("active");
  });
});

editor.addEventListener("input", () => {
  files[activeFile].content = editor.value;
  saveState.textContent = "未同步";
  updateLineNumbers();
});

document.querySelector("#chatForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const prompt = document.querySelector("#chatPrompt").value.trim();
  if (!prompt) return;

  addChatMessage("user", "我", `${activeAgent} ${prompt}`);
  const cost = 180 + Math.floor(Math.random() * 220);
  agentCost += cost;
  totalCost += cost;
  score += 65;
  efficiency = Math.max(1.08, efficiency - 0.04);
  passRate = Math.min(96, passRate + 5);
  updateMeters();
  coreState.textContent = "AI";

  setTimeout(() => {
    applyAgentSuggestion();
    addChatMessage(
      "agent",
      activeAgent.replace("@", ""),
      "已生成一段可应用的代码修改：新增 validate(profile) 校验，并建议继续补齐 name/latest_role 的规则。"
    );
    coreState.textContent = "BUILD";
  }, 220);
});

document.querySelector("#runButton").addEventListener("click", () => runCommand("run"));
document.querySelector("#testButton").addEventListener("click", () => runCommand("test"));
document.querySelector("#submitButton").addEventListener("click", submitAcceptance);
document.querySelector("#reviewButton").addEventListener("click", submitAcceptance);
toggleSideButton.addEventListener("click", () => {
  document.body.classList.toggle("side-collapsed");
  toggleSideButton.textContent = document.body.classList.contains("side-collapsed") ? "展开左栏" : "左栏";
});

function setAiPanel(open) {
  document.body.classList.toggle("ai-collapsed", !open);
  toggleAiButton.textContent = open ? "AI" : "展开AI";
}

toggleAiButton.addEventListener("click", () => {
  setAiPanel(document.body.classList.contains("ai-collapsed"));
});
closeAiButton.addEventListener("click", () => setAiPanel(false));
aiFab.addEventListener("click", () => setAiPanel(true));
if (window.innerWidth < 1320) {
  setAiPanel(false);
}
document.querySelector("#closeModal").addEventListener("click", () => {
  document.querySelector("#resultModal").classList.remove("show");
  document.querySelector("#resultModal").setAttribute("aria-hidden", "true");
});

document.querySelector("#newFileButton").addEventListener("click", () => {
  files.push({
    name: `notes/edge-case-${files.length}.md`,
    icon: "MD",
    lang: "Markdown",
    content: "# 新边界样例\n\n- 多语言简历\n- 没有姓名\n- 多段项目经历\n"
  });
  openFile(files.length - 1);
});

renderFileTree();
renderTasks();
renderTabs();
renderTests();
renderOpcFloor();
openFile(activeFile);
updateMeters();
