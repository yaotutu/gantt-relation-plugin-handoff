# 多维表格甘特关系图插件交接上下文

## 2026-07-02 当前实现状态

项目已从“飞书多维表格侧边栏插件”转为“Next.js 独立甘特看板”方向。原因是目标图很宽，侧边栏空间太小，不适合作为主要体验。

当前架构：

```text
飞书多维表格
  -> 看板 URL 参数 base/table/view
  -> Next.js API /api/tasks
  -> 服务端 lark-cli --as user 读取 Base 记录
  -> 映射为 GanttTask[]
  -> 前端 SVG 甘特关系图渲染
```

当前真实数据入口：

```text
base: Hk0bbv69daOwKPsMthlcizaAnEd
table: tbloNvnFFy2KLqAX
view: vewPQ82A4Y
```

本地运行：

```bash
npm run dev -- --hostname 0.0.0.0 --port 5174
```

打开：

```text
http://localhost:5174/?base=Hk0bbv69daOwKPsMthlcizaAnEd&table=tbloNvnFFy2KLqAX&view=vewPQ82A4Y&dependency=none
```

当前 API 已验证能通过本机飞书 CLI 用户授权读取该视图的 48 条记录。当前真实表没有 `前置任务` 字段，所以 `dependency=none` 时不显示依赖箭头；后续加关联记录字段后再切到 `dependency=field`。

关键文件：

- `src/app/page.tsx`: Next 页面入口，只解析 URL 参数并交给客户端。
- `src/app/api/tasks/route.ts`: 服务端任务 API。
- `src/server/larkBaseService.ts`: 调用 `lark-cli base +record-list` 读取 Base。
- `src/server/larkCliRecords.ts`: 将 CLI 矩阵结果转换成 raw records。
- `src/data/sourceParams.ts`: URL 参数解析。
- `src/components/DashboardClient.tsx`: 前端看板交互、刷新、导出。
- `src/domain/layout.ts`: 甘特布局核心。
- `src/render/svg.ts`: SVG 输出核心。

验证命令：

```bash
npx tsc --noEmit
npm test -- --run
curl -sS 'http://localhost:5174/api/tasks?base=Hk0bbv69daOwKPsMthlcizaAnEd&table=tbloNvnFFy2KLqAX&view=vewPQ82A4Y&dependency=none'
```

注意：`next build` 在当前 agent harness 中会生成 `.next` trace 和产物，但命令输出/退出码会停在 TypeScript/static-generation 阶段，暂未拿到常规退出报告。开发服务、页面 HTTP 200、API 真实取数、类型检查和测试均已验证。

## 当前目标

用户希望基于飞书多维表格数据，自动生成类似甘特图的项目关系图，替代手工在白板中绘制。

目标图的特点：

- 顶部是按周排列的时间轴，例如 Week 1、Week 2、Week 3。
- 中间是跨周任务条，任务条位置和长度由开始/结束时间决定。
- 任务条内展示任务名称、负责人等信息。
- 不同类型任务使用不同颜色，例如开发任务浅绿色，需求/评审类任务浅灰色。
- 不同任务之间存在前后依赖关系，用折线/箭头连接。
- 关系可能跨负责人、跨系统、跨时间段。
- 最终图很宽，需要横向滚动、缩放或导出为大图。

用户强调：

- 数据源可以按插件需要调整。
- 核心是自动输出这类图，不再手绘。
- 当前任务准备交给另一个 agent 继续执行。
- 需要复用当前机器已有的飞书登录状态。

## 已读飞书文档

用户给的开发文档：

https://feishu.feishu.cn/docx/S1pMdbckEooVlhx53ZMcGGnMnKc

文档标题：

`多维表格 - 边栏插件 - 开发指南`

关键结论：

