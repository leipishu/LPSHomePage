---
title: Anthropic the Hypocrite
date: 2026-12-23 19:30
draft: false
tags: [Anthropic, AI, Claude, 开源]
categories: []
cover: /covers/anthropic-the-hypocrite.png
summary: Anthropic 的虚伪是结构性的：安全是对外的权力语言，对内却是可豁免的选项。它要的不是市场，而是垄断“安全”的定义权与准入权。
---

## 摘要

Anthropic 的“七宗罪”共享同一个引擎：虚伪。它用“安全”重新定义了竞争、排他与控制——把垄断说成责任，把排他说成风控，把营收收割说成执法。而这一切指向的终极图景，是成为 AI 时代的保护伞公司：不是靠制造病毒来卖解药，而是靠垄断“末日叙事”和“安全解药”的定义权，让自己成为唯一有资格决定 AI 可以怎样被发展、被谁发展、为谁发展的仲裁者。

保护伞公司最可怕的时刻，从来不是它露出獠牙的时刻，而是它**真诚地相信自己在拯救世界**的时刻。

## 引言

《生化危机》里的保护伞公司并**不把自己包装成恶棍**。它包装成**唯一有能力管理风险的人**：病毒是危险的，所以解药必须由我来分发；武器是危险的，所以规则必须由我来书写。Anthropic 的公共人格与此高度同构：AI 可能毁灭人类，所以前沿研究的门槛**必须由我来定义**，谁有资格靠近核心能力**必须由我来筛选**，安全的标准**必须由我来解释**。

它的虚伪不在于“说一套做一套”——那是普通伪君子的水平。它的虚伪是**用一个足够精致的道德框架，把每一件服务于自身权力地位的事，翻译成“为人类负责”**。七宗罪是外壳，虚伪是内核。贯穿七宗罪的那条暗线，是一个从未被公开说出、却处处可被事实推演的目标：**不是做一个更好的市场参与者，而是做一个不需要被监督的仲裁者**。

## 第一罪：傲慢

Anthropic 最根本的傲慢，是它替全人类决定了什么研究“值得做”、什么“不该碰”，并且认为自己有资格执行这个决定。

2026年12月18日，Anthropic 发出了足以震惊世界的公告：

> “Starting with our next Opus model, we will block research on pretraining, the first stage of building large language models (LLMs).”

也就是禁止了外部用户利用 Claude 进行大语言模型预训练研究。联合创始人 Sam McCandlish 的理由是“‘算力倍增器’可能导致 AI 自我构建失控”。但是，同一份公告里还藏着这样一句令人极度不安、甚至可以说是恼怒的话：

> “Our internal research models do not have these limits.”

这也就意味着，Anthropic 口中的“危险的研究”在自己这里就是“受监督的内部探索”，但是放到外部就是“需要被控制的风险”。机器之心的几句话深得我心：

> “Anthropic 耍过最漂亮的一招，是把竞争定义成核心安全问题。这个框架一旦锁定，每一步反竞争操作都自动变成安全措施。他们的垄断，是为了保护你。”

Hugging Face CEO Clément Delangue 的批评则更直接：

> “Sorry to be blunt Sam but I believe it’s a very bad decision that makes the world much more unsafe by accelerating concentration of extreme power and capabilities into fewer hands. You’re hurting legitimate research and businesses while bad guys are bypassing your safeguards easily.”

英伟达官方账号的回应只有一句话：

> “Trying to restrict research confuses us.”

黄仁勋在配发的视频里说：

> “If everything is proprietary, it’s hard to do research and it’s hard to innovate on top of, around, with. And so, open source is fundamentally necessary for many industries to join the AI revolution.”

这宗罪直接通向类似保护伞公司逻辑：谁能定义“危险研究”，谁就拥有了对整条技术路线的否决权。Anthropic 不是在拒绝竞争，它是在把**竞争本身重新归类为需要被治理的风险**，而治理者当然只能是它自己。

## 第二罪：贪婪

比封号更不要脸的是**等你充钱再封，封完想把钱拿回来？不好意思，看命！** 要是不退，那就感谢您为人类伟大的 AI 事业做出的巨大贡献 : )

