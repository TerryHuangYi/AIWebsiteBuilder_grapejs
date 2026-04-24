# `site-header` 二级导航开发清单

更新时间：2026-04-23

## 目标
让 `site-header` 从“纯一级链接列表”升级为“支持一级导航 + 二级下拉菜单”的真实官网导航结构，并且这套结构要同时贯通：

- 前端区块渲染
- GrapesJS 属性栏编辑
- AI 结构化输出
- 默认示例内容与回填解析

## 执行顺序

### Phase 1 数据结构打底
- [x] 新增导航项对象结构：`label`、`href`、`children`
- [x] 前端 `AiSelectedBlock` 增加 `navigationItems`
- [x] 后端响应模型增加 `NavigationItems`
- [x] 默认区块状态、payload 编解码支持导航对象

验收标准：
- `site-header` 不再只能依赖 `items: string[]`
- 新结构不影响其他区块

### Phase 2 Header 渲染与样式
- [x] `site-header` 渲染为真实导航项容器，而不是裸 `a` 标签平铺
- [x] 支持带子菜单的一级项
- [x] 支持 hover / focus-within 展开子菜单
- [x] 平板和手机宽度下子菜单退化为可直接展开的堆叠结构

验收标准：
- 画布中能看到正常一级导航
- 带子项的菜单在桌面端能展开，在窄屏不出现错位

### Phase 3 编辑器属性栏
- [x] 在属性栏增加“导航结构”编辑入口
- [x] 支持编辑一级标题、链接
- [x] 支持编辑二级项
- [x] 应用后立即回写到选中区块

验收标准：
- 不改代码，只通过编辑器也能维护二级导航

### Phase 4 AI 接入
- [x] AI schema 增加 `navigationItems`
- [x] 规则模式为 `site-header` 生成默认导航结构
- [x] OpenAI prompt 明确二级导航输出格式
- [x] AI 输出缺省时能安全回退到一级导航

验收标准：
- AI 返回结构化导航后，前端可直接渲染
- AI 不返回时不报错

### Phase 5 验证与收口
- [x] 前端构建通过
- [x] 后端构建通过
- [ ] 手动插入 `site-header` 正常
- [ ] AI 生成 `site-header` 正常
- [ ] 属性栏修改后刷新仍能保留

## 当前顺序
1. Phase 1 数据结构打底
2. Phase 2 Header 渲染与样式
3. Phase 3 编辑器属性栏
4. Phase 4 AI 接入
5. Phase 5 验证与收口

## 当前状态
- [x] 已建立任务清单文件
- [x] Phase 1 已完成
- [x] Phase 2 已完成
- [x] Phase 3 已完成
- [x] Phase 4 已完成
- [ ] 当前剩余 Phase 5 手动验证
