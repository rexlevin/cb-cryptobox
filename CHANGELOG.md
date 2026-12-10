# Changelog

本文件记录项目的所有版本变更。

格式基于 [Keep a Changelog](https://keepachangelog.com/zh-CN/)。

## [0.0.1] - 2026-12-10

### feat | 新功能 / Features

新增 CryptoBox 编解码与加解密流水线 APP
支持多标签会话：新建、关闭、切换、前后移动标签，提供 Ctrl+T/W/Tab/Shift+Tab/PageUp/PageDown 快捷键
支持可编排流水线：20 个核心算子覆盖编码转换、对称加密、哈希、文本处理与工具类，可逆算子提供正向与反向条目
支持任意单元格编辑与双向回算，不可逆步骤自动分段并按锚点向左向右传播
支持步骤启用开关、上移、下移、删除与参数即时编辑，可从输入重新计算整条流水线
支持单元格显示编码切换（UTF-8 / Hex / Base64）、复制、粘贴与清空
实现平台基础能力：界面缩放、窗口状态记忆、界面状态保持、禁止选中复制、快捷键条目、可靠退出与 Windows 任务栏集成
支持会话持久化与恢复，可关闭密钥保存
支持中英文界面与浅色、深色、跟随系统主题
设置弹层提供语言、主题、密钥策略、快捷键表与工程地址
新增 GitHub Release 自动发布工作流

Introduce CryptoBox, a codec and crypto pipeline app
Support multi-tab sessions: create, close, switch and reorder tabs with Ctrl+T/W/Tab/Shift+Tab/PageUp/PageDown shortcuts
Support an orchestrated pipeline with 20 core operators covering encoding, symmetric encryption, hashing, text processing and utilities; reversible operators expose both forward and inverse entries
Support editing any cell with bidirectional recomputation; irreversible steps split the chain into segments recomputed from anchors
Support enabling, moving and deleting steps with inline parameter editing, plus recomputing the whole pipeline from the input cell
Support per-cell display encoding (UTF-8 / Hex / Base64), copy, paste and clear
Implement platform basics: zoom, window bounds memory, UI state persistence, selection lock, shortcut reference, reliable quit and Windows taskbar integration
Support session persistence and restore, with an option to skip saving secrets
Support Chinese and English UI with light, dark and system themes
Provide a settings panel with language, theme, secret policy, shortcut reference and repository address
Add a GitHub Release workflow for automated packaging and publishing
