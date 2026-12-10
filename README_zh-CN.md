# CryptoBox

面向 Canbox 平台的本地编解码与加解密流水线工具。

[English Documentation](./README.md)

## 功能

- 多标签，每个标签拥有独立流水线
- 步骤可排序，每一步的中间结果可见
- 任意单元格可编辑；步骤可逆时双向回算
- 20 个核心算子，覆盖编码、对称加密、哈希、文本处理与实用工具
- 会话通过 canbox-core store 恢复
- 中英文界面

## 流水线模型

每个标签包含一个输入单元格、一组有序步骤，以及每一步对应的输出单元格。可逆步骤组成可逆段。编辑任意单元格时，该单元格成为所在段的锚点；向右按配置方向执行，向左按反向执行。不可逆步骤把链切成多段，编辑段以外的单元格标记为已断开，直到执行「从头重算」。

## 算子

| 分类 | 算子 |
| --- | --- |
| 编码 | Base64、Base64URL、Hex、URL、Unicode、HTML 实体 |
| 对称加密 | AES（CBC、ECB、CTR、GCM）、DES、3DES |
| 哈希 | MD5、SHA-1、SHA-256、SHA-512、HMAC |
| 文本 | XOR、大小写转换、去除空白、按行处理、正则替换 |
| 实用工具 | JSON 格式化/压缩、URL 参数解析、时间戳转换 |

## 快捷键

| 快捷键 | 功能 |
| --- | --- |
| `Ctrl+T` | 新建标签 |
| `Ctrl+W` | 关闭当前标签 |
| `Ctrl+Tab` | 下一个标签 |
| `Ctrl+Shift+Tab` | 上一个标签 |
| `Ctrl+PageDown` | 下一个标签 |
| `Ctrl+PageUp` | 上一个标签 |
| `Ctrl+Shift+PageDown` | 当前标签后移 |
| `Ctrl+Shift+PageUp` | 当前标签前移 |
| `Ctrl+K` | 打开算子选择器 |
| `Ctrl+Enter` | 从头重算 |
| `Ctrl+Shift+C` | 复制输出 |
| `Ctrl+,` | 打开设置 |
| `Ctrl+=` | 放大界面 |
| `Ctrl+-` | 缩小界面 |
| `Ctrl+0` | 重置缩放 |
| `Ctrl+Q` | 退出 |

## 开发

```bash
git clone https://github.com/rexlevin/cb-cryptobox.git
cd cb-cryptobox
npm install
npm run dev   # terminal 1
npm run start # terminal 2
```

启动命令注入 canbox-core：

```bash
electron -r ../canbox-core/injection.js . --app-id=cb-cryptobox --no-sandbox
```

## 构建

```bash
npm run build
npm run dist
```

## 数据位置

会话、设置、窗口状态由 canbox-core 存储在 Canbox 用户数据目录：

```text
{UsersBase}/Users/data/{appId}/store/
```

## 许可证

Apache-2.0
