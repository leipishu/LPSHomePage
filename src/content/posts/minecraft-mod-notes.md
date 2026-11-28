---
title: 写Minecraft模组的几点经验
date: 2026-11-27
tags: [Minecraft, Java]
cover: /covers/minecraft-mod-notes.jpg
summary: 6 个版本 × 2 个加载器，难的不是写功能，而是版本差、加载器差和编译期看不见的错误。
---

## 一、先把「一格」定义清楚

多人协作的 mod 项目，最先崩掉的往往不是代码，是「你说的是哪个构建」。同一个仓库里同时有 1.20.1、1.21.1、1.21.11、26.1、26.2、26.3 六个版本，每个版本又有 Fabric 和 NeoForge 两份，一共 12 个可编译产物。这 12 份如果只是「12 个文件夹」，三个月后没人说得清哪份是哪份。

我的做法是把 **cell = 一个 MC 版本 × 一个加载器 = 一个 Gradle 子项目**，cell 名就是目录名，也是任务前缀：

```bash
./gradlew :1.21.1-fabric:compileJava :1.21.1-fabric:compileClientJava
./gradlew buildAll          # 全部 cell
```

`settings.gradle` 里把子项目压平一级，否则任务路径会变成 `:versions:1.21.1-fabric:runClient`：

```groovy
include '1.21.1-fabric'
project(':1.21.1-fabric').projectDir = file('versions/1.21.1-fabric')
```

**加载器这一维必须落在 project 边界上，这不是风格问题。** Loom 和 ModDevGradle 都要接管 minecraft 依赖、run 任务和 remap 流水线，一个 project 只能应用其中一个，塞进同一个 project 就是让两个插件互相覆盖。版本这一维反而不能落在 project 边界上——12 个 project 各存一份源码，改一行要改十二遍。

版本号也不要全塞进 `gradle.properties`。那里的键名全局唯一，第二个 MC 版本出现时 `minecraft_version` 只能有一个值，另一个就得叫 `minecraft2`，而填错的表现是「编译通过了，但类属于另一个版本」——构建期不报错。我改成按 MC 版本分文件：

```
gradle/catalogs/1.21.1.toml     # minecraft / fabricApi / neoforge
gradle/catalogs/26.1.toml       # 键名完全一样
gradle/libs.versions.toml       # 跨版本共享：loader、Loom、MDG、插件坐标
```

文件之间键名一样，区分靠 catalog 名（`1.21.1-fabric` → `v1_21_1`），catalog 名由 cell 名派生，所以 cell 的 `build.gradle` 里看不到版本号，复制一格不会漏改。

另外两个容易忽略的点：`splitEnvironmentSourceSets()` 必须先于 `sourceSets` 块调用（`client` 源集是它创建的）；Loom 的 `runDir` 只接受**相对 projectDir 的字符串**，传 `File` 报 `no method runDir(File)`，传绝对路径会被拼成 `versions/<cell>/D:\...`。

---

## 二、版本差异不进业务代码

共享源码只能写一个版本的 API。1.21.9 那次大改名（`ResourceLocation` → `Identifier`、访问器去掉 `get` 前缀、若干类换包）之后，同一份源码在 1.21.11 上直接编译有 298 个错误。如果每个版本维护一份源码，那就是 6 份会各自漂移的代码。

我用的是生成树：cell 编译的不是 `src/`，而是 `versions/<cell>/gen-src/`。生成器把 `src/` 复制过去，途中做两件事——按表改名、按条件剔除分支。

```java
//? if >=1.21.11 {
player.teleportTo(level, x, y, z, Set.of(), yaw, pitch, false);
//?} else {
player.teleportTo(level, x, y, z, yaw, pitch);
//?}
```

语法照抄 Stonecutter，但实现只有两百来行 Python，不要求把构建脚本改成 Kotlin DSL。三档以上版本需要区间条件和 `elif`，否则只能嵌套 `if`，档数越多缩进越深：

```java
//? if >=1.21.11 <26.1 {
    // 只有 1.21.11
//?} elif >=26.1 {
    // 26.1 及以后
//?} else {
    // 1.21.1 及以前
//?}
```

