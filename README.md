# P2 OPC Dev Workbench Demo

这是一个独立静态 demo，重点展示 P2 里的 OPC 开发任务空间。

## 运行

直接用浏览器打开：

```bash
p2-command-center-demo/index.html
```

## 核心体验

- `index.html`：OPC 作业大厅，每个工位代表一个正在干活的 OPC。
- `workbench.html`：单个 OPC 的开发工作台，包含文件树、代码编辑器、终端和 AI 会话。
- `review.html`：验收中心，展示自动验收、成本和风险结果。
- P2 特征：每次 Agent 调用都会增加成本，影响效率系数，并提升验收预估。
- 验收：点击“申请验收”会显示自动验收预估结果。

## 后续可接入

- 真实文件系统或 Git 仓库
- WebContainer / Sandpack / Monaco Editor
- Agent 调用 API
- 自动测试服务
- OPC 成本、贡献值和结算系统