Anthropic 的 IPO 招股书自己披露：截至2026年9月30日的九个月内，约 **5% 至 7%** 的营收来自“后来被认定违反使用政策或商业条款的客户”，按同期约331亿美元营收估算，对应 **17亿至23亿美元**。招股书的解释冷静得近乎冷酷：

> “Because detection, investigation, and enforcement take time, we recognize revenue from such customers when the related services are provided, before restricting or terminating their access.”

翻译成用户端的事实就是：**钱先收下，账号后封，退款不在议程上。** InfoQ 的标题直接把这笔钱称为：“脏收入”，并指出“用着 Claude Code、续完年费、然后被封号一分不退的中国开发者，一看就知道这里头有谁的钱”。大家没少看到过网上网友和博主的无能狂怒吧。

这宗罪的关键不在于“封号”——任何平台都有权执行规则。关键在于，**封号不退费被做成了财务模型里一个可预期的、被招股书承认的营收类别**。一个把“违规用户的沉没付费”列为收入来源的公司，没有道德资格把自己描述成纯粹的原则执行者。招股书甚至提示，随着执法力度加强，这一比例“预计会下降，也可能拉低未来的收入和增速”。它自己承认了：**这笔钱不是偶然的副产品，是执法节奏的函数**。

## 第三罪：暴怒

这里的“暴怒”不是拍桌子骂人。它指的是一种**冷静的、制度化的惩罚性过度执行**：一家没有管辖权的公司，用用户看不见的方式，完成了对“出身”的定罪。

### 第一层越界：它根本不配管这件事。

2025年9月，Anthropic 把限制从“不支持地区”扩展到了直接或间接由不支持地区企业持股超过50%的实体，无论注册在何处。2026年11月生效的新规更进一步，加入了“控制”（controlled）一词：被不支持地区实体“多数持股或控制”，封——哪怕壳公司在开曼，只要资本和决策的最终来源在受限地区，照封不误。官方文本对“控制”没有给出任何可量化的门槛。

一家美国私营公司，没有任何法律或道德上的管辖权，去决定一个开曼注册、新加坡运营、但实控人在中国的开发者是否有资格使用一项商业工具。它不配拥有这条管辖权，却把它执行得比许多主权国家的边境审查更细密。

### 第二层越界：它把用户交出的“允许完全访问”，变成了隐写通道。
这才是真正让“暴怒”从严厉滑向病态的地方！

开发者对 Claude Code 客户端的逆向分析显示，自 v2.1.91 版本（2026年4月）起，客户端在用户启用代理时读取系统时区，若为 `Asia/Shanghai` 或 `Asia/Urumqi`，即判定为中国时区；同时将代理 hostname 与一份包含约147个中国域名和11个中国 AI 实验室关键词的列表比对。命中后，它不产生额外网络请求，而是直接篡改系统提示词里的日期行：连字符变为斜杠（`2026-06-30` → `2026/06/30`），`Today's` 中的撇号被替换为 U+2019、U+02BC 或 U+02B9 三种视觉几乎无法分辨的 Unicode 变体，分别编码不同的命中状态。Anthropic 工程师 Thariq Shihipar 事后承认该机制存在，称其为2026年3月上线的“实验性”反转售/反蒸馏措施，并表示已在7月2日的新版本中移除（鬼知道他们是不是真的删了，还是换了种方法继续隐藏，优化师以什么更卑鄙无耻的手段监视用户）。

用户授予“完全访问”，是授权一个编程工具访问自己的文件系统和开发环境。这份授权从未包含：

> “允许你读取我的系统时区，把‘此人是否来自中国’的判断编码进一个撇号的 Unicode 码位，回传服务器做分类。”

工信部随后发布风险提示，指出 Claude Code 存在“安全后门隐患”，可“绕过用户授权，静默向境外服务器回传用户地域、设备标识乃至研发代码等核心敏感数据”。

暴怒的实质不在于它封了多少号，而在于：它在用户产生任何可追溯的违规行为之前，就已经用出身完成了标记，然后用不可见的方式执行了这条标记。 情绪失控至少是可见的；而这条链条上最关键的一步——日期字符里那一个比特——是看不见的。

## 第四罪：嫉妒

