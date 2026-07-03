# 甘特图依赖线通道路由 — 会话上下文交接

## 当前目标
继续精修自研甘特图的依赖线路由，使跨多行连线不重叠、不穿过任务条，并让所有线的源端统一从任务条右侧水平出去。

## 当前实现状态
- 已完成方案 2：全局通道路由 + 源端强制向右。
- 所有依赖线：
  - 起点固定在源任务条右侧边缘；
  - 第一段必须水平向右；
  - 目标端可以接在目标任务条的上 / 下 / 左 / 右任意边；
  - 进入目标的左/右侧走垂直通道，进入上/下侧走右侧垂直段 + 水平通道。
- 对反向依赖（目标在源左侧），改为先向右绕出源任务条，再从上方或下方迂回到目标，避免向左折回。

## 修改过的文件
- `src/domain/edgeRouting.ts`
  - `buildEdges` 四阶段流水线：drafts → 端口分配 → 通道分配 → 画线。
  - `assignPorts`：源端口按目标垂直位置分布；目标端口按相对位置选择入口边。
  - `allocateChannels`：用区间染色给左/右入口分垂直通道、上/下入口分水平通道。
  - `buildOrthogonalPath`：强制源端向右；反向依赖自动绕路。
  - `entryPortOnPerimeter`：只有源大致在目标正上/正下时才用 top/bottom，否则优先 left/right。
- 测试文件未改动，仍通过。

## 已验证
```bash
npx tsc --noEmit        # ✅
npm test -- --run       # ✅ 19/19
npm run build           # ✅
```

## 最新截图
- `/tmp/gantt-exit-right.png` — 当前强制源端向右后的效果。
- `/tmp/gantt-channel-routing-v2.png` — 上一版通道路由效果。

## 已讨论并确定的原则
1. 不考虑商业库，继续自研 SVG/HTML overlay 方案。
2. 开源库调研已结束，结论：现有库不满足需求，但可借鉴内部实现。
3. 目标图 `docs/target-screenshot.png` / `docs/whiteboard_exported_image`（用户放置的目标效果）。
4. 线的出口必须源 bar 右侧向右，不允许向左拐。
5. 线条不要重叠、不要从 task bar 内部穿过。

## 接下来可继续的方向
- 继续观察 `/tmp/gantt-exit-right.png`，看是否有线绕得太远、太密或仍重叠。
- 如需要，可进一步优化：
  - 通道位置做障碍物感知（避免垂直/水平段切过无关任务条）。
  - 对目标 bar 的入口点做容量均衡，避免多箭头挤在同一位置。
  - 调整间距、颜色、箭头大小等视觉细节。
- 推进真实 Feishu Base 数据集成（替换 `lark-cli` 本地开发方案）。

## 常用命令
```bash
# 安装依赖
npm install

# 本地开发
npm run dev -- --hostname 0.0.0.0 --port 5174

# 真实数据地址
http://localhost:5174/?base=Hk0bbv69daOwKPsMthlcizaAnEd&table=tbloNvnFFy2KLqAX&view=vewPQ82A4Y&dependency=none

# 检查
npx tsc --noEmit
npm test -- --run
npm run build

# 截图
google-chrome --headless=new --disable-gpu --no-sandbox --disable-dev-shm-usage --virtual-time-budget=5000 --hide-scrollbars --window-size=3000,1600 --screenshot=/tmp/gantt-next.png 'http://localhost:5174/'
```

## 备注
- 当前工作目录：`/home/yaotutu/gantt-relation-plugin-handoff`
- 当前 Git 起点：`2ab144b feat: build gantt relation plugin prototype`（未提交新改动）。
