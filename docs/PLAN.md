# 实现路线与发布门槛

1. **协议和画布**：以浏览器解码后的原图为唯一坐标空间。几何、命中和描述可纯函数测试。显示与导出共享 Canvas 绘制；缩放只改视图。编号不因删除复用，颜色和文字绑定图元。
2. **DSH Web 适配**：图片菜单 `contextMenus` + 预览标题栏 `sidebar.right.tab.document.actions` → `sidebarRight.openContent` → `sidebar.right.pane.tab`。每次新开临时标签，切换标签不销毁；关闭释放位图。使用 Host 受权的 `remote.workspaceFiles.readBytes` 或浏览器本地图片。无额外 Host 能力、无 Agent 工具；草稿编辑是用户主动操作。
3. **导入事务**：记录 Session binding 和 draftRev；生成 PNG 后复核前台会话、编辑权限及版本。同步添加附件后用 `conversation.input.requestDraftInitialization(..., {whenDraftExists:'append'})` 追加说明，拒绝则回收新附件。异步上传交给 DSH，导入不等于上传成功或模型已收到。
4. **兼容性**：以 npm 安装版 `@deepseek-ai/dsh@0.3.0-rc.1` 源码为基线，`engines.dsh: ^0.3.0-rc.1`。关键依据是 `dsh-client-ui-sidebar-right` 的 tab registry / service、`dsh-client-ui-context-menu` 的 image target、`dsh-client-ui-conversation` 的 input contract / controller。RC 的 `createDrafts`、`releaseDraftAttachments` 是具体控制器方法，不在公开的 IConversation 接口中；隔离在桥接层，缺失时停止写入，保留手动导出。每个新版本实测后再扩大范围。
5. **发布验收**：单元测试、客户端可重复构建、实际 npm 包白名单检查。人工在临时会话测试浅/深色、窄侧栏、灯箱、工作区图片、缩放与七种图形；确认保留含引用的草稿和旧附件，切会话或发送中不误写，删除新附件后可重试。验证关闭/卸载释放资源、插件列表图标与中英文说明；用具备视觉能力的模型核验图文对应。未通过前不打正式标签、不推送、不发布。
