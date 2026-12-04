<div align="center">

# MakeMeClick

**再难的概念，也用动画讲到你恍然大悟。**

让 Claude 解释一个难懂的东西，答案就直接在聊天里播放：一段可以播放、暂停、动手摆弄的分步动画讲解。它会找出大家卡在哪里，把数学算对，再讲清楚为什么；当概念真的是三维的，就用 3D 呈现。同样适用于 Claude Code、Codex 和 Cursor。

[**添加到 Claude**](#install) · `npx skills add ShinyJay2/make-me-click`

[English](README.md) · [한국어](README.ko.md) · [日本語](README.ja.md)

<img src="https://github.com/ShinyJay2/make-me-click/releases/download/media/claude-demo.gif" alt="A real Claude.ai session: asked why a too-big learning rate blows up training, Claude uses the skill and the explanation plays as an interactive figure right inside the chat message" width="880">

<sub>一次真实的 Claude.ai 会话（回答花了几分钟，这里展示的是结果）。Claude 调用了这个技能，生成并检查了图，讲解直接在聊天消息里播放：没有侧边栏，也没有新标签页。</sub>

</div>

## 边学边用

你在读论文、调 bug，或者和智能体一起学习，突然有个地方想不通。直接问：

```
make me click: why does softmax stop us from reordering attention?
make me click on this function. what does the event loop do with it?
explain consistent hashing with make-me-click
make me click: 为什么 softmax 让注意力的计算顺序没法交换？
```

智能体会弄清楚你到底哪里困惑，核对数学，然后生成讲解：问题就是标题，答案只用一句话，下面是展示"为什么"的动画。每段动画会自动播放，每次只变化一处，每一步都有说明文字。你可以暂停、逐步前进，或者调整那个关键参数，看着一切跟着变化。屏幕上的每个数字，都来自绘制它的同一个计算。

**在你提问的地方直接播放。**

- **Claude（claude.ai、桌面端、移动端）：** 讲解直接在聊天消息里播放。只需上传一次技能（见下文）。
- **ChatGPT：** 同样直接在聊天里播放。安装：技能 → 添加 → 从电脑上传，选择 `make-me-click.zip`。ChatGPT 目前还不总是自己选用它，请在提问里点名（"use the make me click skill: ..."）。

  <details><summary>在 ChatGPT 中查看</summary>

  <img src="https://github.com/ShinyJay2/make-me-click/releases/download/media/chatgpt-demo.gif" alt="A real ChatGPT session: asked to explain why 0.1 + 0.2 is not 0.3 with the skill, the figure plays inside the chat" width="640">

  </details>
- **编程智能体（Claude Code、Codex、Cursor）：** 每次讲解都会汇入同一本学习笔记，每个项目一页，放在终端或编辑器旁边，随你提问自动刷新。
- **分享：** 一个独立的 HTML 文件、放进你自己网站的图，或任意一张图的 GIF / MP4。

## 讲解长什么样

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://github.com/ShinyJay2/make-me-click/releases/download/media/hero-dark.gif">
  <img src="https://github.com/ShinyJay2/make-me-click/releases/download/media/hero-light.gif" alt="Four MakeMeClick explainers playing: a neural network folding a surface, gradient descent leaving a loss bowl, word vectors in 3D, and the LLM temperature terrain" width="880">
</picture>

## 作品集

下面每一个讲解都是用这个技能生成的。随便打开一个。

<details>
<summary><b>LLM 是怎么选出下一个词的？</b> &nbsp;<sub>AI · 3D</sub></summary>
<br>

它并不是直接选定。模型给它认识的每个词打分，把分数变成概率，可选地砍掉不太可能的长尾，然后掷一颗带权重的骰子。temperature 和 top-p 改变的是骰子，而不是模型。

<img src="https://github.com/ShinyJay2/make-me-click/releases/download/media/llm-sampling.gif" alt="LLM 是怎么选出下一个词的？" width="640">

[源码](examples/llm-sampling) · 在浏览器中打开 `examples/llm-sampling/explainer.html` 即可亲手播放。

</details>

<details>
<summary><b>学习率太大，训练为什么会爆掉？</b> &nbsp;<sub>机器学习 · 3D</sub></summary>
<br>

每一步梯度下降，都会把你到最小值的距离乘上一个固定系数 1 − η × 曲率。学习率 η 一旦超过 2 / 曲率，这个系数就小于 −1：每一步冲过头的幅度都比修正的还大，误差不降反升。

<img src="https://github.com/ShinyJay2/make-me-click/releases/download/media/learning-rate.gif" alt="学习率太大，训练为什么会爆掉？" width="640">

[源码](examples/learning-rate) · 在浏览器中打开 `examples/learning-rate/explainer.html` 即可亲手播放。

</details>

<details>
<summary><b>为什么 king − man + woman 接近 queen？</b> &nbsp;<sub>AI · 3D</sub></summary>
<br>

因为嵌入把一个词的用法变成了位置，而从 man 到 woman 的那一步，和从 king 到 queen 的那一步几乎是同一个箭头。从 king 出发沿着这个箭头走，落点最近的词就是 queen。

<img src="https://github.com/ShinyJay2/make-me-click/releases/download/media/embeddings.gif" alt="为什么 king − man + woman 接近 queen？" width="640">

[源码](examples/embeddings) · 在浏览器中打开 `examples/embeddings/explainer.html` 即可亲手播放。

</details>

<details>
<summary><b>神经网络是怎么把直线弯成曲线的？</b> &nbsp;<sub>机器学习 · 3D</sub></summary>
<br>

每个隐藏单元都是一个沿某条线对折的平面。把这些折过的平面加起来，就得到一个带折痕的曲面；决策边界就是曲面穿过零的地方，它在每道折痕处都会拐弯。单元越多，拐弯越多。

<img src="https://github.com/ShinyJay2/make-me-click/releases/download/media/neural-boundary.gif" alt="神经网络是怎么把直线弯成曲线的？" width="640">

[源码](examples/neural-boundary) · 在浏览器中打开 `examples/neural-boundary/explainer.html` 即可亲手播放。

</details>

<details>
<summary><b>为什么 0.1 + 0.2 不等于 0.3？</b> &nbsp;<sub>数字</sub></summary>
<br>

0.1 和 0.2 都无法用二进制精确存储，所以都被存得稍微大了一点。两个微小误差加起来，正好落在两个可存储数字的正中间，平局向上舍入，于是得到 0.30000000000000004。

<img src="https://github.com/ShinyJay2/make-me-click/releases/download/media/floating-point.gif" alt="为什么 0.1 + 0.2 不等于 0.3？" width="640">

[源码](examples/floating-point) · 在浏览器中打开 `examples/floating-point/explainer.html` 即可亲手播放。

</details>

<details>
<summary><b>JavaScript 怎么在单线程上运行异步代码？</b> &nbsp;<sub>JavaScript</sub></summary>
<br>

它并不并行执行异步代码。它一次只做一件事，把等待交给浏览器；调用栈一空，事件循环就把排队的回调喂给它：先执行所有 promise 回调，再执行下一个定时器或事件。

<img src="https://github.com/ShinyJay2/make-me-click/releases/download/media/event-loop.gif" alt="JavaScript 怎么在单线程上运行异步代码？" width="640">

[源码](examples/event-loop) · 在浏览器中打开 `examples/event-loop/explainer.html` 即可亲手播放。

</details>

<details>
<summary><b>哈希表为什么是 O(1)，什么时候又不是？</b> &nbsp;<sub>数据结构</sub></summary>
<br>

哈希函数把键直接变成桶的编号，所以查找是直接跳到一个桶，而不是去搜索。只有每个桶里只有少数几个键时它才保持 O(1)，所以表快满时会扩容。

<img src="https://github.com/ShinyJay2/make-me-click/releases/download/media/hash-table.gif" alt="哈希表为什么是 O(1)，什么时候又不是？" width="640">

[源码](examples/hash-table) · 在浏览器中打开 `examples/hash-table/explainer.html` 即可亲手播放。

</details>

<details>
<summary><b>在所有人都在偷听的情况下，两个陌生人怎么约定一个秘密？</b> &nbsp;<sub>安全</sub></summary>
<br>

他们从不发送秘密本身。各自把一个私密数字混进公开数字里，只交换混合结果；再把自己的秘密混进对方的结果，双方就得到同一把密钥，而把混合结果还原几乎不可能。

<img src="https://github.com/ShinyJay2/make-me-click/releases/download/media/diffie-hellman.gif" alt="在所有人都在偷听的情况下，两个陌生人怎么约定一个秘密？" width="640">

[源码](examples/diffie-hellman) · 在浏览器中打开 `examples/diffie-hellman/explainer.html` 即可亲手播放。

</details>

<details>
<summary><b>Git 分支到底是什么？</b> &nbsp;<sub>Git</sub></summary>
<br>

分支就是一个指向某个提交的名字。提交时这个名字向前移动，创建分支只是写下一个新名字，什么都不会被复制。HEAD 只是表示你当前在哪个名字上。

<img src="https://github.com/ShinyJay2/make-me-click/releases/download/media/git-branches.gif" alt="Git 分支到底是什么？" width="640">

[源码](examples/git-branches) · 在浏览器中打开 `examples/git-branches/explainer.html` 即可亲手播放。

</details>

<details>
<summary><b>为什么按行遍历比按列遍历快？</b> &nbsp;<sub>系统</sub></summary>
<br>

内存是以 64 字节的缓存行送到 CPU 的，而不是一次一个数。沿着行走，每次载入的行里的数都用上了；沿着列往下走，每行只用一个数，其余的全浪费。

<img src="https://github.com/ShinyJay2/make-me-click/releases/download/media/cpu-cache.gif" alt="为什么按行遍历比按列遍历快？" width="640">

[源码](examples/cpu-cache) · 在浏览器中打开 `examples/cpu-cache/explainer.html` 即可亲手播放。

</details>

<details>
<summary><b>反向传播到底在往回传什么？</b> &nbsp;<sub>机器学习</sub></summary>
<br>

每条连接一个数：如果这个值稍微变一点，损失会变多少。它在损失处从 1 开始，回传途中每经过一个运算，就乘上该运算自己的局部斜率。这就是链式法则，每条边算一次，而不是每个权重算一次。

<img src="https://github.com/ShinyJay2/make-me-click/releases/download/media/backprop.gif" alt="反向传播到底在往回传什么？" width="640">

[源码](examples/backprop) · 在浏览器中打开 `examples/backprop/explainer.html` 即可亲手播放。

</details>

<details>
<summary><b>为什么一致性哈希在加入服务器时只需移动很少的键？</b> &nbsp;<sub>分布式系统</sub></summary>
<br>

用 hash mod N 时，每个键落在哪台服务器取决于 N，加一台服务器几乎所有键的答案都会变。在哈希环上，键只取决于顺时针方向最近的服务器，所以新服务器只能接管它落点所在那一段弧上的键，大约 1/(N + 1)。

<img src="https://github.com/ShinyJay2/make-me-click/releases/download/media/consistent-hashing.gif" alt="为什么一致性哈希在加入服务器时只需移动很少的键？" width="640">

[源码](examples/consistent-hashing) · 在浏览器中打开 `examples/consistent-hashing/explainer.html` 即可亲手播放。

</details>

<details>
<summary><b>数据库索引是怎么在几百万行里飞快找到一行的？</b> &nbsp;<sub>数据库</sub></summary>
<br>

因为它根本不看表的大部分内容。B 树索引把键排好序存在页里，每页存几百个键，所以查找每层只读一页，即使十亿行也只需要大约四层。

<img src="https://github.com/ShinyJay2/make-me-click/releases/download/media/btree-index.gif" alt="数据库索引是怎么在几百万行里飞快找到一行的？" width="640">

[源码](examples/btree-index) · 在浏览器中打开 `examples/btree-index/explainer.html` 即可亲手播放。

</details>

<details>
<summary><b>布隆过滤器为什么能说"一定没有"，却只能说"可能有"？</b> &nbsp;<sub>数据结构</sub></summary>
<br>

因为布隆过滤器只存比特，不存元素本身。每个元素会点亮几个比特。仍为 0 的比特证明从没有东西哈希到那里，所以"没有"是确定的；为 1 的比特可能是别的元素点亮的，所以"有"可能是错的。

<img src="https://github.com/ShinyJay2/make-me-click/releases/download/media/bloom-filter.gif" alt="布隆过滤器为什么能说"一定没有"，却只能说"可能有"？" width="640">

[源码](examples/bloom-filter) · 在浏览器中打开 `examples/bloom-filter/explainer.html` 即可亲手播放。

</details>

<details>
<summary><b>二分查找为什么只需要 log₂ n 步？</b> &nbsp;<sub>算法</sub></summary>
<br>

因为数组已排序，拿目标和中间元素比一次，就能一下排除一半候选。一百万个元素只要折半 20 次就剩一个，所以步数随 n 的位数增长，而不是随 n 本身增长。

<img src="https://github.com/ShinyJay2/make-me-click/releases/download/media/binary-search.gif" alt="二分查找为什么只需要 log₂ n 步？" width="640">

[源码](examples/binary-search) · 在浏览器中打开 `examples/binary-search/explainer.html` 即可亲手播放。

</details>

<a id="install"></a>
## 安装

**Claude（claude.ai、桌面端、移动端）：** 下载 [`make-me-click.zip`](https://github.com/ShinyJay2/make-me-click/releases/latest/download/make-me-click.zip)，然后在 Claude 中打开 **Plugins → Add → Upload plugin** 并选择该文件。需要开启代码执行（Settings → Capabilities → "Create and edit files"）。

**编程智能体：**

```
npx skills add ShinyJay2/make-me-click
```

[skills CLI](https://github.com/vercel-labs/skills) 会把它安装到 Claude Code、Codex、Cursor、OpenCode 以及其他支持 Agent Skills 的智能体中。加上 `-g` 即可为当前用户安装，而不是只装在当前项目里。

<details>
<summary>手动安装</summary>
<br>

把 `skills/make-me-click` 复制到智能体的技能目录：

| 智能体 | 目录 |
|---|---|
| Claude Code | `~/.claude/skills/make-me-click` |
| Codex CLI | `~/.agents/skills/make-me-click` |
| Cursor、OpenCode 等 | 各自的技能目录 |

```
git clone --depth 1 https://github.com/ShinyJay2/make-me-click
cp -R make-me-click/skills/make-me-click ~/.claude/skills/
```

</details>

需要 Node.js 22 或更高版本，视觉检查需要 Chrome 或 Chromium。生成的结果什么都不需要：直接从磁盘打开，或者托管在任何地方都行。

<a id="how-it-works"></a>
## 工作原理

大多数 AI 生成的图表让人惊叹，这些图则是为了教会你。这个技能会让智能体遵循一套流程：

1. **找困惑点，而不是主题。**"哈希表"是主题，"键会冲突，为什么查找还是 O(1)？"才是困惑点；围绕它做出来的图，会有一个明确的顿悟时刻。你追问的问题是最好的线索，其次是原文跳过步骤的地方。
2. **先把事实弄对。** 图背后的模型写成几个小函数并手算核对。几何、运动、说明文字和实时数字全都由它产生。
3. **真正是 3D 时就用 3D。** 两个权重上的损失是一片地形，网络在两个输入上的输出是一个折叠曲面，词向量是空间里的点。这些会做成可以旋转的 3D 图，镜头会移动到最能回答问题的视角。平面的东西保持平面。
4. **每一步只变一处。** 结构按顺序搭建，不同方案相互变形过渡，回答问题的那一步一目了然。
5. **像审稿人一样验证。** 无头浏览器检查会在浅色和深色、桌面和手机上逐步运行每一张图，遇到错误数值、重叠或被裁切的标签、看不清的文字和报错就判为失败。然后智能体会像第一次看到的读者那样查看截图。

结果是一个 HTML 文件，通常 25 到 60 KB，支持浅色/深色主题、键盘操作和减少动画设置，在手机上也能用。想分享某张图时，技能可以把它录成 GIF 或 MP4。

## 把图放进你自己的网站

这些图是运行在一个小引擎（`engine/figures.js`，约 14 KB）上的普通 ES 模块。引入一次引擎和样式，然后把图放在任何地方：

```html
<link rel="stylesheet" href="figures.css">
<script type="module" src="figures.js"></script>

<div data-figure="hash-collisions" data-module="fig-hash"></div>
```

把网站的配色映射到 `--mmc-*` 变量上，图就会跟随你的主题。它们只在滚动到附近时才加载，只在有变化时才重绘。

## 仓库结构

```
skills/make-me-click/    技能本体：SKILL.md、引擎、模板、脚本、参考文档
examples/                作品集里的每个讲解：源码和可直接打开的 explainer.html
```

## 参与贡献

欢迎提交新的讲解。用这个技能做一个，反复运行 `check.mjs` 直到完全通过，然后把 `examples/` 下的文件夹提成 pull request。好的讲解回答人们真正会问的问题，用平实的语言和准确的数字。

## 许可证

MIT
