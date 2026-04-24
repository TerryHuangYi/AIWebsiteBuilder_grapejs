# 全行业风格识别与区块变体系统任务清单

更新时间：2026-04-23

## 目标
让 AI 在生成页面前先识别需求所属行业与站点意图，再基于行业原型选择：

- 主题预设
- 区块组合
- 区块变体
- CTA 语气
- 图片方向

目标不是“一行业一套硬编码模板”，而是“有限行业原型 + 行业映射 + 区块/变体标签 + AI 受约束选择”。

## 执行原则
1. 先建立原型层，不直接为每个行业单独写一套页面。
2. AI 负责判断与填充，规则负责收边与兜底。
3. 先打通后端识别与选型，再逐步扩展前端区块视觉变体。
4. 每完成一个阶段，至少执行一次前端和后端构建验证。

## Phase 1 行业原型库
- [x] 新增 `shared/industry-profiles.json`
- [x] 定义 6-8 个可复用行业原型
- [x] 为每个原型定义：
  - `matchKeywords`
  - `themePreset`
  - `preferredBlocks`
  - `avoidBlocks`
  - `preferredVariants`
  - `avoidVariants`
  - `ctaLexicon`
  - `imageHints`

验收标准：
- 后端可以读取原型库
- 任意 prompt 至少能命中一个原型

## Phase 2 区块与变体元数据
- [x] 给 `block-catalog.json` 增加区块级 `fitProfiles / avoidProfiles`
- [x] 给变体增加 `fitProfiles / avoidProfiles / styleTags`
- [x] 至少先覆盖高影响区块：
  - `site-header`
  - `hero`
  - `feature-grid`
  - `showcase-grid`
  - `testimonial-grid`
  - `stats-strip`
  - `contact-cta`
  - `site-footer`

验收标准：
- 后端可基于元数据过滤不合适区块/变体

## Phase 3 后端行业识别
- [x] 增加 `IIndustryProfileProvider`
- [x] 实现 `ResolveSiteBrief(prompt)`
- [x] 输出：
  - `resolvedIndustry`
  - `profileId`
  - `siteType`
  - `primaryGoal`
  - `imageRichness`

验收标准：
- 规则模式和 AI 模式都能先得到原型结果

## Phase 4 原型驱动选块与选变体
- [x] 选块逻辑引入原型优先级
- [x] 变体选择引入原型偏好
- [x] 不合适的区块与变体自动回退
- [x] 主题预设根据原型切换

验收标准：
- 婚礼、工业、餐饮、教育、法律、电商品牌生成结果明显不同

## Phase 5 AI 提示词约束
- [x] 把原型信息注入 system prompt
- [x] 把偏好区块、禁用区块、偏好变体注入 prompt
- [x] AI 输出后仍走后端原型校正

验收标准：
- AI 选型结果与原型方向一致

## Phase 6 前端可见性与人工纠偏
- [x] 在编辑器显示当前识别原型
- [x] 支持手动切换原型
- [x] 切换原型后刷新主题与区块建议

验收标准：
- AI 判断错时，用户可手动纠偏

## Phase 7 区块视觉扩展
- [x] 为 `hero` 增加多行业视觉变体
- [x] 为 `site-header` 增加多行业导航视觉
- [x] 为 `feature-grid / showcase-grid / testimonial-grid` 增加行业化风格

验收标准：
- 不同行业不仅布局不同，视觉气质也不同

## 当前执行顺序
1. Phase 1 行业原型库
2. Phase 2 区块与变体元数据
3. Phase 3 后端行业识别
4. Phase 4 原型驱动选块与选变体
5. Phase 5 AI 提示词约束
6. Phase 6 前端可见性与人工纠偏
7. Phase 7 区块视觉扩展

## 当前状态
- [x] 已创建任务清单文件
- [x] 已完成 Phase 1-5 的第一轮后端骨架实现
- [x] 已完成 Phase 6 前端可见性与人工纠偏
- [x] 已完成 Phase 7 第一轮核心区块视觉扩展
