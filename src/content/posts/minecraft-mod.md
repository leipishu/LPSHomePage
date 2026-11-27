---
title: 写 Minecraft mod 的几点经验
date: 2026-10-08
tags: [Minecraft, Java]
summary: 版本矩阵、mixin 的边界、配置怎么放，以及为什么我很少用事件总线做核心逻辑。
---

做了几年 mod，踩过的坑大致可以归成四类。写下来给刚开始的人省点时间。

## 版本矩阵是最大的成本

一个 mod 要同时支持 Forge、NeoForge、Fabric，再乘上几个游戏版本，很快就是十几套构建。我的做法是**只维护一条主线**：

- 主分支跟着最新的稳定版走，功能都在这里开发
- 旧版本只做移植和修 bug，不接新功能
- 移植时只改映射和注册方式，业务逻辑放在版本无关的类里

这意味着抽象层要提前想清楚。我的划分是：`common`（纯逻辑）、`platform`（注册、事件、网络）、`client`（渲染、界面）。渲染相关的东西不要往 common 里塞，一定后悔。

## mixin 能不用就不用

mixin 很强，但它是对别人代码的隐式依赖。对方改一行，你的注入点就没了，而且报错信息通常很难看。

我给自己定的规矩：

1. 能用官方 API 就用官方 API，哪怕绕一点
2. 必须注入时，注入点选在最不容易变的地方，比如方法入口而不是中间某行
3. 每个 mixin 写清楚"为什么需要它"，将来能删就删

```java
@Mixin(BlockBehaviour.class)
public abstract class BlockBehaviourMixin {
    // 只在需要拦截破坏判定时启用；
    // 上游一旦提供 BlockEvent.BreakEvent 的替代品就删掉。
    @Inject(method = "onDestroyedByPlayer", at = @At("HEAD"), cancellable = true)
    private void onDestroyed(/* ... */) {
        // ...
    }
}
```

## 配置别散着放

配置项一多就会乱。我的经验是**按功能分组，并且给每一项写一句人话说明**：

```toml
[features]
  # 开启后，熔炉会在夜间自动熄灭。关掉可以省一点性能。
  nightShutdown = true

  # 每 tick 最多处理的方块数。机器多的时候调大，但别超过 512。
  tickBudget = 128
```

`tickBudget` 这种参数一定要有上限，否则总会有人在整合包里填一个 100000，然后来报卡顿。

## 事件总线只用来做通知

Forge 的事件总线很方便，但它把控制流藏起来了。核心逻辑我宁愿显式调用：

```java
// 不推荐：靠事件串起来的隐式流程
bus.post(new MachineTickEvent(machine));

// 推荐：显式调用，读代码时能跟下去
machine.tick();
machine.pushEnergy();
machine.syncIfDirty();
```

事件留给跨模块的通知——成就、声音、统计。真正的业务顺序写在代码里。

---

最后一句：**先让它能跑，再让它好看**。我见过太多把渲染管线优化到极致、但机器逻辑还有 bug 的项目。