代价要算清楚。移植 1.21.11 时统计过：`src/` 170 个文件里，两个版本的生成树有 **109 个文件逐字节相同**，有差异的 61 个文件合计 783 行改动，约 2.3%。所以这个方案省的不是移植本身，它把成本压到了「几十个文件、几百行」，并且这些差异全都留在 `compat/` 和 `platform/` 层——业务代码里 `//?` 只占 95 行。

所以有一条硬规则：**条件块只用来表达 API 差异**。`session/`、`rules/` 里出现 `//?`，先补一层 compat 静态方法，把条件收进一个文件。

改名表是 TSV，`old<TAB>new`，整词替换。三个坑：

1. **字符串字面量也会被替换**，这是好事也是陷阱。Mixin 的 `@Inject(method = "getServer")` 里方法名是字符串，不跟着改就绑不上；但整句规则（比如 `void render(GuiGraphics`）会把项目自己的同名接口一起命中。加整句规则前先 grep 一遍自家接口。
2. **带包路径的行要排在上面**。生成器按长度降序处理，先修 `import` 的包，再由短行修简单名。
3. **斜杠形式要同时生成**。`@At(target = "Lnet/minecraft/...")` 用斜杠，表里是点号，不补一份斜杠形式就是「编译过、运行时不匹配」。

还有一类东西改名表解决不了：**形状变了，不是名字变了**。26.1 的 `dimension_type/arena.json` 是完全不同的 schema（`natural` → `has_fixed_time`、`effects` → `skybox`、新增必填 `has_ender_dragon_fight`），而 JSON 里写不了 `//?`——注释一进去就不是合法 JSON。所以生成器支持**覆盖目录**：`scripts/port/26.1/` 下的文件在改名之后原样铺到生成树，路径相对生成树根。

---

## 三、Mixin 的错误编译期看不见

Mixin 最坑的地方是它的目标全写在字符串里。方法没了、签名变了、名字被拆成两个重载，编译器一律不吭声，等到运行时才以 `Critical injection failure` 崩掉，或者在更糟的情况下——注入成功了，但注入到了错误的地方。

我给自己的项目写了一个静态核对器（`MixinTargetCheck`），用 `javap` 读真实类路径下的目标类，逐条核对 `method =`、`@At(target =)`、`@Shadow`、`@Accessor`/`@Invoker`。它现在有一千多行，比不少功能模块都长，而第一次做 Mojmap 全量改名时它就抓到了三处编译器完全看不见的问题。Mixin 和版本适配里最容易漏的五类问题，没有一类是编译器能抓的：

**名字还在，签名变了。** 1.21.11 把 `LivingEntity.hurt(DamageSource, float)` 改成 `hurtServer(ServerLevel, DamageSource, float)`，`amount` 从槽位 2 挪到槽位 3。`ServerPlayer.drop(boolean) -> boolean` 变成 `-> void`。描述符里的返回类型必须参与比对，`drop(Z)Z` 这条就是靠它抓到的。

**方法被拆成重载，只写名字会绑到错的那个。** NeoForge 26.2 把 `Player.doSweepAttack` 拆成「4 参委派 + 5 参干活」，`method = "doSweepAttack"` 只认第一个同名方法，里面没有可注入的调用点，报 `Scanned 0 target(s)`，服务端在 Bootstrap 阶段就崩。修法是 `method = "doSweepAttack*"`，尾部星号匹配所有同前缀重载。但像 `AvatarRenderer.getArmPose` 那样两个重载都得看的情况，必须写完整描述符，否则 Mixin 绑到两参那个，APPLY 阶段直接崩。

**调用点被加载器 patch 掉了。** NeoForge 把 `ItemRenderer.render` 里的 `model.getTransforms().getTransform(ctx).apply(...)` 换成了 `ClientHooks.handleCameraTransforms(...)`。类和方法都还在，只是调用点搬走了，核对器也抓不到。判据只有一条：**同一 MC 版本两个加载器行为不一致时，先 `javap -p` 对比 patched jar 和 deobf jar 的方法表，别猜。**

**字段名漏改，运行期恒为 null。** Mojmap 里 `Explosion` 的字段叫 `level`，我的改名脚本把类型改了、字段名没改，`@Shadow private Level world;` 绑不上字段，编译期只打一行警告。结果是「禁止爆炸物」这条规则从改名那天起就是坏的，而界面审计不会引爆 TNT，所以一路绿灯。核对器补上 `@Shadow` 字段核对之后才暴露。

