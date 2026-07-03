# 开源甘特图库技术验证报告

验证日期：2026-07-03  
验证人：Kimi Code  
代码提交：spike 分支/pages，见 `src/app/spike/svar`、`src/app/spike/frappe`、`src/spike/adapters.ts`

## 验证范围

基于当前真实 Feishu Base 数据（48 条记录）与补充的 mock 依赖数据（31 条任务 / 47 条依赖），分别验证两个开源库：

- `@svar-ui/react-gantt` v2.7.1
- `frappe-gantt` v1.2.2

## 验证环境

- Next.js 16.2.10 + React 19 + TypeScript 5.7
- 本地 dev server：`npm run dev -- --hostname 0.0.0.0 --port 5174`
- 真实数据 API：`/api/tasks?base=Hk0bbv69daOwKPsMthlcizaAnEd&table=tbloNvnFFy2KLqAX&view=vewPQ82A4Y&dependency=none`
- mock 依赖数据：`/api/tasks?mock=1`

## 快速结论

**建议：两个库都不直接替换当前自研 SVG 渲染，优先继续自研 HTML + SVG overlay，但可有限借鉴 frappe-gantt 的依赖线绘制思路。**

理由：

- 两个库都能把真实 48 条任务画出来，但默认视觉与目标截图差异明显。
- Frappe 依赖线能力可用、最接近目标截图的“有任务条 + 有箭头”形态，但时间轴固定为周/日，自定义任务块与样式可控性有限。
- SVAR 组件化、可定制程度高，但默认渲染偏 PM 工具风格（树形网格 + 轻量条），把视觉调成目标截图需要大量 CSS / taskTemplate / scale 配置，二开成本不低。
- 两者都没有直接支持“按 `lane`/`排序` 精确控制垂直排版”这一核心需求；要覆盖这一需求，最终还是要在库外层或内部做一套布局计算，反而不如自研灵活。

## 详细对比

### 1. 时间轴效果

| 维度 | SVAR React Gantt | Frappe Gantt |
|------|------------------|--------------|
| 默认粒度 | 日 + 月双层表头 | 周 + 月双层表头（`view_mode: 'Week'`） |
| 中文表现 | 表头英文月份，未本地化为“七月” | 自动显示“六月/七月/八月”，周范围如“29-05 7月” |
| 周末/今天 | 无周末高亮，有今天线 | 有今天竖线，默认无周末高亮 |
| 缩放 | 内置滚轮/缩放配置 | 需手动切换 view_mode 或改 column_width |

截图：

- SVAR（真实数据）：`spike-screenshots/svar.png`
- SVAR（mock 依赖）：`spike-screenshots/svar-mock.png`
- Frappe（真实数据）：`spike-screenshots/frappe.png`
- Frappe（mock 依赖）：`spike-screenshots/frappe-mock.png`

### 2. 依赖线能力

- **Frappe**：mock 数据 47 条依赖全部渲染为带箭头的 SVG path，箭头方向清晰，与任务条连接稳定。
  - DOM 验证：`data-from` / `data-to` 属性出现 47 次。
  - 局限：当依赖密集时，线条会重叠穿过任务条；无法直接控制路由通道。
- **SVAR**：mock 数据渲染出 12 条 `polyline` 依赖线（可能仅渲染视口内或可见任务间的链接）。
  - 线条为正交折线，风格与目标截图更接近。
  - 但默认颜色极淡，在截图中几乎不可见；需要自定义 CSS 或 linkTemplate 才能突出。

### 3. 中文长文本表现

- **Frappe**：任务名称直接写在条内，长文本会截断；部分任务名溢出到条外单独显示，整体可读性一般。
- **SVAR**：默认把任务名放在条上或左侧树形列，条内文本会截断显示“…”。

两者对中文长文本都没有自动换行或自适应字号；要达成目标截图的“紧凑条 + 居中/内部小字”，都需要自定义 taskTemplate。

### 4. 自定义任务块能力

- **Frappe**：
  - 仅支持 `custom_class`、`progress`、`dependencies` 等少量字段。
  - 任务条内部结构固定（rect + progress rect + label），无法插入 owner chip、颜色点等复杂内容。
  - 结论：不足以直接实现目标截图中的“负责人色点 + 文字 + 类型色块”。