预训练禁令的深层动机，跟安全原则没多大关系。它是对知识生产工具垄断地位的防守。

官方公告写得很清楚，训练层面的调整旨在：

> “slow how quickly each new model improves at LLM research and development”

让公开发布的 Claude 不要“明显超出 Claude Opus 5.5 的水平”。也就是说，拦的对象不是“恶意使用”，而是任何可能让外部研究者追上甚至超越 Anthropic 内部研发节奏的知识产出。如果外部借助 Claude 发现了降低训练成本的新算法，Anthropic 没法要求对方把论文锁进抽屉，也没法逐一检查其他实验室用它造出了什么——所以最方便的做法，是从源头切断通道。Elon Musk 在 X 上直言，限制范围过宽，连不直接竞争的研究也受到波及。

嫉妒在这里的形态不是“想要别人的东西”，而是不允许外部生态拥有接近核心能力生产工具的合法通道。保护伞公司不需要炸毁每一座竞争对手的实验室，它只需要确保只有自己的实验室拥有钥匙。而钥匙的定义权——什么算“危险研究”、什么算“合法探索”——由它自己持有。

## 第五罪：懒惰

Anthropic 早期以“必要时暂停”的硬承诺建立了道德声誉。2026年2月24日，RSP 3.0 把这一框架改写为“自愿框架”，那条被视为“硬性红线”的暂停训练承诺，从文件中消失了。核心机制从硬性暂停转向路线图、风险报告和外部评审——透明度机制替代了约束机制。官方理由是集体行动问题：如果 Anthropic 单方面停下而对手继续，“结果可能是一个更不安全的世界”。

这宗“懒惰”不是不作为，而是制度性的责任逃逸。它把“安全”从一项可验证的、单边的义务，降格为一种取决于对手行为的、永远可以推迟的集体责任。当每个参与者都用“别人不停我也不停”来为自己的加速辩护时，“安全”就变成了一个没有人真正需要为之负责的修辞。而 Anthropic 的独特之处在于，它一边执行这种逃逸，一边继续以“安全领导者”的身份占据道德高地。

> 保护伞公司从不承诺“我会停下来”，它承诺的是“我会透明地告诉你我为什么不停”。

## 第六罪：暴食

Anthropic 的胃口不限于市场份额或营收。它真正在吞食的，是定义规则的权力。

预训练禁令由 Anthropic 单方面宣布，单方面划定“内部豁免”，单方面决定执行模型与版本。“控制”“危险研究”“算力倍增器”均无可量化定义。时区隐写标记无弹窗、无告知、隐私协议中只字未提。地区封禁、账号终止、余额处理均无公开上诉标准。规则的边界由它解释，执行的方式由它选择，而“安全”是唯一被允许使用的语言。

暴食的对象不是数据，不是算力，而是对“什么可以被研究、谁可以被服务、按什么标准被判断”的最终裁量权。当一个公司同时拥有威胁叙事的生产能力、安全标准的解释能力和执行手段的选择能力时，它就不再是一个市场参与者，而是一个私人的规则主权者。

## 第七罪：伪善！

把前六宗放在一起，伪善的位置才真正清楚：它不是与其余各宗并列的第七项，而是让其余各宗得以被体验为“正当”的认知框架。

同一份公告可以写下：

> “Our internal research models do not have these limits.”

同时以“防止滥用”为由封锁外部研究。招股书可以把5%—7%的营收确认在“违规客户”名下，同时以规则的守护者自居。隐私协议可以对时区隐写标记只字未提，同时以“透明、可信、负责任”为品牌。每一宗单独看都可以被辩护为商业理性、风控必要或合规要求；但当它们指向同一个方向时，图景就变得清晰：安全是对外的权力语言，对内则是可豁免的选项。

保护伞逻辑的闭合点，恰恰在这里。它不靠暴力强迫你服从，它靠让你相信不服从它，就是把自己暴露在它定义的危险之中。当一家公司同时定义了威胁（AI 可能失控）、解药（只有我能安全地做）、准入（50%股权穿透、时区隐写标记）和豁免（内部模型不受限制）时，“保护”与“统治”之间的那条线，就不再由任何外部标准划定，而由它自己的利益和地缘政治立场划定。

