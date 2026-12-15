动画归档、预览与曲线体验优化：
- 动画归档路径规范优化：支持 `ChargeAttack` 等驼峰复合词自动识别为技能；手动选择 `Combat` / `Hit` 目录时自动同步动画类型，不再因默认「基础移动」误拦非移动目录。
- 修复主角动画预览误用怪物 Mesh 的问题（主角动画仅匹配角色 Rig，不再误命中 `Monster/` 下的怪物模型），并支持大牙盾 `ShangGuard.fbx`、`TianYiRider.fbx` 等非 `SK_`、编号（`_01`）与 Blockout 怪物 Rig 自动匹配。
- 动画元数据 `.assethive.identity.json` 统一收归资源库隐藏目录 `.assethive/animation-identity/`，保持 `Animation/` 目录干净，同时向后兼容读取历史旧文件。
- 导入同名动画时支持「覆写更新」，保留资产 ID、重新签发 Hive 来源凭据并保留历史记录，在「更新历史」中明确标为「编辑（覆写更新）」。
- 修复 `StopL` / `StopR` / `Start_02` / `WalkStart` 等起停动画的目标速度曲线，按匀加速 / 匀减速正确拟合显示。
