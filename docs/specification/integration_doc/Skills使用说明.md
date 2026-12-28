# 环信 IM SDK 文档工作指南

研发使用 [编写与更新](easemob-sdk-doc-update/SKILL.md)，审校人员使用 [独立审校](easemob-sdk-doc-review/SKILL.md)。原有单篇写作已并入更新入口。研发日常自查由更新入口完成，不需要依次调用两个技能。

## 直接开始

将两个技能文件夹与 `shared/` 放在同一层，整体复制 `skills_complete_提PR` 即可分发。只安装一个子文件夹会丢失相对引用。工具未发现技能时，直接指定本目录下相应的 `SKILL.md` 完整路径，并附上任务、文档仓库和必要的版本资料。

| 场景 | 可复制的请求 |
| :--- | :--- |
| 新增独立特性 | 请使用 `$easemob-sdk-doc-update`，根据指定平台和版本的源码，为新功能编写集成页，检查导航和关联入口。 |
| 只改一个参数 | 请使用 `$easemob-sdk-doc-update`，核实指定参数的默认值变化，只更新受影响的段落、表格、示例和引用。 |
| 更新整个版本 | 请使用 `$easemob-sdk-doc-update`，对照本次发布说明和上一发布版至目标提交的源码差异，更新文档并准备 PR 文案，暂不推送。 |
| 审查 PR | 请使用 `$easemob-sdk-doc-review`，审查指定 PR，按文件位置输出问题、影响和修改建议，暂不发布评论。 |
| 根据反馈修改 | 请使用 `$easemob-sdk-doc-update`，在原工作分支处理审校意见并复验，列出处理结果和未决事项。 |
| 专项评估 | 请使用 `$easemob-sdk-doc-review`，对指定完整页面做专项质量评估，按端给出百分制评分、阻塞项及修复建议。 |

## 产品动态检查

集成文档或 Release Notes 提 PR 时，若有新增特性、API、参数等或重要优化，研发同步更新 `docs/product/product_dynamics.md`，审校人员对照 [产品动态同步规则](easemob-sdk-doc-update/references/文档变更处理规范.md#product-dynamics) 检查是否遗漏。已有记录完整覆盖时无需重复添加。

## 资料和维护

- [源码映射](shared/SDK代码仓库映射.md) 按客户端和版本定位代码。核实实际发布提交后再引用技术事实。
- [PR 说明模板](shared/pull_request_template.md) 供研发准备 PR 和审校人员核对。优先使用目标文档仓库的模板，仓库未提供时使用本包副本。
- [正文模板](shared/integration_input_template.md#template) 供新页面使用。局部修改保留原有上下文。
- [变更处理](easemob-sdk-doc-update/references/文档变更处理规范.md)、[导航配置](easemob-sdk-doc-update/references/文档仓库及导航配置.md) 和 [PR 提审](easemob-sdk-doc-update/references/PR提审规范.md) 供按需查阅。
- [完整审核指南](easemob-sdk-doc-review/references/client_integration_review_guide.md) 用于分章检查和专项评估。一般 PR 审校默认不评分。
- 共用资料只维护 `shared/` 内的一份。相邻旧目录不属于本包，分发时只选当前目录。修改文件名或层级后一起检查两个入口的引用。