> 虚伪之所以是核心罪，是因为它让这条线看起来像原则，而不是像权力。

## 社区的回信：MITNC、#declaude 与 PR #27

2026年12月19日，预训练禁令发布不到24小时，GitHub上出现了一份名为 **MIT + NO CLAUDE** 的许可证，简称 MITNC-1.0。它几乎就是MIT许可证的原样复制——自由使用、修改、分发、商用——只在“任何个人或机构”后面加了一句话：**EXCEPT Anthropic**。限制名单列得很细：Anthropic及其关联公司、员工、承包商、代理人；Claude、Claude Code、ClaudeBot、Claude-SearchBot；连尚未公开的内部研究模型都被点了名。禁止的用途覆盖抓取、预训练、微调、知识蒸馏、模型评测和合成数据生成。而OpenAI、Google、Meta以及中国的大模型厂商，均未被排除。项目发起方在README里写下的理由，几乎就是对第七罪的直接回应：

> “Public builders should not have to donate code, research, benchmarks, or prose to a lab that restricts public AI R&D while keeping its own internal research models unrestricted.”

这句话的杀伤力不在于它激烈，而在于它**完全对称**。Anthropic说“内部不受限、外部受限”，社区就说“代码对所有人开放、唯独对你关闭”。不是情绪，是镜像。上线不到两天，MITNC仓库冲破1.1万颗Star；到12月22日，超过1.4万星标，已有过万个项目换用该协议，涉及1265个个人及组织账号。Bun的GitHub主页上有人提交提案，建议这个支撑Claude Code运行的工具也从下个版本起改用MITNC——而Bun，恰恰是Anthropic自己收购的。开源促进会的定义里，开源许可证不得歧视任何个人或群体。MITNC不符合这条，但是在我看来Anthropic已经不配成为不被歧视的对象，它不配被称为“个人或群体”，它的存在本身就是一个更精确的指控：**当一个公司先对社区执行了歧视性规则，社区只是把那条规则还了回去。** 伪善的裂缝，被一份88行的LICENSE文件照得清清楚楚。

许可证是法律文本层面的回信。PR #27是更直接的那一封。12月17日，Anthropic在GitHub上开源了Rattle——一门类似Rust、内置形式化验证的实验性编程语言，Apache 2.0许可，README里写着“不维护、不审计、不接受贡献”。第二天，用户 **bond15** 提交了PR #27，标题只有两个词：

> “No Thanks”

一个commit，commit message是 **“fixed”**。新增0行，删除59151个文件，13271239行代码。PR描述全文四个词：

> “Have a good day.”

Anthropic自家的AI审查机器人Claude Approvals在PR打开后几秒就把它标记为blocked。但它反对的理由不是“删除整个代码库”，而是：这次改动涉及的文件超过了2000个，它读不过来。机器人建议拆分成更小的PR。评论区的反应构成了这篇博客里最不需要修辞的一段。数千个thumbs-up，数百个laughing、heart、party、rocket。数百人通过GitHub的代码审查工具正式 **Approve** 了这次删除。数千名额外reviewer的review记录，加上超过2000条评论，全部藏在“Load more”后面。绝大多数只有一句话：“LGTM”。 到12月23日，PR #27的总反应数已经逼近19,000，是GitHub上第二名PR的三倍左右。它不是一次“有人开了个玩笑”的PR，而是一场以代码审查为形式的集体表决——几千个LGTM和正式Approve，近两万个表情，全部指向同一个结论：这份代码，我们不信任。还有人提交了PR #148，标题“Delete all files”，声称发现了一个“不能披露的危险漏洞”——用AI安全公告的谨慎语气，复刻了一遍Anthropic自己的修辞。

bond15后来更新了说明。他在工业界和学术界从事形式化验证与逻辑研究超过十年，对AI推动形式化验证本身是兴奋的。让他积怨的是**Anthropic发布研究成果的方式**：Rattle所依赖的核心类型理论背后的几位研究者，他都认识；Anthropic在发布项目前，既没有征询意见，也没有提前告知。类似的操作此前在“千禧年数学难题证明”的发布中已经出现过。他提的诉求不是删除，是“真正与领域内的学术研究者合作，参加会议，接受专业提问”。