- **SVAR**：
  - 提供 `taskTemplate` API，可完全替换任务条渲染。
  - 支持 `type`、`progress`、`owner` 等自定义字段透传。
  - 结论：理论上能画出目标截图样式，但需要重写一个 React 任务条组件，二开量较大。

### 5. 样式可控性

- **Frappe**：
  - CSS 变量有限，主要靠覆盖 `.bar`、`.bar-label`、`.arrow` 等类。
  - 时间轴、依赖线、任务条的坐标由 JS 计算后写死到 SVG，CSS 只能改颜色、边框、字号，不能改布局。
- **SVAR**：
  - 提供 `Willow`/`Material`/`WillowDark` 主题，以及丰富的 CSS 变量。
  - 但默认样式偏企业 PM 工具，要调成“白底、淡灰/淡绿小条、细依赖线”需要覆盖大量类名（部分为哈希类名如 `wx-GKbcLEGA`）。

### 6. 截图导出可行性

- 两者都是 DOM/SVG 渲染，理论上都可以用现有 `downloadSvgAsPng` 思路：
  - Frappe 输出在 `<svg class="gantt">` 内，可直接序列化。
  - SVAR 输出分散在多个 div/svg 层，需要更复杂的“克隆节点 + 内联样式”处理。
- 两者都没有内置导出高 DPI PNG 的能力，需要自行实现。

### 7. Next.js 兼容性

- **SVAR**：
  - ESM 包，TypeScript 类型完整。
  - 需 `import '@svar-ui/react-gantt/all.css'`。
  - 与 Next.js 16 + React 19 + Turbopack 构建通过。
- **Frappe**：
  - 原生 JS 库，无官方类型，需自行补充 `.d.ts`。
  - CSS 需通过 `@import '../node_modules/frappe-gantt/dist/frappe-gantt.css'` 引入（直接 `import 'frappe-gantt/dist/frappe-gantt.css'` 被 package.json `exports` 阻挡）。
  - 与 Next.js 16 + React 19 + Turbopack 构建通过。

### 8. 后续二开风险

- **Frappe**：
  - 优点：代码量小、API 简单、依赖线成熟。
  - 风险：功能浅，要满足“按 lane 精确排版、自定义任务块、owner chip、中文周标签”等需求时，会频繁 fork/hack 源码。
- **SVAR**：
  - 优点：组件化、文档完善、可扩展。
  - 风险：功能重、默认行为与目标差异大；要关闭树形网格、隐藏侧边栏、定制 scale、定制 taskTemplate，配置复杂度高；pro 功能（导出、日历、关键路径等）可能诱导付费依赖。

## 真实 Base 数据验证结果

- `/api/tasks` 返回 48 条记录，无 `前置任务` 字段，`predecessors` 为空数组。
- 两个库都能正确渲染这 48 条任务。
- 依赖线验证必须依赖 mock 数据（`?mock=1`）。

## 建议

1. **不替换为任一商业/开源库**：两者都无法低成本复刻目标截图的“按 lane 精确垂直排版 + 淡色小条 + owner chip + 细依赖线”组合。
2. **继续自研 HTML + SVG overlay**：保留当前 `src/domain/layout.ts` 的纯布局计算，前端用 HTML 画任务条（便于自定义 owner chip、文本截断、交互），用 SVG overlay 画依赖线（可借鉴 frappe-gantt 的箭头路径或自研正交路由）。
3. **可有限借鉴 frappe-gantt**：其依赖线算法（`src/arrow.js`）简洁，可作为自研 SVG 依赖线的参考实现；或在其基础上包裹一层自定义渲染。
4. **后续若必须坚持引入库**：
   - 要“快且能用”选 Frappe；
   - 要“高度定制”选 SVAR，但需投入专门的人力做主题/taskTemplate/scale 适配。

## 附录：spike 页面访问方式

```bash
npm run dev -- --hostname 0.0.0.0 --port 5174

# 真实 Base 数据
open http://localhost:5174/spike/svar?base=Hk0bbv69daOwKPsMthlcizaAnEd&table=tbloNvnFFy2KLqAX&view=vewPQ82A4Y&dependency=none
open http://localhost:5174/spike/frappe?base=Hk0bbv69daOwKPsMthlcizaAnEd&table=tbloNvnFFy2KLqAX&view=vewPQ82A4Y&dependency=none

# mock 依赖数据
open http://localhost:5174/spike/svar?mock=1
open http://localhost:5174/spike/frappe?mock=1
```