- 飞书多维表格支持开发边栏插件。
- 插件可以读取当前多维表格数据，并在右侧边栏中渲染自定义 UI。
- 插件可使用 Base JS SDK 操作当前 base/table/view/field/record/cell。
- 前端插件运行时使用当前登录用户身份，权限跟用户在多维表格中的权限一致。
- 服务端插件可使用 Base Node.js / Python / Go SDK 和 PersonalBaseToken。
- 文档提供 HTML、React、Vue、UIBuilder、Node.js、Python、Next.js 等模板。
- 只要是 HTTPS 地址、localhost 或自有服务，均可作为自定义插件运行地址。
- 上架插件中心需要提交代码地址、介绍、图标、录屏、国际化等材料。
- UI 要适配侧边栏宽度，最小约 410px；大图建议提供全屏视图。
- 插件审核关注性能和数据安全，批量操作应使用批量 API。

## 推荐产品形态

推荐不要第一版直接写入飞书白板对象。

更稳的路线是：

```text
多维表格数据
  -> 边栏插件读取
  -> 插件内部布局计算
  -> SVG 渲染时间轴关系图
  -> 插件内预览 / 全屏查看
  -> 导出 PNG / SVG / HTML
```

原因：

- 用户真正要解决的是“表格驱动自动生成”，不是必须生成白板节点。
- SVG/Canvas 在插件内最可控，能稳定还原截图效果。
- 飞书白板对象 API 是否能稳定创建/编辑节点和连线存在不确定性。
- 第一版做成插件内交互图 + 导出图片，更容易成功。

## 推荐输出形态

第一版建议支持：

- 插件内预览：右侧边栏中显示缩略/局部视图。
- 全屏视图：打开完整大图，支持横向滚动、缩放。
- 导出 PNG：用于飞书群、PPT、汇报、文档插图。
- 导出 SVG：用于高清缩放和后续编辑。

后续增强：

- 导出独立 HTML。
- 将导出图插入飞书文档。
- 如果白板 API 确认可用，再考虑同步为白板节点。

## 建议数据表结构

用户表示数据源可以按需求调整。建议要求用户维护一张任务表，字段如下。

必需字段：

| 字段 | 类型建议 | 用途 |
| --- | --- | --- |
| 任务ID | 文本/自动编号 | 稳定唯一标识 |
| 任务名称 | 文本 | 任务条显示名称 |
| 开始日期 | 日期 | 计算任务条起点 |
| 结束日期 | 日期 | 计算任务条终点 |
| 前置任务 | 关联记录，多选 | 生成依赖线 |
| 负责人 | 人员/文本 | 显示负责人、可筛选 |

强烈建议字段：

| 字段 | 类型建议 | 用途 |
| --- | --- | --- |
| 系统/模块 | 单选 | MCS、MES、PMS、SMS、BOM 等分组 |
| 任务类型 | 单选 | 需求、开发、联调、测试、上线等 |
| 状态 | 单选 | 未开始、进行中、完成、延期等 |
| 进度 | 数字/百分比 | 任务条内进度展示 |
| 泳道 | 文本/单选 | 控制纵向分区 |
| 排序 | 数字 | 控制同泳道内纵向顺序 |
| 颜色分组 | 单选 | 允许手工指定颜色规则 |

依赖关系建议以“前置任务”关联记录表达，而不是文本。

示例：

```text
任务名称：MES 开发
开始日期：2026-09-28
结束日期：2026-10-17
前置任务：MES 功能需求梳理、MCS 开发、集成测试-1
负责人：郭文超
系统/模块：MES
任务类型：开发
泳道：MES
排序：30
```

插件应读取前置任务字段，自动生成多条边：

```text
MES 功能需求梳理 -> MES 开发
MCS 开发 -> MES 开发
集成测试-1 -> MES 开发
```

## 布局算法建议

这不是传统流程图，也不是普通甘特图，而是“时间轴约束下的任务依赖网络图”。

推荐自研时间轴布局：

```text
x = 根据开始日期/结束日期映射到周列
width = 持续时间
y = 根据泳道 + 排序决定
edge = 根据前置任务连接两个任务块
```

不要完全依赖普通 DAG 自动布局，因为那会破坏时间轴位置。

推荐实现：

