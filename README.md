# CryptoBox

A local codec and crypto pipeline app for the Canbox platform.

[简体中文](./README_zh-CN.md)

## Features

- Multiple tabs, each with an independent pipeline
- Reorderable operation steps with visible intermediate results
- Edit any cell and recompute both directions when the steps are reversible
- 20 core operations covering encoding, symmetric encryption, hashing, text processing, and utilities
- Session restore through canbox-core store
- Chinese and English UI

## Pipeline Model

Each tab contains one input cell, an ordered list of steps, and one output cell per step. Reversible steps are grouped into segments. Editing any cell makes that cell the anchor of its segment; the app recomputes to the right with the configured direction and to the left with the inverse direction. A non-reversible step splits the chain, and cells outside the edited segment are marked stale until Recompute All runs.

## Operations

| Category | Operations |
| --- | --- |
| Encoding | Base64, Base64URL, Hex, URL, Unicode, HTML entity |
| Symmetric | AES (CBC, ECB, CTR, GCM), DES, 3DES |
| Hash | MD5, SHA-1, SHA-256, SHA-512, HMAC |
| Text | XOR, change case, trim whitespace, line processing, regex replace |
| Utilities | JSON format/compact, URL params parse, timestamp convert |

## Shortcuts

| Shortcut | Action |
| --- | --- |
| `Ctrl+T` | New tab |
| `Ctrl+W` | Close current tab |
| `Ctrl+Tab` | Next tab |
| `Ctrl+Shift+Tab` | Previous tab |
| `Ctrl+PageDown` | Next tab |
| `Ctrl+PageUp` | Previous tab |
| `Ctrl+Shift+PageDown` | Move current tab right |
| `Ctrl+Shift+PageUp` | Move current tab left |
| `Ctrl+K` | Open operation picker |
| `Ctrl+Enter` | Recompute all |
| `Ctrl+Shift+C` | Copy output |
| `Ctrl+,` | Open settings |
| `Ctrl+=` | Zoom in |
| `Ctrl+-` | Zoom out |
| `Ctrl+0` | Reset zoom |
| `Ctrl+Q` | Exit |

## Development

```bash
git clone https://github.com/rexlevin/cb-cryptobox.git
cd cb-cryptobox
npm install
npm run dev   # terminal 1
npm run start # terminal 2
```

The start command injects canbox-core:

```bash
electron -r ../canbox-core/injection.js . --app-id=cb-cryptobox --no-sandbox
```

## Build

```bash
npm run build
npm run dist
```

## Data Location

Session, settings, and window state are stored by canbox-core under the Canbox users data directory:

```text
{UsersBase}/Users/data/{appId}/store/
```

## License

Apache-2.0