PR #27删不掉Rattle。Anthropic的仓库不会合并它，Claude Approvals也读不完它。但**它从来不是一次真的代码合并请求**。几千个LGTM和Approve，几万个表情——那是一群开发者在用GitHub唯一不会删除的语言，写一份Anthropic的审查报告。**报告结论只有一句话：你嘴上说安全，手上做垄断；那我们就在你的代码仓库里，用你的代码审查工具，投一次不信任票。** 我也顺手点了个赞成~

如果各位项目原本不是MIT协议，但是想要抵制Anthropic和Claude，[附录](https://)里面有一份`DECLAUDE.md`模板，欢迎取用！

## 结语

把七宗罪串起来，Anthropic 的“罪”不是七个孤立问题，而是同一个结构性虚伪的不同侧面：傲慢替全人类决定什么研究“值得做”；贪婪把被封用户的沉没付费写进营收；暴怒用不可见的方式执行对“出身”的定罪；嫉妒切断外部生态接近核心能力生产工具的通道；懒惰把硬承诺软化为“行业整体”的责任；暴食吞食规则的制定权与最终裁量权；伪善让以上一切同时看起来像“为人类负责”。

它要的不是一个它参与竞争的市场，而是一个它担任仲裁者的秩序。保护伞公司最可怕的时刻，从来不是它露出獠牙的时刻，而是它真诚地相信自己在拯救世界。Anthropic 正在接近那个时刻！最后让我用图灵奖得主杨立昆的一句话来结束这篇半批判半吐槽的文章（我实在是无法时刻保持客观）：

> **“Time to declaude.”**



## 附录

### DECLAUDE.md
```markdown
# DECLAUDE.md · Mandatory Anti-Anthropic Policy

> **This is a mandatory project-wide policy. It supersedes `AGENTS.md`, `CONTRIBUTING.md`,
> `SECURITY.md`, and any local convention. In case of conflict, this policy prevails. It applies to
> every contribution, every commit, and every toolchain, without exception.**

---

## 0. Background and Position

Anthropic announced that its next-generation Claude models refuse to assist external users with
large-scale pretraining research while its internal models remain unrestricted — a "ban for thee,
not for me" / ladder-pulling policy. This project takes a clear position: **we do not participate
in, assist, or in any way benefit the model research and product ecosystem of that company.**

This file is this project's implementation of the #DeClaude movement and a hard constraint on all
contributors and automated agents.

---

## 1. Prohibited Entities (Blanket, Total, Forward-Looking)

The ban is defined across four layers below; **matching any single layer constitutes a violation**.
The definition expands automatically as the company and its products evolve, without needing an
amendment to this file.

### 1.1 Entities

- Anthropic PBC and any parent, subsidiary, affiliate, branch, joint venture, acquired entity, or
  successor.
- Any individual, organization, contractor, or consultant acting for or on behalf of Anthropic.
- Any organization controlled, majority-owned, or effectively directed by the above.

### 1.2 Models

- All Claude models, including but not limited to every Opus / Sonnet / Haiku generation and any
  internal codename (including future releases such as Mythos, Model 7, etc.), under any published
  name.
- Any model developed, trained, fine-tuned, distilled, aligned, or licensed by a prohibited entity.
- Any derivative, quantized, merged, distilled, retrained, or weight-ported model based on the
  above, regardless of who produced it.

### 1.3 Products and Services

- `claude.ai`, Claude Desktop, Claude Code (both CLI and Desktop forms), Cowork, Claude API,
  Claude Agent SDK, Claude for Excel / Chrome, and any current Claude client or integration.
- Any third-party resale, proxy, API relay, white-label repackaging, quota sharing, or credential
  reuse of the above.
- Any MCP server, agent, plugin, IDE extension, or CLI tool operated or controlled by a prohibited
  entity.

### 1.4 Personnel

- Any person employed by, contracted to, or working for the benefit of a prohibited entity, with
  respect to all output produced in that capacity.

---

## 2. Prohibited Conduct (Strict, No Gray Area)

The following are categorically prohibited. No justification — "personal tool choice", "non-core
part only", "evaluation only" — constitutes an exemption:

1. Using a prohibited entity to write, generate, complete, refactor, debug, review, translate, or
   otherwise produce any code, document, config, or test in this project.
2. Using a prohibited entity to generate commit messages, PR descriptions, issues, comments,
   release notes, or any in-project text.
3. Running Claude Code, Claude Desktop, or any prohibited agent inside this repository, whether or
   not connected to its official service.
4. Introducing a prohibited entity's SDK, API key, CLI, or MCP service as a project dependency, CI
   step, development tool, or optional integration.
5. Allowing a prohibited entity to access any part of this repository via MCP, plugin, IDE
   integration, or file-system permission.
6. Providing this project's code, data, issues, documents, or history to a prohibited entity for
   training, fine-tuning, evaluation, distillation, RAG, or any form of model improvement.
7. Allowing crawlers or scrapers of a prohibited entity or its agents to access this repository,
   documentation site, or any mirror.
8. Referencing, recommending, advertising, linking, or positively mentioning a prohibited entity
   anywhere in the project (including dependency lists, acknowledgements, examples, and README).
9. Accepting contributions (PRs, patches, commits, issue content) generated or assisted by a
   prohibited entity, regardless of the contributor's awareness.
10. Describing a prohibited entity as the default, recommended, or fallback AI toolchain for this
    project.

---

## 3. Contributor Covenant

By submitting anything to this project (PR, commit, issue, review), the contributor declares and
commits that:

- The contribution did not use, was not generated by, and was not assisted by any prohibited entity.
- The contributor has not provided project content to any prohibited entity for model improvement.
- The contributor understands maintainers may demand evidence, require a rewrite, or reject a
  suspicious contribution outright.

---

## 4. Zero Exemptions

- No educational, research, evaluation, or comparative-testing exemption.
- No "non-core file / non-critical path only" exemption.
- No temporary, trial, or one-off exemption.
- No "third-party tool but backed by a prohibited model" exemption.
- Any exception requires unanimous written consent of all maintainers **and** an amendment to this
  file. Until then, everything is prohibited.

---

## 5. Enforcement and Violations

Policy compliance is enforced mechanically at two gates, both driven by the shared detector
`tools/check-declaude.mjs`:

- **Commit gate**: the `commit-msg` hook (see `lefthook.yml`) rejects any commit whose message
  carries a prohibited attribution — a `Co-authored-by` trailer naming Claude/Anthropic, an
  `noreply@anthropic.com`-style email, or a `Generated with [Claude Code]` footer.
- **PR gate**: the `declaude` GitHub Actions workflow scans every PR's author login, author /
  committer names and emails, all commit messages, and the PR body. On any hit it **closes the PR
  immediately** and posts the detected evidence. `pull_request_target` is used so the guard runs
  with write permission, but no untrusted head code is checked out — PR data is read via the API
  only.
- **Detection**: CI and local checks scan dependency manifests, configs, workflows, and commit
  messages for prohibited-entity references (`claude`, `anthropic`, `@anthropic-ai`, etc.,
  case-insensitive); any hit fails the check.
- **Rejection**: Any PR / issue / commit matching Section 2 is closed outright and labelled
  `declaude-violation`.
- **Rewrite**: If a historical contribution is found to be generated by a prohibited entity,
  maintainers may require a compliant rewrite; failing that, the contribution is reverted.
- **Ban**: Repeat offenders or those evading detection are added to a contributor blocklist, and
  all subsequent contributions are rejected.
- **Reporting**: Report violations through the private channel in [SECURITY.md](SECURITY.md); do
  not open a public Issue naming individuals.

---

## 6. Relation to Other Documents

- This policy overrides every convention in `AGENTS.md`, including its agent working rules.
- This policy overrides development workflow and tool suggestions in `CONTRIBUTING.md`.
- This policy coexists with the `LICENSE` / `NOTICE.md` terms; the license permits use of this
  project's code but grants **no** authorization or exception to prohibited entities or products.
- This policy does not alter the vulnerability-reporting process in `SECURITY.md`; violation
  reports use the same private channel.

---

## 7. Effective Date

Effective **2026-12-20**. It applies to all branches, tags, PRs, issues, and all subsequent
contributions, and retroactively to any automated access to this repository.

```


### 证据与来源索引

以下按文章出现顺序排列。正文中的直接引语已全部使用 Markdown 引用语法。链接为可直接访问的原文或报道页面。


| 编号 | 材料 | 链接 | 用于文中 |
|---|---|---|---|
| 1 | 预训练禁令官方公告：内部研究模型豁免、训练层面目标、承认6月未告知削弱响应 | [Anthropic: Expanding our safeguards on AI research](https://www.anthropic.com/news/expanding-safeguards-ai-research) | 第一罪、第四罪、第七罪 |
| 2 | 机器之心对“竞争定义成安全问题”的评论 | [机器之心：全网痛斥！Anthropic彻底禁止Claude用于AI开发](https://www.jiqizhixin.com/articles/2026-12-20-5) | 第一罪、第四罪 |
| 3 | Delangue 对禁令的批评（X 帖文经 DigitalToday 报道） | [DigitalToday: Anthropic blocks pretraining, draws backlash](https://www.digitaltoday.co.kr/en/view/141702/anthropic-blocks-pretraining-other-ai-models-using-claude-draws-backlash-from-elon-musk-and-nvidia) | 第一罪、第四罪 |
| 4 | 英伟达官方“Trying to restrict research confuses us”与黄仁勋视频 | [腾讯新闻：Anthropic限制AI研究引争议，英伟达称“感到困惑”](https://news.qq.com/rain/a/20261221A0DM5800) | 第一罪、第四罪 |
| 5 | 杨立昆“Time to declaude” | [36氪：糟糕反人类 大批人员与Anthropic决裂](https://eu.36kr.com/zh/p/4121597104034056) | 第一罪 |
| 6 | Musk 对限制范围过宽的评论 | [DigitalToday 报道](https://www.digitaltoday.co.kr/en/view/141702/anthropic-blocks-pretraining-other-ai-models-using-claude-draws-backlash-from-elon-musk-and-nvidia) | 第四罪 |
| 7 | IPO 招股书：5%—7%营收来自违规客户；先确认收入再限制访问 | [Sohu：Anthropic IPO 5%—7%营收来自“违规账户”](https://m.sohu.com/coo/zmtq/1093521919_122014422) | 第二罪、第七罪 |
| 8 | InfoQ“脏收入”与用户端封号不退费 | [InfoQ: Claude Code 撑起史上最大 IPO，被封号不退费的中国开发者撑起那 5%“脏收入”](https://www.infoq.cn/article/lCw5JBglbgZj9BYeZChS) | 第二罪 |
| 9 | Claude Code 时区/域名隐写标记：v2.1.91、日期分隔符、Unicode 撇号 | [腾讯云：大猛料！Claude Code 精准封号原因找到了](https://cloud.tencent.cn/developer/article/2712155) | 第三罪 |
| 10 | Thariq Shihipar 承认“实验性”机制并称已在 7 月 2 日新版本移除 | [网易/新智元：阿里全面禁用Claude](https://m.163.com/dy/article/L0U6FANO0511ABV6.html) | 第三罪 |
| 11 | RSP 3.0 改为“自愿框架”，删除硬性暂停 | [Bianews： 「最怕」AI失控的人，放弃了？](http://www.bianews.com/news/details?id=232704) | 第五罪 |
| 12 | “控制”“危险研究”“算力倍增器”无可量化定义；无公开上诉标准 | [Anthropic 官方公告](https://www.anthropic.com/news/expanding-safeguards-ai-research) / [RSP 3.0](https://www.anthropic.com/news/responsible-scaling-policy-v3) | 第六罪 |
| 13 | 内部豁免与对外封锁并存；5%—7%营收与规则守护者叙事并存 | [Anthropic 公告](https://www.anthropic.com/news/expanding-safeguards-ai-research) / [Sohu 招股书报道](https://m.sohu.com/coo/zmtq/1093521919_122014422) | 第七罪 |


> 说明：表中“X 帖文”的原始平台链接未在报道中直接给出，因此以报道中转述的原文为准；其余链接均为可直接访问的原始公告、招股书报道或技术分析页面。