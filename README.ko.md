<div align="center">

# MakeMeClick

**어떤 어려운 개념이든, "아하!" 할 때까지 움직여 보여줍니다.**

Claude에게 어려운 걸 설명해 달라고 하면, 답이 채팅 안에서 바로 재생됩니다. 재생하고, 멈추고, 직접 만져 볼 수 있는 단계별 애니메이션 설명이죠. 사람들이 어디서 막히는지 찾아내고, 수학을 정확히 맞춘 다음, 왜 그런지 보여줍니다. 개념이 정말 3차원이면 3D로요. Claude Code, Codex, Cursor에서도 동작합니다.

[**Claude에 추가하기**](#install) · `npx skills add ShinyJay2/make-me-click`

[English](README.md) · [简体中文](README.zh-CN.md) · [日本語](README.ja.md)

<img src="https://github.com/ShinyJay2/make-me-click/releases/download/media/claude-demo.gif" alt="A real Claude.ai session: asked why a too-big learning rate blows up training, Claude uses the skill and the explanation plays as an interactive figure right inside the chat message" width="880">

<sub>실제 Claude.ai 세션 (답변에 몇 분 걸렸고, 여기서는 결과를 보여 줍니다). Claude가 스킬을 골라 그림을 만들고 검사한 뒤, 설명이 채팅 메시지 안에서 바로 재생됩니다. 사이드 패널도 새 탭도 없습니다.</sub>

</div>

## 공부하다가 바로 쓰세요

논문을 읽거나, 디버깅을 하거나, 에이전트와 공부하다가 뭔가 이해가 안 될 때 이렇게 물어보세요:

```
make me click: why does softmax stop us from reordering attention?
make me click on this function. what does the event loop do with it?
explain consistent hashing with make-me-click
make me click: 트랜스포머에서 softmax가 왜 attention 순서를 못 바꾸게 막는 거야?
```

에이전트는 정확히 무엇이 헷갈리는지 파악하고, 수학을 검증한 다음 설명을 만듭니다. 질문이 제목이 되고, 답은 한 문장으로, 그 아래에 왜 그런지 보여주는 애니메이션이 이어집니다. 애니메이션은 스스로 재생되고, 한 번에 하나씩만 바뀌며, 단계마다 캡션이 붙습니다. 멈추거나, 한 단계씩 넘기거나, 핵심 파라미터 하나를 바꿔 보면 모든 게 따라 움직입니다. 화면의 모든 숫자는 그림을 그리는 바로 그 계산에서 나옵니다.

**질문한 그 자리에서 바로 재생됩니다.**

- **Claude (claude.ai, 데스크톱, 모바일):** 설명이 채팅 메시지 안에서 바로 재생됩니다. 스킬을 한 번 업로드해 설치하세요 (아래 참고).
- **ChatGPT:** 채팅 안에서 바로 재생됩니다. 설치: 스킬 → 추가 → 컴퓨터에서 업로드에서 `make-me-click.zip`을 고르세요. ChatGPT는 아직 스스로 고르지 않을 때가 있으니 질문에 이름을 넣어 주세요 ("use the make me click skill: ...").

  <details><summary>ChatGPT에서 보기</summary>

  <img src="https://github.com/ShinyJay2/make-me-click/releases/download/media/chatgpt-demo.gif" alt="A real ChatGPT session: asked to explain why 0.1 + 0.2 is not 0.3 with the skill, the figure plays inside the chat" width="640">

  </details>
- **코딩 에이전트 (Claude Code, Codex, Cursor):** 모든 설명이 공부 노트북 하나에 쌓입니다. 프로젝트마다 한 페이지로, 터미널이나 에디터 옆에 열어 두면 질문할 때마다 새로고침됩니다.
- **공유할 때:** HTML 파일 하나, 내 사이트에 넣을 그림, 또는 원하는 그림의 GIF나 MP4.

## 설명은 이렇게 생겼습니다

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://github.com/ShinyJay2/make-me-click/releases/download/media/hero-dark.gif">
  <img src="https://github.com/ShinyJay2/make-me-click/releases/download/media/hero-light.gif" alt="Four MakeMeClick explainers playing: a neural network folding a surface, gradient descent leaving a loss bowl, word vectors in 3D, and the LLM temperature terrain" width="880">
</picture>

## 갤러리

아래 설명은 모두 이 스킬로 만들었습니다. 하나 열어 보세요.

<details>
<summary><b>LLM은 다음 단어를 어떻게 고를까?</b> &nbsp;<sub>AI · 3D</sub></summary>
<br>

한 번에 딱 고르지 않습니다. 모델은 아는 모든 단어에 점수를 매기고, 점수를 확률로 바꾸고, 필요하면 가능성 낮은 꼬리를 잘라낸 뒤, 가중치가 붙은 주사위를 굴립니다. temperature와 top-p는 모델이 아니라 주사위를 바꿉니다.

<img src="https://github.com/ShinyJay2/make-me-click/releases/download/media/llm-sampling.gif" alt="LLM은 다음 단어를 어떻게 고를까?" width="640">

[소스](examples/llm-sampling) · `examples/llm-sampling/explainer.html` 파일을 브라우저로 열면 직접 재생해 볼 수 있습니다.

</details>

<details>
<summary><b>학습률이 너무 크면 왜 학습이 터질까?</b> &nbsp;<sub>머신러닝 · 3D</sub></summary>
<br>

경사 하강의 한 걸음은 최솟값까지의 거리에 고정된 배수 1 − η × 곡률을 곱합니다. 학습률 η가 2 / 곡률을 넘으면 그 배수가 −1보다 작아집니다. 매 걸음이 바로잡는 것보다 더 크게 지나쳐서, 오차가 줄지 않고 커집니다.

<img src="https://github.com/ShinyJay2/make-me-click/releases/download/media/learning-rate.gif" alt="학습률이 너무 크면 왜 학습이 터질까?" width="640">

[소스](examples/learning-rate) · `examples/learning-rate/explainer.html` 파일을 브라우저로 열면 직접 재생해 볼 수 있습니다.

</details>

<details>
<summary><b>왜 king − man + woman이 queen에 가까울까?</b> &nbsp;<sub>AI · 3D</sub></summary>
<br>

임베딩은 단어가 쓰이는 방식을 위치로 바꾸고, man에서 woman으로 가는 걸음은 king에서 queen으로 가는 걸음과 거의 같은 화살표이기 때문입니다. king에서 출발해 그 화살표를 따라가면, 도착한 곳에서 가장 가까운 단어가 queen입니다.

<img src="https://github.com/ShinyJay2/make-me-click/releases/download/media/embeddings.gif" alt="왜 king − man + woman이 queen에 가까울까?" width="640">

[소스](examples/embeddings) · `examples/embeddings/explainer.html` 파일을 브라우저로 열면 직접 재생해 볼 수 있습니다.

</details>

<details>
<summary><b>신경망은 직선을 어떻게 곡선으로 구부릴까?</b> &nbsp;<sub>머신러닝 · 3D</sub></summary>
<br>

은닉 유닛 하나는 한 줄을 따라 접힌 평면입니다. 접힌 평면들을 더하면 주름진 곡면이 되고, 그 곡면이 0을 지나는 곳인 결정 경계는 주름마다 꺾입니다. 유닛이 많을수록 꺾임도 많아집니다.

<img src="https://github.com/ShinyJay2/make-me-click/releases/download/media/neural-boundary.gif" alt="신경망은 직선을 어떻게 곡선으로 구부릴까?" width="640">

[소스](examples/neural-boundary) · `examples/neural-boundary/explainer.html` 파일을 브라우저로 열면 직접 재생해 볼 수 있습니다.

</details>

<details>
<summary><b>왜 0.1 + 0.2는 0.3이 아닐까?</b> &nbsp;<sub>숫자</sub></summary>
<br>

0.1도 0.2도 이진수로 정확히 저장할 수 없어서, 둘 다 아주 조금 크게 저장됩니다. 그 작은 오차가 더해지면 저장 가능한 두 수의 정확히 한가운데에 떨어지고, 동률은 올림되어 0.30000000000000004가 됩니다.

<img src="https://github.com/ShinyJay2/make-me-click/releases/download/media/floating-point.gif" alt="왜 0.1 + 0.2는 0.3이 아닐까?" width="640">

[소스](examples/floating-point) · `examples/floating-point/explainer.html` 파일을 브라우저로 열면 직접 재생해 볼 수 있습니다.

</details>

<details>
<summary><b>JavaScript는 스레드 하나로 어떻게 비동기 코드를 실행할까?</b> &nbsp;<sub>JavaScript</sub></summary>
<br>

비동기 코드를 병렬로 실행하지 않습니다. 한 번에 하나씩 실행하고, 기다리는 일은 브라우저에 맡기며, 스택이 비면 이벤트 루프가 대기 중인 콜백을 넣어 줍니다. 프로미스 콜백이 모두 먼저, 그다음이 타이머나 이벤트입니다.

<img src="https://github.com/ShinyJay2/make-me-click/releases/download/media/event-loop.gif" alt="JavaScript는 스레드 하나로 어떻게 비동기 코드를 실행할까?" width="640">

[소스](examples/event-loop) · `examples/event-loop/explainer.html` 파일을 브라우저로 열면 직접 재생해 볼 수 있습니다.

</details>

<details>
<summary><b>해시 테이블은 왜 O(1)이고, 언제 O(1)이 아니게 될까?</b> &nbsp;<sub>자료구조</sub></summary>
<br>

해시 함수가 키를 버킷 번호로 바꾸기 때문에, 조회는 검색하지 않고 버킷 하나로 바로 갑니다. 버킷마다 키가 몇 개씩만 있을 때만 O(1)이 유지되고, 그래서 테이블은 차오르면 커집니다.

<img src="https://github.com/ShinyJay2/make-me-click/releases/download/media/hash-table.gif" alt="해시 테이블은 왜 O(1)이고, 언제 O(1)이 아니게 될까?" width="640">

[소스](examples/hash-table) · `examples/hash-table/explainer.html` 파일을 브라우저로 열면 직접 재생해 볼 수 있습니다.

</details>

<details>
<summary><b>모두가 듣고 있는데 낯선 두 사람이 어떻게 비밀을 정할까?</b> &nbsp;<sub>보안</sub></summary>
<br>

비밀은 절대 보내지 않습니다. 각자 비밀 숫자를 공개 숫자에 섞고, 섞은 결과만 주고받습니다. 상대의 혼합물에 자기 비밀을 섞으면 둘 다 같은 키를 얻고, 혼합을 되돌리는 건 사실상 불가능합니다.

<img src="https://github.com/ShinyJay2/make-me-click/releases/download/media/diffie-hellman.gif" alt="모두가 듣고 있는데 낯선 두 사람이 어떻게 비밀을 정할까?" width="640">

[소스](examples/diffie-hellman) · `examples/diffie-hellman/explainer.html` 파일을 브라우저로 열면 직접 재생해 볼 수 있습니다.

</details>

<details>
<summary><b>Git 브랜치란 진짜로 뭘까?</b> &nbsp;<sub>Git</sub></summary>
<br>

브랜치는 커밋 하나를 가리키는 이름입니다. 커밋하면 그 이름이 앞으로 움직이고, 브랜치를 만들면 새 이름이 하나 생길 뿐 아무것도 복사되지 않습니다. HEAD는 지금 어느 이름 위에 있는지를 말해 줄 뿐입니다.

<img src="https://github.com/ShinyJay2/make-me-click/releases/download/media/git-branches.gif" alt="Git 브랜치란 진짜로 뭘까?" width="640">

[소스](examples/git-branches) · `examples/git-branches/explainer.html` 파일을 브라우저로 열면 직접 재생해 볼 수 있습니다.

</details>

<details>
<summary><b>왜 행 방향 루프가 열 방향보다 빠를까?</b> &nbsp;<sub>시스템</sub></summary>
<br>

메모리는 숫자 하나씩이 아니라 64바이트 줄 단위로 CPU에 옵니다. 행을 따라가면 불러온 줄의 모든 숫자를 쓰지만, 열을 따라 내려가면 줄마다 숫자 하나만 쓰고 나머지는 버립니다.

<img src="https://github.com/ShinyJay2/make-me-click/releases/download/media/cpu-cache.gif" alt="왜 행 방향 루프가 열 방향보다 빠를까?" width="640">

[소스](examples/cpu-cache) · `examples/cpu-cache/explainer.html` 파일을 브라우저로 열면 직접 재생해 볼 수 있습니다.

</details>

<details>
<summary><b>역전파는 실제로 무엇을 뒤로 보낼까?</b> &nbsp;<sub>머신러닝</sub></summary>
<br>

연결마다 숫자 하나: 그 값이 조금 바뀌면 손실이 얼마나 바뀌는지입니다. 손실에서 1로 시작해서, 돌아가는 길의 연산마다 그 연산의 국소 기울기가 곱해집니다. 이게 연쇄 법칙이고, 가중치마다가 아니라 간선마다 한 번씩 계산됩니다.

<img src="https://github.com/ShinyJay2/make-me-click/releases/download/media/backprop.gif" alt="역전파는 실제로 무엇을 뒤로 보낼까?" width="640">

[소스](examples/backprop) · `examples/backprop/explainer.html` 파일을 브라우저로 열면 직접 재생해 볼 수 있습니다.

</details>

<details>
<summary><b>일관된 해싱은 서버가 추가될 때 왜 키를 조금만 옮길까?</b> &nbsp;<sub>분산 시스템</sub></summary>
<br>

hash mod N에서는 모든 키의 서버가 N에 달려 있어서, 서버를 하나 추가하면 거의 모든 키의 답이 바뀝니다. 해시 링에서는 키가 시계 방향으로 가장 가까운 서버에만 달려 있으므로, 새 서버는 자기가 놓인 한 구간의 키, 약 1/(N + 1)만 가져갑니다.

<img src="https://github.com/ShinyJay2/make-me-click/releases/download/media/consistent-hashing.gif" alt="일관된 해싱은 서버가 추가될 때 왜 키를 조금만 옮길까?" width="640">

[소스](examples/consistent-hashing) · `examples/consistent-hashing/explainer.html` 파일을 브라우저로 열면 직접 재생해 볼 수 있습니다.

</details>

<details>
<summary><b>데이터베이스 인덱스는 수백만 행 중 하나를 어떻게 그렇게 빨리 찾을까?</b> &nbsp;<sub>데이터베이스</sub></summary>
<br>

테이블 대부분을 아예 보지 않기 때문입니다. B-tree 인덱스는 키를 정렬해 페이지마다 수백 개씩 담아 두므로, 조회는 레벨마다 페이지 하나만 읽고, 10억 행도 약 네 레벨이면 됩니다.

<img src="https://github.com/ShinyJay2/make-me-click/releases/download/media/btree-index.gif" alt="데이터베이스 인덱스는 수백만 행 중 하나를 어떻게 그렇게 빨리 찾을까?" width="640">

[소스](examples/btree-index) · `examples/btree-index/explainer.html` 파일을 브라우저로 열면 직접 재생해 볼 수 있습니다.

</details>

<details>
<summary><b>Bloom 필터는 왜 "확실히 없음"은 말하는데 "있음"은 "아마도"일까?</b> &nbsp;<sub>자료구조</sub></summary>
<br>

Bloom 필터는 항목이 아니라 비트만 저장하기 때문입니다. 항목마다 비트 몇 개를 켭니다. 아직 0인 비트는 아무것도 거기로 해시되지 않았다는 증거라 "없음"은 확실합니다. 1인 비트는 다른 항목이 켰을 수도 있어서 "있음"은 틀릴 수 있습니다.

<img src="https://github.com/ShinyJay2/make-me-click/releases/download/media/bloom-filter.gif" alt="Bloom 필터는 왜 "확실히 없음"은 말하는데 "있음"은 "아마도"일까?" width="640">

[소스](examples/bloom-filter) · `examples/bloom-filter/explainer.html` 파일을 브라우저로 열면 직접 재생해 볼 수 있습니다.

</details>

<details>
<summary><b>이진 탐색은 왜 log₂ n 단계면 될까?</b> &nbsp;<sub>알고리즘</sub></summary>
<br>

배열이 정렬되어 있으니, 찾는 값과 가운데 원소를 비교하면 후보 절반이 한 번에 제외됩니다. 100만 개를 반씩 줄이면 20번 만에 하나가 남으므로, 단계 수는 n이 아니라 n의 자릿수만큼 늘어납니다.

<img src="https://github.com/ShinyJay2/make-me-click/releases/download/media/binary-search.gif" alt="이진 탐색은 왜 log₂ n 단계면 될까?" width="640">

[소스](examples/binary-search) · `examples/binary-search/explainer.html` 파일을 브라우저로 열면 직접 재생해 볼 수 있습니다.

</details>

<a id="install"></a>
## 설치

**Claude (claude.ai, 데스크톱, 모바일):** [`make-me-click.zip`](https://github.com/ShinyJay2/make-me-click/releases/latest/download/make-me-click.zip)을 내려받은 뒤, Claude에서 **플러그인 → 추가 → 플러그인 업로드**를 열고 파일을 선택하세요. 코드 실행이 켜져 있어야 합니다 (설정 → 기능 → "파일 생성 및 편집").

**코딩 에이전트:**

```
npx skills add ShinyJay2/make-me-click
```

[skills CLI](https://github.com/vercel-labs/skills)가 Claude Code, Codex, Cursor, OpenCode 등 Agent Skills를 읽는 에이전트에 설치해 줍니다. 현재 프로젝트 대신 사용자 전체에 설치하려면 `-g`를 붙이세요.

<details>
<summary>직접 설치</summary>
<br>

`skills/make-me-click`를 에이전트의 스킬 폴더에 복사하세요:

| 에이전트 | 폴더 |
|---|---|
| Claude Code | `~/.claude/skills/make-me-click` |
| Codex CLI | `~/.agents/skills/make-me-click` |
| Cursor, OpenCode 등 | 각 에이전트의 스킬 폴더 |

```
git clone --depth 1 https://github.com/ShinyJay2/make-me-click
cp -R make-me-click/skills/make-me-click ~/.claude/skills/
```

</details>

Node.js 22 이상, 그리고 시각 점검용 Chrome 또는 Chromium이 필요합니다. 만들어진 결과물은 아무것도 필요 없습니다. 파일을 그냥 열거나 어디든 올리면 됩니다.

<a id="how-it-works"></a>
## 작동 방식

대부분의 AI 시각화는 감탄을 자아냅니다. 이건 가르칩니다. 스킬은 에이전트가 다음 흐름을 따르게 합니다:

1. **주제가 아니라 헷갈리는 지점을 찾습니다.** "해시 테이블"은 주제입니다. "키가 충돌할 수 있는데 왜 조회가 O(1)이지?"는 헷갈리는 지점이고, 이걸 중심으로 만든 그림에는 분명한 "아하"의 순간이 있습니다. 가장 좋은 근거는 여러분의 후속 질문이고, 그다음은 원문이 단계를 건너뛰는 곳입니다.
2. **진실부터 확보합니다.** 그림 뒤의 모델을 작은 함수로 작성하고 손으로 검산합니다. 도형, 움직임, 캡션, 실시간 숫자가 모두 여기서 나옵니다.
3. **진짜 3D일 때는 3D로 갑니다.** 가중치 두 개에 대한 손실은 지형이고, 입력 두 개에 대한 신경망의 출력은 접힌 곡면이며, 단어 벡터는 공간 속 점입니다. 이런 건 돌려 볼 수 있는 3D 그림으로, 질문에 답하는 시점으로 카메라가 움직입니다. 평평한 건 평평하게 둡니다.
4. **단계마다 변화는 하나.** 구조는 순서대로 쌓이고, 대안은 서로 변형되며, 질문에 답하는 단계는 놓칠 수 없게 드러납니다.
5. **리뷰어처럼 검증합니다.** 헤드리스 점검이 모든 그림을 라이트와 다크, 데스크톱과 휴대폰에서 단계별로 돌려 보고, 틀린 값, 겹치거나 잘린 라벨, 읽기 힘든 글자, 오류가 있으면 실패시킵니다. 그다음 에이전트가 처음 보는 독자처럼 스크린샷을 확인합니다.

결과물은 보통 25~60 KB짜리 HTML 파일 하나이며, 라이트·다크 테마, 키보드 조작, 동작 줄이기 설정을 지원합니다. 휴대폰에서도 작동합니다. 그림을 공유하고 싶으면 스킬이 GIF나 MP4로 녹화해 줍니다.

## 내 사이트에 그림 넣기

그림은 작은 엔진(`engine/figures.js`, 약 14 KB) 위에서 도는 평범한 ES 모듈입니다. 엔진과 스타일을 한 번 넣은 뒤 원하는 곳에 그림을 배치하세요:

```html
<link rel="stylesheet" href="figures.css">
<script type="module" src="figures.js"></script>

<div data-figure="hash-collisions" data-module="fig-hash"></div>
```

사이트 색상을 `--mmc-*` 토큰에 연결하면 그림이 사이트 테마를 따라갑니다. 스크롤로 가까워질 때만 불러오고, 무언가 바뀔 때만 다시 그립니다.

## 저장소 구조

```
skills/make-me-click/    스킬: SKILL.md, 엔진, 템플릿, 스크립트, 참고 문서
examples/                갤러리의 모든 설명: 소스와 바로 열 수 있는 explainer.html
```

## 기여하기

새로운 설명은 언제든 환영합니다. 스킬로 하나 만들고, `check.mjs`가 깨끗하게 통과할 때까지 돌린 다음, `examples/` 아래 폴더로 풀 리퀘스트를 열어 주세요. 좋은 설명은 사람들이 실제로 묻는 질문에, 쉬운 말과 정확한 숫자로 답합니다.

## 라이선스

MIT