**名字和类型都没变，值变了。** 26.3 换成 SDL 输入之后，`InputConstants.MOUSE_BUTTON_LEFT` 的值从 0 变成 1（左 1、中 2、右 3）。界面里 21 处 `button == 0` 全部落空，症状是**所有按钮点了没反应，键盘却正常**。编译通过，`check-logic.sh` 全绿，因为没有任何东西是「错」的——只是常量换了含义。修法不是在 21 处改成 1，而是新建一层 `PvInput.LEFT / RIGHT / MIDDLE`，界面代码里不再出现鼠标按钮字面量。

核对器本身也会错，得让它能自证：故意把字段名改回旧名，确认它报「在 Explosion 上不存在（改名时漏了？）」；故意写一个不存在的重载，确认它报「写完整描述符」。**一个不会报警的检查器等于没有。**

`MixinTargetCheck` 有两条实现细节值得抄：

- `method =` 必须 **declared-only** 查。沿父类链找会被 `Entity.hurt` 兜住 `LivingEntity.hurt` 的查询，漏报。但 `@At(target =)` 要沿继承链，因为 javac 记的是静态类型。
- `@Inject` 的处理器参数按 Mixin 规则与目标方法做**前缀比对**。处理器带 `@Local`/`@Share` 或类型解析不出来时跳过——宁可漏也不误报，误报会让人开始忽略它。

还有一个结构性技巧：**同名不同实现**。NeoForge patch 掉 `ItemRenderer` 的调用点之后，两个加载器需要不同的注入点。做法是写两个同名 `ItemRendererMixin`，一个在 `src/client-fabric`、一个在 `src/client-neoforge`，各自只保留「在哪个调用点拦」，数字和判据提到共享的普通类里。每个构建只看得见其中一个，mixin 配置仍然只有一条，比拆两份配置文件省事。

---

## 四、数值不要凭记忆

做「经典 1.8 战斗」时，我按记忆写过三版数值，三版都错：

| 我记的 | 实际（MCP-919 1.8.9 源码） |
| --- | --- |
| 格挡减伤 0.5 倍 | `(1 + amount) * 0.5`，减半再 +0.5，且在护甲之前 |
| 格挡移速系数 0.3 | 0.2 |
| 格挡减免击退 | 1.8 格挡完全不减击退 |

第三条尤其典型：全库 `isBlocking` 只在 `damageEntity` 里出现，`knockBack` 用的是固定 0.4 强度，攻击侧的冲刺击退没有 blocking 判定。而我当时已经写了 `takeKnockback` 钩子，等于凭空造了一个 1.8 没有的机制。

做法很土但有效：反编译目标版本，建一张数值对照表（护甲线性 `(25-armor)/25`、抗性、保护、暴击 1.5×、受击冷却 20 tick 的半窗增量规则），每实现一层就回表核一遍。这张表后来成了整个战斗层的验收依据，也是唯一能回答「为什么手感不对」的东西。

顺带一条：**属性覆盖做不了公式。** 无冷却可以用攻速属性近似，但护甲减伤曲线、暴击条件、禁横扫、击退向量、武器伤害表都必须接管伤害结算管线。想清楚这一点，才不会在「改个 attribute 就行」上浪费两天。

---

## 五、存档是合并语义，不是覆盖语义

这条坑了一个多月：规则里把最大生命设成 40，打完一场回主世界，玩家永久两行血。每次恢复都「成功」，`verified=true`，血条纹丝不动。

根因有两层，第二层让它隐身：

1. 原版 `AttributeMap.save()` **只写被改动过的属性**。停在默认值的属性根本不落盘。首个 40 血会话的快照里 `attributes` 只有 4 条，`max_health` 不在其中。而 `player.load()` 是**合并**不是重置——快照没提的属性，保持 arena 写进去的 40。
2. 快照指纹的键名写错了。`DIGEST_KEYS` 里写的是 `"Attributes"`，1.20.5 起真实键名是小写 `attributes`；同一张表里 `"exhaustion"` 也错，真实键名是 `foodExhaustionLevel`。指纹从来没算过这两项，`verify()` 等于瞎的。

修法是把「服务器正常是多少」显式存下来：capture 时读 `MAX_HEALTH` / `KNOCKBACK_RESISTANCE` 的基值写进快照（格式版本 +1），restore 在 `load()` 之后显式写回；读旧格式时回退到 `DefaultAttributes.getSupplier(PLAYER)`，而不是硬编码 20。

