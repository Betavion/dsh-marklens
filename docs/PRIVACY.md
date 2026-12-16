# 数据与隐私 / Data handling

**编辑不改原文件。** 打开图片会读取工作区已获授权的图片、当前会话附件或浏览器本地图片数据。插件不会把图片发给第三方分析接口，也不写用户工作区。原图可能含定位等元数据，完整模式会原样保留，不能用作打码或脱敏。

**长期保存不是备份。** 当前站点浏览器 IndexedDB 中的 `dsh-marklens` v1 包含原图二进制、文件名、会话 ID、内容摘要、标注、批注、视图和版本。未设过期时间，无跨设备同步。会话键防止误关联，不是加密或账号隔离。同源脚本和能使用同一浏览器配置的人可能访问这些数据。共享电脑请手动清理。不要同时在多个浏览器标签编辑同一草稿，最后一次写入可能覆盖前一次。

**清理。** 关闭编辑标签后，在对应会话的 MarkLens 列表逐条删除。卸载插件或删除会话不等于删除缓存。若已无法打开原会话，可从浏览器站点存储管理中只删除 `dsh-marklens` 数据库；这会清空该站点全部 MarkLens 草稿。清理本地草稿不会删除已导入附件或 DSH 主机副本。

**导入与发送不同。** 在普通会话，DSH 可能在生成草稿附件时立即上传至主机，随后才由用户决定是否发送。即使草稿回滚也不能保证主机副本被删除。剪贴板与下载只由用户操作触发。

Editing reads authorized sources and caches original bytes, names, session IDs, digests, marks, notes, view and revision in the origin's `dsh-marklens` IndexedDB. No expiry or third-party analytics. Same-origin access is not account isolation. Browser eviction, concurrent editors and storage failures can lose edits. Close and remove drafts from the session library, or remove only this database to clear all MarkLens data on the origin. Uninstalling the plugin does not clear it. Original metadata is retained; this is not redaction. DSH may upload during draft import, even before send. Local deletion or rollback does not erase uploaded copies.
