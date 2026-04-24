# 区块样式重构任务清单

更新时间：2026-04-22

## 目标
把当前 GrapesJS 建站器里的所有区块，从“同质化、卡片感过重、层级不清”的状态，重构为一套统一、现代、可扩展的企业官网视觉系统。

这份清单用于后续连续执行。
下次继续时，先打开本文件，再按优先级从上往下推进。

## 执行规则
1. 每次开始前，先确认当前做到哪个阶段，并把状态更新到本文件。
2. 按优先级执行，不跳步骤；如需跳过，必须在“备注”里写明原因。
3. 每完成一个阶段，至少执行一次前端构建验证：`frontend/npm.cmd run build`
4. 涉及后端区块结构或 AI 选块逻辑时，同时执行后端构建验证：`backend/AiWebsiteBuilder.Api/dotnet build --no-restore`
5. 每完成一个任务，记录“影响文件”。
6. 如果某个区块只是局部修补、没有纳入统一设计系统，不算完成。

## 当前结论
- 当前问题不是“单个区块丑”，而是整套区块缺少统一设计系统。
- 优先级最高的是先统一全局样式基元，再重做第一屏最影响观感的区块。
- 第一轮重点区块：`site-header`、`hero`、`feature-grid`

## 阶段清单

### Phase 0 视觉方向确认
- [ ] 确认最终视觉方向为“明亮工业 SaaS 风”，不再沿用厚重工业卡片风
- [ ] 明确页面气质关键词
备注：
- 关键词建议：专业、清爽、可信、现代、轻工业、企业官网
- 不要做成看板风、后台风、拼装模板风

### Phase 1 全局设计系统
- [x] 重做全局颜色 token
- [x] 重做字体层级 token
- [x] 重做间距、圆角、阴影 token
- [x] 统一按钮体系：主按钮 / 次按钮 / 文字按钮
- [x] 统一媒体比例：主图、卡片图、头像图、logo 图
- [x] 统一 section 容器规则：宽度、留白、区块间距
影响文件：
- `frontend/src/lib/blockLibrary.ts`
- `frontend/src/style.css`
完成标准：
- 所有区块以后都从同一套 token 出发
- 不再在单个区块里写大量互相冲突的独立样式

### Phase 2 通用样式基元
- [x] 抽离通用 section header 样式
- [x] 抽离通用 card 样式
- [x] 抽离通用 media 样式
- [x] 抽离通用 nav/link 样式
- [x] 抽离通用 stat / badge / label 样式
- [x] 抽离通用 button group / actions 样式
影响文件：
- `frontend/src/lib/blockLibrary.ts`
完成标准：
- 区块之间的共同结构不重复造轮子
- 同类组件在视觉上统一

### Phase 3 核心区块重做
优先级最高，必须先完成这 3 个。

#### 3.1 `site-header`
- [ ] 改成正常官网导航样式
- [ ] 品牌区、导航区、右侧按钮区层次清晰
- [ ] 支持 3 种变体的稳定视觉表现
- [ ] 移除“像普通内容卡片”的感觉
完成标准：
- 第一眼就像真正的网站页头

#### 3.2 `hero`
- [ ] 重做首屏标题比例
- [ ] 重做正文宽度与留白
- [ ] 重做 CTA 主次层级
- [ ] 图片与文案形成真正主视觉关系
- [ ] 数据/辅助信息不再像重复小盒子
完成标准：
- 第一屏具有明显视觉中心

#### 3.3 `feature-grid`
- [ ] 减少重复卡片感
- [ ] 强化图文节奏
- [ ] 让图标、标题、描述形成清晰层级
- [ ] 区分不同变体的视觉气质，而不只是换布局
完成标准：
- 不再像 3 个完全一样的方块

影响文件：
- `frontend/src/lib/blockLibrary.ts`

### Phase 4 内容区块迁移
#### 4.1 品牌与信任区
- [x] `logo-cloud`
- [x] `testimonial-grid`

#### 4.2 信息表达区
- [x] `stats-strip`
- [x] `process-steps`
- [x] `showcase-grid`

完成标准：
- 每个区块一眼能看出用途
- 不能继续套用同一类卡片壳

### Phase 5 转化区块迁移
- [x] `pricing-grid`
- [x] `faq-list`
- [x] `contact-cta`
- [x] `site-footer`
完成标准：
- 转化区比内容区更有行动导向
- 页脚明显弱于首屏和主内容，不抢焦点

### Phase 6 交互与响应式
- [x] 优化 hover / active / focus 状态
- [x] 优化手机端导航、区块堆叠、图片比例
- [x] 优化按钮触达尺寸
- [ ] 检查画布内无横向溢出
- [ ] 检查不同变体在移动端是否仍然成立
影响文件：
- `frontend/src/lib/blockLibrary.ts`
- `frontend/src/components/GrapesStudio.vue`
- `frontend/src/style.css`

### Phase 7 验证与收尾
- [x] 前端构建通过
- [x] 后端构建通过
- [ ] 规则模式下生成页面时，区块顺序与样式正常
- [ ] 手动拖入区块时样式正常
- [ ] 变体切换后样式正常
- [ ] 无明显乱码、无旧缓存干扰

## 当前优先级顺序
1. Phase 1 全局设计系统
2. Phase 2 通用样式基元
3. Phase 3 `site-header` / `hero` / `feature-grid`
4. Phase 4 其余内容区块
5. Phase 5 转化区块
6. Phase 6 响应式与交互
7. Phase 7 验证收尾

## 下次直接从这里开始
当前下一步：
- [ ] Phase 3.1 重做 `site-header`
- [ ] Phase 3.2 重做 `hero`
- [ ] Phase 3.3 重做 `feature-grid`

## 完成记录
- [x] 建立区块样式重构清单文档
- [x] 完成 Phase 1：全局设计 token 重构
- [x] 完成 Phase 2：通用样式基元重构
- [x] 启动 Phase 3：已完成 `site-header`、`hero`、`feature-grid` 第一轮视觉细化
- [x] 启动 Phase 4：已完成 `logo-cloud`、`stats-strip`、`process-steps`、`showcase-grid`、`testimonial-grid` 第一轮视觉细化
- [x] 启动 Phase 5：已完成 `pricing-grid`、`faq-list`、`team-grid`、`contact-cta`、`site-footer` 第一轮视觉细化
- [x] 启动 Phase 6：已完成交互态、移动端堆叠和触达尺寸第一轮收口
- [x] 完成阶段性构建验证：前端与后端均通过
备注：
- 本文档路径：`STYLE_REDESIGN_CHECKLIST.md`