指纹也要跟着改：属性进指纹之后，需要把「等于默认值且无 modifier」的条目抹掉并排序，否则 restore 自己造成的差异会误报。

同一个「顺序」问题还有第二处，和游戏模式有关。跨维度传送的 spawn info 带游戏模式，`PvNbt.load` 里的 `playerGameType` 又会被 vanilla 静默套用（`changeGameModeForPlayer` 不发包）。所以「load 之后再 `setGameMode`」在两边已经一致时是空操作，客户端会停在传送时的模式上。正确顺序是：**先写模式 → 传送 → load → 末尾防御性补写一次**。任何「临时换模式再还原」的改动都要按这个顺序想一遍。

还有一条语义陷阱：「死亡」在 1.21.1 同时是 `!isAlive()` 和 `isRemoved()`——玩家死亡时实体就被 discard，`isRemoved()` 为 true，但 `PlayerList` 里的条目还在，`getPlayer(uuid)` 仍然返回那具尸体。判断顺序必须是先 `!isAlive()` 再 `isRemoved()`，否则所有死亡都会被归进「实体正在被换掉」的短宽限。列表里有没有这个人（`online()`）和这个人站不站着（`isAlive()`）是两个问题，混用会让胜负判定、掉线判负、HUD 推送在死亡那几秒集体失准。

---

## 六、地形、实体与「基线」

场地要能反复复原，第一反应是「开打前存一份基准快照」。我的做法是不存——因为维度生成器固定为「基岩 y=0 / 石头 y=1..2 / 空气以上」，`baseline(x,y,z)` 是个纯函数。地形保护、局末复原、「这块是地图还是玩家放的」三件事共用同一个判断，省掉一个存储对象和它的一致性设计。

记录的是**偏差集合**，不是变更历史：只记「当前与基线不同的坐标」。反复挖填同一格不会让集合膨胀。

记录点挂在 `World.setBlockState`，不挂玩家事件。爆炸、活塞、流体、火焰都不经过玩家事件，而 `setBlockState` 是所有路径的唯一漏斗。注意 `ServerWorld` 并不覆写 `setBlockState`，`javap -p ServerWorld | grep setBlockState` 是空的，别据此判断方法不存在。

三个后续教训：

**清方块 ≠ 清世界。** 大厅换模板之后，玩家每次进去都在脚下捡到东西。查下来是上一版大厅的灯笼弹掉的 `ItemEntity` 一直躺在存档里，新岛又贴在同一个位置。任何「重贴」逻辑都要顺手清实体，并且要清两次：贴之前一次，进人之前再一次。

**换模板尺寸要按固定体积清理。** 原来的 `Lobby.clear()` 只清新模板的盒子，模板一缩（53→44 宽），旧岛的底部岩石就留在新岛下面。改成固定体积（中心 ±32、岛面下 20），`contains()` 用同一个体积。

**方块比较别用 BlockState 身份。** 火焰的 `age` 每 tick 自增，按状态对象比较会让「一局无人动方块」也记 `ARENA_REVERTED blocks=2050`。改成按 `getBlock()` 比较之后，同一局是 `blocks=0`。代价是同种方块换朝向不再记录，纯外观差异，可以接受。

---

## 七、自绘 GUI：画布比你想的小

自绘界面第一个要记住的数字：1280×720 的窗口在 GUI scale 3 下，**逻辑画布只有 426×240**。规则面板实际是 406×220，内容区 128px 高。按「大屏」定的尺寸（头部 52、行高 28、按钮 24）在这个画布里必然溢出。

下面几条都是在这个尺寸下踩出来的，和具体项目无关：

**圆角矩形要按行切分，不是按列。** 我第一版按列切：中段是 `[x+r, x+w-r)` 的整列高度长条，圆角行只画左右两段，于是圆角之间的 `h-2r` 行里，左右各 r 像素从来没被画过，露出底下的深色面板——所有按钮和滚动条左右各一道黑条。窄形状（2px 标识、6px 滚动条）中段宽度为 0，整个形状只剩两个圆角端点。正确做法是按行切：直角带只占 `[r, h-r)` 但占满整行宽度，剩下 2r 行交给边缘光栅化。判定标准是「逐行检查并集覆盖整行」，洞 = 0、重绘 = 0。半透明铺底重绘会叠加成两倍浓度，表现为有色标签上下各多一条更深的横条。

