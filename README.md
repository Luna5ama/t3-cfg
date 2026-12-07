# t3-cfg

我的 [T3 Code](https://github.com/pingdotgg/t3code) 配置：主题、快捷键、界面和模型偏好。

```
userdata/
  settings.json          模型收藏、默认模型、主题、worktree 等（已剔除 providers / MCP servers / 项目覆盖 / 凭据）
  client-settings.json   界面偏好：字体、字号、侧边栏、diff、通知等（已剔除麦克风设备、浏览器 profile）
  keybindings.json       快捷键
  themes/codex.json      Codex 风格主题
tools/gen-codex-theme.js  生成 codex.json 的脚本
export.ps1                本机 -> repo
apply.ps1                 repo -> 本机
```

需要 PowerShell 7.5+。

## 导出（本机 → repo）

```powershell
pwsh -NoProfile -File export.ps1
git diff
```

会剔除只属于本机的字段（列表在 `scripts/common.ps1` 的 `$LocalOnlyKeys`），并扫描本机路径、邮箱、API key、掩码凭据。发现任何一项就中止导出，不会改动 repo。

## 应用（repo → 本机）

先退出 T3 Code（装了后台服务的话再执行 `t3 service stop`），然后：

```powershell
pwsh -NoProfile -File apply.ps1
```

- `settings.json`、`client-settings.json`：按顶层 key 用 repo 的值覆盖，本机专属字段保持不变
- `keybindings.json`、`themes/`：直接复制
- 改动前会把原文件备份到 `~/.t3/backup-t3cfg-<时间>/`

只换主题、不动其他配置的话，可以在 T3 运行时执行：

```powershell
t3 theme set userdata/themes/codex.json --id codex
```

## 重新生成主题

```powershell
node tools/gen-codex-theme.js userdata/themes/codex.json
```
