# 新兵的一天 · 审判日之后

《赛博朋克 2077：往日之影》PC 实验补丁。目标是在汉森结局确定后，仍能回到狗镇原营地，和帕科、芭布斯交谈，走原有的回忆、选择、短信和奖励流程。**0.2.0 Alpha：第一版实测恢复了地图标记，但营地无人。第二版的 NPC 恢复仍待游戏内验证。**

## 安装和回退

1. 退出游戏，保留一个安装前的独立手动存档，另备份对应的存档文件夹。使用与游戏版本匹配的 [RED4ext](https://github.com/wopss/RED4ext/releases) 和 [ArchiveXL](https://github.com/psiberx/cp2077-archive-xl/releases)。恢复已关闭任务需要两个依赖都正常加载。
2. 在 Vortex 中禁用旧版，将本地构建的 `dist/AfterFirestarter-0.2.0-alpha.zip` 拖入 Mods 页面，安装、启用、部署。手动安装则解压到游戏根目录。确认 `archive/pc/mod/` 下有 `AfterFirestarter.archive` 和 `AfterFirestarter.archive.xl`。避免与覆盖同一 `mq301.questphase` 的模组混用。
3. 读取旧档，优先使用已回到自由探索、人在营地外的存档。检查狗镇原任务标记，到营地接近两人。无需输入命令。测试期间另存新槽。
4. 回退时退出游戏，移除上述两个文件，再读安装前存档。卸载文件不会撤销之后存档中的任务状态。

## 支持边界

- 审判日前安装：保留原任务节点编号和连线，只把 `61/70` 的三个主线条件改为读取未设置的本地标记。原版的战斗失败仍有效。已在等待中的条件是否会随读档重新注册需实测。
- 审判日后安装：利用 [ArchiveXL 任务阶段注入](https://github.com/psiberx/cp2077-archive-xl/blob/v1.29.1/src/App/Extensions/QuestPhase/Extension.cpp) 加载一次性恢复阶段。仅接受同时存在 `mq301_failed_q304_done` 和 `mq301_failed` 的存档。排除已完成、活跃、战斗失败及检测到分支进度的情况。撤销失败战利品显示和黑市标记，经原版 `In1 → 33` 重新生成两人并激活地图标记。
- 已接但在早期失败：尝试让失败日志回到未激活状态，从营地重新接取。不能从回忆或后续分支断点续玩。已购入卡门、旧日志子目标、重复奖励以及汉森死后的台词连续性尚未验证。补丁不改汉森的生死，也不直接发放奖励。
- 第二版保留首次恢复阶段，新增独立的 `camp.questphase`。读档约 5 秒后，对补丁恢复且未正式开始的任务检查两个角色，缺席时分别调用 `Reactivate`。适用于第一版已出现标记的存档。每档只检查一次。
- 如营地仍为空，请在营地另存新槽。检查 ArchiveXL 日志中 `restore.questphase` 和 `camp.questphase` 的合并记录。运行 `node inspect.mjs '路径\至\sav.dat'`，查看 `aft_mq301_camp_check`（进入检查）和 `aft_mq301_paco_seen`、`aft_mq301_babs_seen`（引擎报告已生成）。这些标记不能证明对话已触发。

## 从自己的游戏构建

本机验证环境：游戏 EXE 产品版本 2.51、WolvenKit Console 9.1.1、.NET 10、Node.js 24、PowerShell 7。仓库只管理生成器、配置和验证代码，不包含存档或游戏资源。

```powershell
./build.ps1 -Game 'D:\SteamLibrary\steamapps\common\Cyberpunk 2077' -Wkit 'C:\Tools\WolvenKit.CLI.exe'
```

使用干净的工作目录，重建前移走 `work/` 和旧 `dist/`。脚本校验原始主阶段 SHA-256，打包再解包三个阶段，对比原任务图并模拟恢复连线。出现游戏更新导致哈希变化时，需要先重新检查节点。

构建后可用 `node verify.mjs '路径\至\sav.dat'` 只读检查本地存档。`skip` 表示跳过，`spawn` 表示尝试恢复营地，`reopen` 表示还会重置旧失败日志。模拟只检查条件和流向，无法证明引擎成功生成了 NPC。

## 游戏内验收

- 两条主线路线分别测试：审判日前装好再推进；审判日后首次安装；已接早期失败；普通战斗失败；已完成。
- 验证地图标记、两人出现与开场对白、两次回忆、三种选择、延时短信、日志结算、卡门和经验只结算一次。
- 在恢复后、回忆前、等待短信时及结算后分别保存重载，确认无重复 NPC、重复开场、主线倒退或卡住的操作限制。