**`drawItem` 在 z=150 的深度测试层，遮罩盖不住它。** 弹窗打开时物品图标浮在上面，第一反应是「在 render 开头冲刷一下绘制缓冲」，无效。GUI 填充在 z=0 且 `disableDepthTest()`，物品图标在 z=150 且开着深度测试；深度测试决定的是几何距离，不是绘制顺序。**遮罩盖不住的东西，只能不画**——加一个静态开关，`overlay != null` 时根控件不提交图标。

**`enableScissor` 不校验矩形。** 宽度算成负数会反转矩形，裁剪失效，表现是「文本压到旁边那一列」。列宽一律用「比例 + 上下限」，不要写死像素。

**遍历控件列表时改列表会崩。** 按钮的动作在 `mouseReleased` 里执行，而「添加队伍」的回调会重建布局（`roots.remove/add`）。`ConcurrentModificationException`，两个客户端在同一鼠标释放事件里一起挂。所有鼠标处理器都在 `snapshot()` 上遍历。子控件做了快照不等于父控件不用做，回调本来就是往上冒的。

**条件页面的容器要在数据到达时重建。** 主页的管理页要开两次才出现：标签条在 `init()` 里按 `visiblePages()` 搭，而「有没有管理页」取决于服务器推来的第一份状态包。快照到达时只重建了页面内容，没重建标签条。更隐蔽的是标签条 5 项、页面 6 项时的下标错位——点「设置」打开的是管理页。遮挡审计发现不了这一类，它按布局走，不模拟数据到达的先后。

---

## 八、让脚本替你记住约定

约定写在文档里会被忘记，写成脚本才会被执行。这个项目最后有七个检查，全部返回 0/1/2，CI 只看非 0。

```bash
python scripts/check-boundary.py        # main/client 不许 import 加载器 API
python scripts/check-lang.py            # 中英键集一致、%s 数量一致、无死键
python scripts/check-content.py --all   # 配装清单在哪些版本成立
python scripts/check-rules.py --docs    # 文档与代码的规则条数、读取点
python scripts/check-comments.py        # 注释规范（行数、ASCII、宽度）
python scripts/check-run-configs.py     # .run/ 矩阵完整性
bash scripts/check-logic.sh             # 编译 + 跑三个 *Check.java + mixin 目标核对
```

`check-boundary.py` 值得单独说。它守的是一条判据：**这段代码要 import `net.fabricmc` / `net.neoforged` 吗？要 → `src/*-fabric`；不要 → 不带后缀那层。** 这条判据决定移植一格的代价，所以用脚本守，不用人守。第一次跑出来的数字是 main 干净、client 42 处 / 20 文件，那就是当时客户端的移植工作量。

`check-logic.sh` 要跑两遍，第二遍用 NeoForge 的 `clientLegacyClasspath.txt`。两个加载器的 patched jar 方法表不一样，只核一遍等于只核一半。注意那个类路径文件是 CRLF，不 `tr -d '\r'` 的话每个 mixin 都报找不到类。

写检查脚本有两条纪律：

**反向验证。** 每个检查器都要故意制造一次错误，确认它真的报。`check-lang.py` 我制造过四类：键集差、`%s` 数量差、引用不存在的键、实参个数不符，四类全部命中才算通过。

**不要拿自己的输出当参照。** 场地转换脚本的第一版校验器拿自己生成的 `.nbt` 当参照，80/80 通过，两边错得一样。换成第三方实现（litemapy / anvil-parser2）之后立刻暴露出位打包错误：原版区块是「每 long 装 floor(64/bits) 个」，Litematic 是连续比特流，值可以跨 long。**拿自己的输出当参照的测试等于没测。**

CI 挂在 GitHub Actions 上，三个 job：静态检查（6 个 Python 脚本 + 5 个版本跑生成器）、逻辑检查（matrix 5 版本，每 job 编两个加载器再跑 `check-logic.sh`）、产物（每周定时跑 `buildAll`）。界面遮挡审计需要真实 GL，不进托管 runner。

