---
title: 用 Rust 写一个每天都会用的命令行工具
date: 2026-11-20
tags: [Rust, 工具]
summary: 一个两百行的批量重命名工具，说清楚参数解析、dry-run、冲突检测和错误处理这几件事。
---

我经常要整理一堆截图和录屏，文件名是 `Screenshot 2026-11-20 at 14.32.11.png` 这种。手改太慢，图形工具又太重，于是写了个命令行小工具，叫 `rn`。

## 先定接口，再写实现

命令行工具的第一版应该只做一件事，接口要短到能背下来：

```
rn <pattern> <replacement> [--dry] [--recursive]
```

`--dry` 是必须的。批量改名的工具如果第一次运行就把文件改乱了，没人会再用第二次。

## 参数解析用 clap

```rust
use clap::Parser;

#[derive(Parser)]
#[command(version, about = "批量重命名，支持正则")]
struct Args {
    /// 正则表达式
    pattern: String,
    /// 替换模板，支持 $1 $2
    replacement: String,
    /// 只打印，不改动
    #[arg(short, long)]
    dry: bool,
    /// 递归子目录
    #[arg(short, long)]
    recursive: bool,
}
```

派生宏把帮助信息、版本号、错误提示都生成了。自己手写 `std::env::args()` 看着简单，实际上你会花两天时间补齐 `-h`、`--help`、缺参数时的提示。

## 冲突检测是最容易漏的一步

改名之前先算一遍目标文件名，检查两件事：**目标是否已存在**，以及**两个源文件是否映射到同一个目标**。

```rust
let mut planned = Vec::new();
let mut seen = HashSet::new();

for path in files {
    let name = path.file_name().unwrap().to_string_lossy();
    let next = re.replace(&name, args.replacement.as_str()).to_string();
    if next == name {
        continue;
    }
    if !seen.insert(next.clone()) {
        anyhow::bail!("两个文件会变成同一个名字：{next}");
    }
    if path.with_file_name(&next).exists() {
        anyhow::bail!("目标已存在：{next}");
    }
    planned.push((path, next));
}
```

宁可整批失败，也不要做一半。批量操作最难收拾的就是"改了一半"。

## 错误用 anyhow，库用 thiserror

- 命令行工具：`anyhow::Result`，错误信息直接给人看，带上下文。
- 给别人用的库：`thiserror` 定义具体错误类型，调用方可以 `match`。

混用会很别扭。我之前在一个工具里用 `thiserror` 定义了十几种错误，结果上层全在 `map_err(|e| anyhow!(e))`，纯属自找麻烦。

## 一次典型的运行

```
$ rn 'Screenshot (\d{4})-(\d{2})-(\d{2}) at ([\d.]+)' 'shot-$1$2$3-$4' --dry
Screenshot 2026-11-20 at 14.32.11.png  ->  shot-20261120-14.32.11.png
Screenshot 2026-11-21 at 09.05.40.png  ->  shot-20261121-09.05.40.png
2 files, dry run
```

确认没问题，去掉 `--dry` 再跑一次。

---

整个工具两百行左右，编译产物 1.2 MB。它没有配置文件，也没有子命令——**能用一个参数解决的问题，不要加第二个**。