- 横向按周建立 grid。
- 每周固定宽度，例如 180px。
- 每个任务条根据日期计算 x 和 width。
- 纵向优先使用表格中的 `泳道` 和 `排序` 字段。
- 没有排序时再做自动避让。
- 依赖线使用 SVG path 折线。
- 折线采用直角线，尽量避开任务块。
- 第一版可先做简单折线，后续再优化线条避让。

## 推荐技术路线

如果从零实现一个前端插件，建议：

- React + Vite
- `@lark-base-open/js-sdk`
- SVG 渲染图形
- `html-to-image` 或类似库导出 PNG
- 原生 SVG 序列化导出 SVG
- 可选：`d3-scale` 处理时间轴比例
- 可选：`elkjs` 或自研 edge routing 辅助连线优化

第一版不建议上来引入完整甘特图库，因为截图效果有复杂依赖线和自定义布局，常规甘特图库不一定好改。

## 插件 UI 建议

侧边栏配置区：

- 选择任务表。
- 映射字段：
  - 任务名称字段
  - 开始日期字段
  - 结束日期字段
  - 前置任务字段
  - 负责人字段
  - 泳道字段
  - 排序字段
  - 状态/类型字段
- 按钮：
  - 生成/刷新
  - 打开全屏
  - 导出 PNG
  - 导出 SVG

全屏视图区：

- 顶部工具栏：缩放、适应宽度、导出、筛选。
- 主画布：完整时间轴关系图。
- 支持横向滚动。
- 点击任务条展示详情，并可定位到对应记录。

## 校验和异常提示

生成前建议校验：

- 缺少开始日期/结束日期。
- 结束日期早于开始日期。
- 前置任务引用为空或非法。
- 存在循环依赖。
- 后置任务开始日期早于前置任务结束日期。
- 同一泳道/排序冲突。

这些问题应在插件里给出提示，不要静默失败。

## 飞书授权状态

当前机器已经通过 `lark-cli` 进行过用户授权。

已确认授予了读取 Docx 的 scope：

```text
docx:document:readonly
```

执行 `--domain all` 时，飞书侧拒绝了一部分 scope，但文档读取所需 scope 已授权。后续在新的工作目录中，`lark-cli` 的本机用户登录态应继续可用，因为它不是项目目录级状态。

可在新目录中执行：

```bash
LARKSUITE_CLI_NO_UPDATE_NOTIFIER=1 LARKSUITE_CLI_NO_SKILLS_NOTIFIER=1 lark-cli auth status --json --verify
```

如果需要再次读取文档：

```bash
LARKSUITE_CLI_NO_UPDATE_NOTIFIER=1 LARKSUITE_CLI_NO_SKILLS_NOTIFIER=1 lark-cli docs +fetch --doc 'https://feishu.feishu.cn/docx/S1pMdbckEooVlhx53ZMcGGnMnKc' --doc-format markdown --format json
```

如果后续读取多维表格或操作 base 时缺少 scope，应按最小权限补授权，而不是重新从头配置。

## 给下一个 agent 的建议执行顺序

1. 在独立目录中初始化项目，不要污染其他项目。
2. 先确认用户希望第一版是“插件内预览 + PNG/SVG 导出”，不要优先做白板节点同步。
3. 要求或创建一份样例任务数据，覆盖：
   - 跨周长任务
   - 多前置任务
   - 跨泳道依赖
   - 里程碑
   - 延期/异常依赖
4. 先实现纯本地 mock 数据渲染，确认截图效果。
5. 再接入 Base JS SDK 读取真实多维表格。
6. 最后做导出 PNG/SVG。

## 当前尚未确认的问题

需要继续向用户确认：

- 纵向分区是按负责人、系统/模块，还是手动泳道字段？
- 时间轴粒度是周、天、还是可切换？
- 第一版是否必须支持编辑任务，还是只读生成图？
- 导出物优先 PNG、SVG、HTML 中哪一个？
- 是否需要把图插回飞书文档或白板，还是下载即可？

## 一句话产品定义

这是一个“多维表格驱动的项目时间轴依赖图插件”：用户维护结构化任务数据，插件自动生成类似白板手绘效果的甘特关系图，并支持预览、全屏查看和导出。