Linux 上要改的地方，抄一遍省事：`gradlew` 在 git 里要 100755；classpath 分隔符 `;` / `:` 要按 `uname` 判；`org.gradle.java.home` 是 Windows 绝对路径，CI 里用 `sed` 覆盖；NeoForge 格只有一个 sourceSet `main`，没有 `compileClientJava` 这个任务。

---

## 九、开发环境本身就是 bug 源

联调脚本看起来是外围工具，实际上它是「测的是不是你以为的那份代码」的唯一保证。这部分踩的坑比业务代码还多。

**等 `Done (` 不够。** 服务端打印 `Done (1.09s)` 时场地还没铺完——模组在服务端线程上贴 6 张图，冷缓存 32 秒，紧接着 `Can't keep up ... 199 ticks behind`。这期间连进去的客户端会一直停在 `Connecting to server`。脚本要等日志里的 `Arena gallery ready`，再加 3 秒让 tick 积压排空。也不要用「端口通了」当判据，Minecraft 在初始化早期就 bind 端口。

**后台进程的 stdin 是 `/dev/null`，Minecraft 读到 EOF 会立刻关服。** 用 `mkfifo` 加 `exec 3<>` 挂一个永不 EOF 的管道：

```bash
[ -p "$FIFO" ] || mkfifo "$FIFO"
exec 3<> "$FIFO"          # 读写方式打开，避免 EOF
```

那个 FIFO **用完不要删**。本机的 `rm` 被替换成「移到回收站」，回收站不认 FIFO，删除失败，残留文件会让下一次 `mkfifo` 报「文件已存在」，脚本第二次就跑不起来。改成复用。

**别指望往 FIFO 里写 `stop` 能关服。** Windows 上 Gradle 不把 stdin 转给 JavaExec，实测无效。兜底是按端口 `taskkill`，顺带解决「gradlew 被杀后 JavaExec 的 JVM 变孤儿占着 25565」——不清理的话下次启动会误判成服务端还活着。复用 25565 上已有服务端之前先比对 `versions/<cell>/build/devlogs/.server-cell`，两个加载器协议一样、mod id 一样，连错了照样能进服，测的人却以为在测刚编的那一格。

**系统代理会让构建卡死而不是报错。** NeoFormRuntime 会读 `http_proxy`，本机那个代理对 `piston-meta.mojang.com` 只挂不回，症状是 `downloadAssets` 打印一行然后 CPU 归零，没有任何错误：

```bash
env -u http_proxy -u https_proxy -u HTTP_PROXY -u HTTPS_PROXY ./gradlew :26.1-neoforge:runServer
```

**ModDevGradle 会自动往 repositories 塞两个 `maven.neoforged.net` 仓库**，那个域名在本机不通，Gradle 的失败方式是「换下一个 CDN 节点再等一次」，所以症状同样是卡死。`exclusiveContent` 解决的是「问哪个仓库」，拦不住这个。唯一有效做法是把 `repositories.clear()` 放在 `repositories { }` **之前**再重建。

界面自动化也有几个必须知道的：

- `CopyFromScreen` 在窗口被遮挡或失焦时**静默返回桌面壁纸**，看起来像模组卡死。改用 `PrintWindow(hwnd, hdc, PW_RENDERFULLCONTENT)`。
- 点击要用**客户区比例**，不能用绝对像素。窗口最大化/还原之后绝对坐标会点到别处，失败表现是「模组忽略了点击」，和真实 bug 极难区分。
- ModDevGradle 把程序参数写进 `clientRunProgramArgs.txt` 用 `@argfile` 传，命令行里根本没有 `--username`，按用户名匹配进程永远找不到 NeoForge 客户端。要展开 `@*.txt` 再匹配。
- `.ps1` 必须全 ASCII。加一行中文注释会报**下一个 `}` 处的语法错误**，位置差十几行。没有 BOM 时 PowerShell 5.1 按 ANSI 代码页读文件。
- 最小化的窗口 `GetClientRect` 返回 0，`ShowWindow(SW_RESTORE)` 会让 GLFW 客户端原生崩溃（0xC0000409，没有 Java 崩溃报告）。测试脚本只做激活和截图，绝不碰窗口几何。

