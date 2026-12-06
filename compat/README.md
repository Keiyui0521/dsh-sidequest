# Antigravity ACP 桌面兼容修复

适用于 DSH **0.2.2-rc.3** 和本项目此前适配的 `@morsewayne/dsh-agy-acp` **2.2.2-rc3.1**。未知构建会拒绝修改。

问题：连接仍读取旧 `getAll` 接口，跳过新版 DSH 的工具目录；Electron 启动 MCP 子进程时也遗漏了 Node 模式。于是模型退回原生工具，在账号目录创建 `bin` / `brain` 时遭到工作区权限拦截。

退出 DSH，使用 Node 22+ 运行（替换为本机路径）：

```sh
node compat/patch-acp.mjs /path/to/dsh-agy-acp "$HOME/.dsh/agy-acp/config.json"
```

脚本备份被修改的文件、适配工具接口并启用 DSH 文件/命令/子代理桥接，然后重启 DSH。不会修改会话、账号凭证或权限策略；原有会话下一轮会重连。**只升级 SideQuest 不会自动修改另一个连接插件。**

已验证：搜索未知文件名、读取、写入、编辑、命令执行；拒绝越界写入后文件保持不变。侧聊仍先确认保存分支，再执行本地操作。

回退：退出 DSH，将连接目录 `dist/index.js.before-sidequest-tools` 和 `package.json.before-sidequest-tools` 恢复到原文件；如配置原先存在，也恢复 `config.json.before-sidequest-tools`。

补丁基于 [MorseWayne/dsh-agy-acp](https://github.com/MorseWayne/dsh-agy-acp)（MIT）。

接口适配源码补丁见 `source-interface.patch`，基于上游提交 `35120d8341fa226b31e09e50af4647fe067f974b`；它仅包含本次两处工具桥接修复。
