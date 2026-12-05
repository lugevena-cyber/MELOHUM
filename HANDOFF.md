# MELOHUM v126 维护交接

本文件适用于 GitHub `main` 上的 MELOHUM v126。当前项目说明见 [README](README.md)，功能源码见 [v126 提交](https://github.com/lugevena-cyber/MELOHUM/commit/13b5033db99c56d0d1bb04222767890526c4f163)。

## 改动与代码入口

- [智能乐谱界面](client/score-ui.tsx) 负责简谱排版、音高校正、音级键、识谱提示和文件信息。
- [编曲数据](client/arrangement-document.ts) 负责草稿恢复、保存快照和选轨状态。
- [编辑历史](client/edit-history.ts) 供创作台、钢琴卷帘和智能乐谱撤销与重做。

## 构建和验证

运行 `npm test`、`npm run build` 和 `node check-site.mjs`。v126 的 99 项自动测试通过。浏览器回归覆盖旧编曲草稿打开和保存、数字简谱播放、音高校正、撤销及 MusicXML 重新导入。

仓库源码版本和线上版本分别核对。发布完成后，通过实际线上页面确认其已加载该版本构建。

## 参考资料

- [AI 编曲规则维护](docs/AI编曲规则维护.md)
- [YIN 集成与识别修复](docs/YIN_INTEGRATION.md)
- [音高识别审查与实验基线](docs/PITCH_AUDIT.md)

日期明确的研究与验收记录可用于追溯当时的测试和结论。当前构建、运行入口和维护流程以本页及 README 为准。