IDEA 的运行配置也有一个会浪费一整晚的坑：`.run/` 里 Shell Script 型配置的字段格式在 2024.2 之后换过，旧的 `INDEPENDENT_SCRIPT_PATH` / `PARENT_ENVS` 被**静默忽略**，而 `EXECUTE_IN_TERMINAL` 的缺省值是 `true`——IDEA 会把整条命令丢进 Terminal，按 POSIX 习惯拼成 `CELL=xxx "bash.exe" script.sh`，Windows 默认 shell 当场报错。解释器路径写得再对也没用。查字段的办法：

```bash
unzip -oq "$IDEA/plugins/sh/lib/sh.jar" -d /tmp/shjar
javap -p -c -classpath /tmp/shjar com.intellij.sh.run.ShRunConfiguration | grep 'String SCRIPT'
```

改完要重启 IDEA，配置对象有内存缓存。同理，IDEA 开着的时候改 `.idea/workspace.xml` 是无效的，它退出时会用内存状态整份写回。

---

## 十、几条工程纪律

**先写日志，后改状态。** 每个会话状态迁移、每次配装应用、每条拒绝路径都写一行 journal。不是为了调试方便，是因为「客户端没发」和「服务端丢了」在事后只能靠日志区分。我在这上面浪费过一整天：配装明明保存了，下一局发的还是旧的，直到把 `LOADOUT_SAVED` 和 `LOADOUT_APPLIED` 的 digest 摆在一起，才看出中间 0.7 秒有一次名册重建把它覆盖了。

**失败也要留证据。** 拒绝路径原来只在聊天栏说一句，日志里什么都没有，于是「他到底提交没提交」永远查不清。现在每条拒绝都写 `LOADOUT_REJECTED` 带原因和阶段。

**恢复逻辑要与事件顺序无关。** 玩家的 `JOIN` 事件早于他被注册进 `PlayerManager`，`getPlayer(uuid)` 必返回 null。任何「登录时恢复」都不要写在事件回调里，改成 tick 里排空一个待办队列：先摘除再尝试，失败不重排。

**一个状态有两套口径时，两边都要改。** 「还在不在对局里」有两套判断：`sessionByPlayer`（按键、伤害、死亡、掉线）和 `session.participants`（每 tick 的场地逻辑：出界扫描、HUD 广播、局间停放）。加任何「退出」状态时只改一边，人会回主世界后被判出界再杀一次，屏幕上还留着对局条。

**删东西的成本不在删的那一行。** 删一条规则要动 17 个文件：规则表、getter、读取点、载荷 record 组件、编解码那一行、客户端镜像字段、mixin、两个 mixin 配置、两个语言文件的 label 和 hint、中英两份规则文档（分组表行数、小标题、条目、id 汇总表、读取点小节）、CHANGELOG。真实成本在**会变成假话的注释和玩家可见提示**——删完必须 grep 一遍字符串。我做过一次清单，下次照抄。

**先量，再优化；量完可能该撤回。** 有一次滚动卡顿，我按直觉改了绘制批次，反而更慢。后来量了帧时间才发现瓶颈在每帧重建控件列表。也有反过来的情况：优化做完了，实测收益在噪声里，那就撤回，不要留在代码里当装饰。

**排查看时间戳。** 用户报的现象很可能来自旧字节码。`build/classes` 里那个 `.class` 是 21:39 编的，而关键提交在 21:53——一比就知道，比反复猜代码便宜得多。

**归档不追改。** 被推翻的判断原样留在 `docs/archive/`，每篇加一行「历史存档 · 非规范」。删掉错误判断等于删掉「为什么不能那么做」，而下一个人会再踩一次。

---

## 如果只做三件事

1. **把版本 × 加载器定义成构建单元**，版本号按 MC 版本分文件，任务路径带 cell 前缀。这一步做对，后面 12 份产物才管得住。
2. **给 Mixin 写静态核对器**，declared-only 查方法、比对描述符和返回类型、按前缀比对处理器参数，并且让它能自证。Mixin 的错误编译期不会报，只能自己造一双眼睛。
3. **把约定写成退出码**。边界、语言键、规则读取点、运行配置矩阵、注释规范，每条都能被脚本判定，才不会被下一个改动悄悄破坏。

剩下的都是耐心活：数值一条条核，存档字段一个个对，脚本一个个反向验证。这个项目现在有 4 万多行源码、12 个构建单元、35 条可配置规则、33 个自定义 payload，真正难的部分从来不是写出功能，而是让它在第 12 个格子里还是同一个东西。
