# Web vs 插件前端 — 功能缺失清单 (Updated 2026-03-25)

> 基于插件仓库：https://github.com/Leooooooow/Creatop-Extension-FrontEnd
> 对比 Web 项目：creatop-official-web-main-v1.2

---

## 已完成对齐 ✅

### AI/Service 层升级
- ✅ 违禁词检测升级为8类违规体系（含广告法合规、置信度评分、位置追踪）
- ✅ 新增 `src/constants/violationPrompts.ts` — 完整违规类别定义、示例词库、平台规则映射
- ✅ 视频分析增加分析维度配置（可选6种维度+自定义prompt）
- ✅ 视频分析增加文件上传支持（Gemini multimodal）
- ✅ 脚本生成增加商品库自动填充（`productResourceToInfo`）
- ✅ 脚本生成增加脚本库参考加载
- ✅ 脚本生成增加草稿管理（`saveDraft/loadDraft`）
- ✅ 新增 `formatScriptAsText` 导出工具函数
- ✅ 新增 `applyReplacements` 一键替换违规词

### P1 功能
- ✅ 视频文件上传分析（拖拽+点击，支持 mp4/mov/webm，100MB限制）
- ✅ 分析结果 Excel 导出按钮（`excelExportService` 已接入UI）
- ✅ 商品库集成到脚本生成（`ProductPickerDialog` 组件）
- ✅ 脚本导出/下载（Copy + TXT + Excel 三种方式）
- ✅ 积分包购买（`CreditPack` API + UI）
- ✅ 取消订阅（确认弹窗 + `cancelSubscription` API）

### P2 功能
- ✅ 分析配置弹窗（`AnalysisConfigDialog` 组件）
- ✅ 脚本库集成（`ScriptPickerDialog` 组件，Reference模式可从库加载）
- ✅ 批量打标签（选中多资源→选标签→批量绑定）
- ✅ 排序选项（创建时间、名称、热度）
- ✅ 深色模式切换（Navbar添加主题toggle）
- ✅ 帮助 & 反馈按钮（Settings页添加Help Center + Feedback）
- ✅ 违禁词检测结果升级：置信度条、按严重程度分组、分类统计、一键替换
- ✅ 多平台规则选择（General/TikTok/抖音/小红书）

---

## 仍待完成

### P2
| # | 功能 | 状态 |
|---|------|------|
| 1 | 视频笔记（对分析结果添加备注） | 待做 |
| 2 | 使用量统计显示（套餐限额、百分比、升级提示） | 待做 |
| 3 | 视频下载（库中视频可下载） | 待做（后端接口已有） |
| 4 | 智能标签推荐按钮（tagRecommendationService已实现，UI待接入） | 待做 |
| 5 | 使用统计卡片（总分析次数、脚本数等） | 待做 |
| 6 | 会员信息卡片增强 | 待做 |
| 7 | 支付宝支付 | 待做 |

### P3
| # | 功能 | 状态 |
|---|------|------|
| 1 | 语言统计面板 | 待做 |
| 2 | 翻译引擎选择 | 待做 |
| 3 | RTL 语言支持 | 待做 |
| 4 | 自动检测语言 | 待做 |
| 5 | 编辑个人资料 | 待做 |

---

## 不适用于 Web 的功能（跳过）

| 插件功能 | 原因 |
|---------|------|
| 浮动操作按钮 | 仅 Chrome 插件 content script |
| "当前页面"视频来源 | 需 content script |
| 自动分析开关 | 依赖 content script |
| Google 账号切换器 | 浏览器已有此功能 |
