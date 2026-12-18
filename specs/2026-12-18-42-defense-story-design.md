# 42 Defense Story — Design Document

날짜: 2026-12-18
브랜치: `feat/42-interactive-story`
상태: 승인 대기

## 1. 의도와 목표

기존 `Makefile Tutorial By Example` 포크는 Makefile 문법을 정적 예제로 설명하는 한 장짜리 영어 문서다. 여기에 두 가지를 더한다.

1. **인터랙티브함**: 읽기만 하는 대신 파일을 수정/touch/삭제하고 `make`를 실행해, 어떤 타깃이 왜 다시 빌드되는지(또는 relink되는지) 직접 관찰하는 시뮬레이터 랩과 즉시 피드백이 있는 방어 퀴즈를 제공한다.
2. **42 대비 스토리**: 42 동료평가에서 실제로 공격당하는 지점(no-relink, 헤더 의존성, bonus, 정적 라이브러리, `.PHONY`)을 "42 Defense Story"라는 단계별 서사로 구성해, 최종적으로 평가용 Makefile 템플릿과 방어 체크리스트까지 도달하게 한다.

### 성공 기준

- 사용자가 브라우저에서 다섯 단계의 스토리를 따라가며 각 단계의 랩/퀴즈를 완료할 수 있다.
- 진행도(완료 단계, 방어 준비도 %)와 배지가 `localStorage`에 저장되고 새로고침 후에도 유지된다.
- 랩의 출력이 실제 GNU Make의 핵심 동작(타임스탬프 기반 재빌드, `.PHONY`, `-MMD -MP`, bonus 재실행, `ar rcs`)과 일관된다.
- 최종 템플릿과 체크리스트만으로 42 실행 파일/라이브러리 Makefile을 백지에서 작성하고 평가 질문에 답할 수 있다.
- 새 42 Defense 페이지는 영어가 기본이며, 한국어 페이지로 전환 가능하고 선택 언어가 기억된다.
- 기존 영어 튜토리얼의 내용과 읽기 흐름은 유지되고, 기존 페이지에도 복사 버튼이 추가된다.
- 원본 사이트의 정적 빌드 구조(Metalsmith + EJS + SCSS + vanilla JS)를 유지한다.

### 비목표

- 기존 `src/index.md`의 900줄 튜토리얼 전체를 한국어로 번역하지 않는다.
- 완전한 GNU Make 파서/실행기를 브라우저에 구현하지 않는다. 랩은 명시된 시나리오만 정확히 시뮬레이션한다.
- 서버, 외부 API, CDN, 분석 도구, 로그인 기능을 추가하지 않는다.
- 빌드 파이프라인을 현대 번들러로 교체하지 않는다.

### 안티골

- 42 Norm이 Makefile을 검사한다거나 wildcard를 금지한다고 잘못 주장하지 않는다.
  - Norminette는 C/H 파일 대상이다.
  - `wildcard`/`$(shell find)` 회피와 명시적 `SRCS` 나열은 42 커뮤니티 가이드/과제 평가 관행상 안전한 선택으로 제시하되, "과제 PDF와 평가 기준이 최종"이라고 명시한다.
- relink되는 `bonus` 레시피를 정답 예시로 넣지 않는다.
- 기존 튜토리얼의 잘못된 내용을 조용히 덮거나 링크를 깨뜨리지 않는다.

## 2. 제약과 레포 현황

- 정적 사이트: `build.js`가 `src/` -> `docs/`로 Metalsmith 빌드. `docs/`는 GitHub Pages 산출물이며 빌드 시 `clean(true)`로 지워진다.
- 콘텐츠: `src/index.md` 한 장. `layouts/layout.ejs`가 헤더/사이드바 TOC/본문을 렌더링. `src/index.js`는 현재 TOC 스크롤 활성화만 담당.
- 스타일: `src/main.scss`, `src/code.scss` -> `docs/main.css`, `docs/code.css`.
- TOC: `metalsmith-autotoc`이 각 페이지의 heading에서 자동 생성한다. 페이지별 TOC가 독립적이다.
- 초기 브랜치 상태: detached HEAD에서 `feat/42-interactive-story` 생성 완료.
- 로컬 환경에는 Node 24만 있고 레포는 Node 12.22.12 + yarn 기준이다. 구현 후 빌드 검증을 위해 호환 Node 설치 또는 빌드 실행 방법을 확보해야 한다(소스 구조는 바꾸지 않음).

## 3. 접근 방식과 선택

### A. 별도 영어/한국어 페이지 쌍 + 공유 vanilla JS (선택)

- `src/42-defense.md` -> `/42-defense.html` (English, 기본)
- `src/42-defense.ko.md` -> `/42-defense.ko.html` (Korean)
- 두 페이지는 각각 독립 TOC를 갖고, 헤더의 언어 토글로 서로 이동한다.
- 인터랙티브 랩/퀴즈는 공유 JS가 `document.documentElement.lang`에 따라 문자열을 선택한다.
- 장점: 기존 Metalsmith/autotoc 구조를 그대로 활용, SEO/무JS 텍스트 유지, 구현 리스크 낮음.
- 단점: 산문 번역은 두 파일에 존재(구조화된 인터랙티브 데이터는 JS 한 곳에서 공유).

### B. 한 페이지 안에 EN/KO DOM을 모두 두고 CSS/JS 토글 (기각)

- prose를 `<!--LANG:en-->` 마커로 감싸는 커스텀 빌드 플러그인과 TOC 중복 제거 처리가 필요하다.
- 오래된 Metalsmith 파이프라인에서 heading/TOC/언어 블록이 얽혀 취약하고, 페이지 크기도 커진다.

### C. JS가 JSON 번역 데이터로 전체 페이지를 렌더링 (기각)

- TOC 자동 생성, 무JS 접근성, 검색 노출이 깨진다. 정적 사이트 철학과 맞지 않는다.

### 랩 구현 방식 선택

- 브라우저 내 미니 Make 시뮬레이터(선택): 오프라인/결정론적, 원하는 교육 포인트를 정확히 제어, 외부 의존성 없음.
- WASM/실제 make 실행(기각): 번들/네트워크/복잡도 과다, 정적 사이트와 맞지 않음.
- 랩은 전체 Makefile 파서가 아니라 시나리오별 규칙 그래프를 시뮬레이션하며, UI에 "simulation"임을 명시한다.

## 4. 정보 구조 및 내러티브

새 페이지 제목: **42 Defense Story — From First `make` to Peer-Evaluation Boss Fight**

페이지 구성:

1. **Hero / Mission Briefing**
   - 제목, 한 줄 소개, "Defense Readiness" 진행 바, 완료 배지, 진행도 초기화 버튼.
   - "How to play": 각 단계에서 브리핑 -> 랩 -> Defense Check(퀴즈) -> 다음 단계.
2. **Reality Check: Norm vs. the Makefile Contract**
   - Norminette 범위(C/H)와 Makefile 평가 기준 구분.
   - 명시적 `SRCS` 원칙과 그 이유(안전한 관행, 과제 PDF 우선).
   - 42 Makefile 계약 요약 표: `all`, `$(NAME)`, `clean`, `fclean`, `re`, `bonus`, no-relink, flags, `.PHONY`.
3. **Stage 1 — The Second `make` (No-Relink Gate)**
   - 서사: 평가자가 `make`를 연속 두 번 친다. 두 번째에 링크가 돌면 0점.
   - 핵심: 타임스탬프 비교, `all: $(NAME)`, `$(NAME): $(OBJS)`, `all`에 레시피를 두지 않음, `$(NAME)`을 `.PHONY`에 넣지 않음, `all`이 첫 타깃.
   - 완전한 실행 파일 기본 스켈레톤 코드.
   - 랩: Relink Lab.
   - Defense Check: 3문항.
4. **Stage 2 — The Header Hydra (Automatic Dependencies)**
   - 서사: 평가자가 헤더를 `touch`하고, 헤더를 지운 뒤 다시 `make`한다.
   - 핵심: `-MMD -MP`, `DEPS := $(OBJS:.o=.d)`, `-include $(DEPS)`, `.d` 파일 실물 예시, 왜 `-MP`가 필요한지(헤더 삭제 시 `No rule to make target ...` 방지), `clean`이 `.d`도 지워야 함.
   - 업데이트된 Makefile 스켈레톤.
   - 랩: Header Lab (의존성 모드 off / `-MMD` / `-MMD -MP`).
   - Defense Check: 3문항.
5. **Stage 3 — The Bonus Relink Trap**
   - 서사: 평가자가 `make bonus`를 두 번 연속 실행한다.
   - 핵심: 파일을 만들지 않는 `bonus` 타깃/`.PHONY`의 동작, naive bonus 레시피가 매번 링크하는 이유, `.PHONY: $(NAME)`의 함정.
   - 안전한 패턴: `MANDATORY_SRCS`/`BONUS_SRCS`, `BONUS=1` 조건부 변수, `bonus:`가 `$(MAKE) BONUS=1 $(NAME)`로 위임, `clean`이 bonus 오브젝트/`.d`까지 제거, `$(MAKE)` 사용 이유.
   - 랩: Bonus Lab (Naive vs Guarded 모드, relink 카운터).
   - Defense Check: 3문항.
6. **Stage 4 — The Archive Vault (`ar rcs`)**
   - 서사: libft.a 제출 직전, 평가자가 `make bonus`와 `fclean`을 확인한다.
   - 핵심: `ar rcs $(NAME) $(OBJS)`의 `r/c/s` 의미, `s`가 심볼 인덱스를 만들어 보통 별도 `ranlib`이 불필요한 이유, 아카이브 no-relink, 소스 목록 변경 시 stale member 주의와 `fclean`/`re`.
   - 완전한 라이브러리 Makefile 템플릿(bonus 조건부 포함).
   - 랩: Archive Lab (`ar -t` 멤버 목록 표시, `make` 반복, `make bonus`, `fclean`).
   - Defense Check: 3문항.
7. **Stage 5 — The Evaluation Room (Final Boss)**
   - 서사: 빠른 질문 공세. 8~10문항 종합 방어 퀴즈.
   - 최종 템플릿 2개(실행 파일, 라이브러리) + 복사 버튼.
   - 제출 전 체크리스트와 평가자가 칠 명령 시나리오(`make && make`, `touch header && make`, `make bonus && make bonus`, `make fclean`).
8. **Outro / Badge**
   - 완료 시 배지/격려 메시지.

모든 코드 블록은 기존 highlight.js 스타일을 유지하고, 페이지 전체 코드 블록에 복사 버튼을 제공한다.

## 5. 인터랙티브 랩 설계

### 공유 시뮬레이터 엔진 (`src/defense-engine.js`)

순수 함수 중심의 작고 결정론적인 엔진. 브라우저와 Node 테스트 양쪽에서 사용 가능하도록 UMD 스타일 export를 제공한다.

- 상태: 파일별 존재 여부와 논리적 mtime(단조 증가 clock), 타깃 규칙 목록/해석 함수, 로그, 링크 횟수, relink 경고 여부.
- 동작:
  - `editFile(path)`, `touchFile(path)`, `deleteFile(path)`, `runMake(target)` 같은 액션을 제공.
  - `runMake(target)`는 재귀적으로 prereq를 업데이트하고, 타깃이 없거나 prereq가 더 최신이거나 phony이면 레시피를 실행.
  - 레시피 실행은 로그에 명령을 남기고 생성 파일의 mtime을 갱신.
  - `clean`/`fclean`/`re`, 조건부 `BONUS=1` 모드, `-MMD -MP` 모드는 시나리오 설정으로 표현.
  - relink 감지: 직전 링크 이후 입력 소스 변경 없이 링크가 다시 실행되면 warning 상태.
- 랩 UI는 엔진 상태를 파일 카드(존재/신선/오래됨/누락), 터미널 로그, 상태 배너로 표시한다.
- 접근성: 버튼은 실제 `<button>`, 로그는 `aria-live="polite"`, 색만으로 상태를 구분하지 않음.

### 랩 완료 조건

각 랩은 `lab-*` ID의 완료 항목 하나로 집계되며, 아래 조건을 처음 만족할 때 완료 처리한다.

- **Relink Lab**: 사보타주 토글이 꺼진 상태에서 빌드가 한 번 이상 성공한 뒤, 추가 `make`가 명령을 하나도 실행하지 않아 링크 횟수가 늘지 않았을 때.
- **Header Lab**: 의존성 모드가 `-MMD -MP`인 상태에서 `main.h`를 수정한 뒤 `make`가 `main.o`(필요 시 `app`)를 재빌드했을 때.
- **Bonus Lab**: Guarded 모드에서 `make bonus`를 연속 두 번 실행했을 때 두 번째 실행이 링크 없이 no-op이면 완료. (Naive 모드는 체험용이며 완료에 사용하지 않음.)
- **Archive Lab**: `libft.a`가 생성된 뒤 추가 `make`가 명령을 하나도 실행하지 않았을 때.

### 랩별 시나리오

1. **Relink Lab (Stage 1)**
   - 파일: `main.c`, `utils.c` -> `main.o`, `utils.o` -> `app`.
   - 액션: Edit main.c / Edit utils.c / Delete app / make / clean / fclean.
   - 사보타주 토글: `.PHONY: $(NAME)` 켜기 -> 매 `make`마다 링크 발생하는 것을 시연.
   - 성공 상태: 연속 `make`에서 링크 0회.
2. **Header Lab (Stage 2)**
   - 파일: `main.c`, `utils.c`, `main.h` -> `main.o`, `utils.o`, `app`.
   - 모드: `off` / `-MMD` / `-MMD -MP`.
   - 액션: Edit main.h / Delete main.h / Restore main.h / Edit main.c / make / clean.
   - `.d` 내용 미리보기 패널(모드에 따라 `main.h:` 더미 규칙 표시).
   - 기대 동작:
     - `off`: 헤더 수정 후 `make`가 아무것도 안 함 + stale 경고.
     - `-MMD`: 헤더 수정 시 `main.o`와 `app` 재빌드; 헤더 삭제 후 `make`는 `No rule to make target 'main.h'` 오류.
     - `-MMD -MP`: 헤더 수정 시 재빌드; 헤더 삭제 시 더미 규칙 덕분에 make 수준 오류 없이 컴파일 단계로 진행(컴파일러의 missing header 오류는 별도 표시). 실제 GNU Make 동작을 테스트로 확인 후 시뮬레이터에 반영.
3. **Bonus Lab (Stage 3)**
   - 파일: `main.c`, `bonus.c` -> `main.o`, `bonus.o`, `app`.
   - 모드: Naive vs Guarded.
   - 액션: make / make bonus / Edit main.c / Edit bonus.c / fclean.
   - Naive: `bonus` 파일이 생성되지 않아 매 `make bonus`마다 링크 -> relink 경고.
   - Guarded: 조건부 서브메이크 -> 첫 `make bonus`만 필요한 빌드를 수행하고 두 번째 `make bonus`는 no-op.
   - 링크 횟수와 "Relink detected" 배지 표시.
4. **Archive Lab (Stage 4)**
   - 파일: `ft_isalpha.c`, `ft_bonus.c` -> 오브젝트 -> `libft.a`.
   - 액션: make / make bonus / Edit source / fclean.
   - 아카이브 멤버 목록(`ar -t` 느낌), `ar rcs` 실행 횟수, no-relink 상태 표시.

## 6. 퀴즈, 진행도, 언어

### 퀴즈

- 질문 데이터는 `src/42-defense.js` 안의 로컬라이즈 데이터(`en`/`ko`)에 둔다. 각 질문은 고정 `id`, 선택지, 정답, 해설을 가진다.
- 페이지에는 `<div class="defense-quiz" data-quiz="stage-1"></div>` placeholder만 두고 JS가 렌더링한다. 무JS 환경에서는 본문의 핵심 설명은 그대로 읽을 수 있다.
- 동작: 선택지 클릭 -> 정답/오답 즉시 표시 + 해설 -> 정답 시 해당 질문만 완료 처리(재시도 가능). 한 Defense Check의 모든 질문에 정답을 맞혀야 그 퀴즈 카드가 완료 표시된다.
- Stage별 Defense Check는 각 3문항, Final Boss는 8~10문항.

### 진행도/배지

- `localStorage` 키: `defense-progress-v1` (언어와 무관하게 공유).
- 저장 형태: `{ completed: { "<item-id>": true } }`. 항목은 질문 단위(`stage-1-q1`)와 랩 단위(`lab-relink`)로 저장해 부분 진행도와 새로고침 후 재개를 지원한다. 배지는 저장하지 않고 `completed`에서 파생한다.
- "Defense Readiness" = 완료된 항목 수 / 전체 항목 수.
- 단계별 배지(해당 단계의 랩 + 방어 퀴즈 질문 전부 완료 시): Relink Slayer, Header Hunter, Bonus Breaker, Archive Keeper. 최종 배지 42 Survivor는 5단계와 Final Boss 전부 완료 시.
- `try/catch`로 localStorage 비활성 환경에서도 동작.
- Reset 버튼은 확인 후 `completed`를 초기화하고 배지/진행 바를 다시 계산한다.

### 언어 전환

- 영어: `src/42-defense.md` (`lang: en`, `alternateUrl: /42-defense.ko.html`).
- 한국어: `src/42-defense.ko.md` (`lang: ko`, `alternateUrl: /42-defense.html`).
- `layouts/layout.ejs`:
  - `<html lang="...">`에 frontmatter `lang` 반영.
  - 42 Defense 페이지에서는 레이아웃 크롬(사이트 제목/부제, 헤더 버튼 라벨, 사이드바 제목, 언어 토글 등)도 페이지 언어에 맞춰 번역한다. `index.md`/`screencasts.md`의 기존 영어 크롬은 유지한다.
  - 두 페이지에 EN/KO 토글 링크 표시(현재 섹션 index를 sessionStorage에 저장해 전환 후 대응 위치로 스크롤 시도).
  - 헤더 버튼: Start the Tutorial(`/#getting-started`), Makefile Cookbook(`/#makefile-cookbook`), 42 Defense Story(`/42-defense.html`).
  - 42 Defense 페이지를 방문하면 `localStorage`의 언어 선호(`defense-lang`)를 그 페이지 언어로 갱신한다. index의 42 Defense 링크는 이 선호가 `ko`면 `/42-defense.ko.html`로 연결한다.
  - 직접 URL 접근을 다른 언어 페이지로 자동 redirect하지 않는다. URL이 명시한 언어를 그대로 보여준다.
- 모든 인터랙티브 UI 문자열은 `en`/`ko` 사전으로 제공.
- 기존 `index.md`와 `screencasts.md`는 영어 그대로 둔다. 복사 버튼 라벨은 페이지 언어에 맞춤.

## 7. 파일 변경 계획

- 추가:
  - `src/42-defense.md` — 영어 스토리/본문/랩·퀴즈 placeholder
  - `src/42-defense.ko.md` — 한국어 번역 본문
  - `src/defense-engine.js` — 순수 시뮬레이터 엔진(UMD)
  - `src/42-defense.js` — 랩 UI, 퀴즈, 진행도, 언어/복사 버튼 등 DOM 로직
  - `src/defense.scss` — 스토리/랩/퀴즈/진행도/배지 스타일
  - `tests/defense-engine.test.js` (또는 `scripts/`) — 엔진 동작 검증용 Node 테스트
- 수정:
  - `layouts/layout.ejs` — 언어 속성, 헤더 버튼, 언어 토글, 조건부 CSS/JS 로드, `lang`별 `<title>` 처리
  - `src/index.js` — 코드 블록 복사 버튼 등 전역 UI(또는 `42-defense.js`와 분리된 전역 스크립트)
  - `src/main.scss` — 복사 버튼/토스트 등 전역 스타일(최소한)
  - `src/index.md` — 문서 상단/버튼에서 42 Defense Story로 가는 링크(필요 시 최소 수정)
  - `docs/**` — 빌드 산출물 갱신
- 빌드/검증 환경: Node 12 호환 실행 수단을 확보해 `npm/yarn` 빌드 실행. 의존성 잠금 파일 변경은 최소화.

## 8. 콘텐츠 정확성 기준 (42 Makefile)

템플릿의 구체적 관례는 다음과 같이 고정한다.

- 컴파일러 기본값: `CC := cc`, 플래그: `CFLAGS := -Wall -Wextra -Werror`. 과제 PDF/캠퍼스 규정이 다르면 그쪽을 우선하라고 본문에 명시한다.
- 소스는 프로젝트 루트에 평면 배치한다(42의 일반적 구조와 일치). 실행 파일 템플릿 예시: `main.c`, `utils.c`, `main.h`, `bonus.c`. 라이브러리 템플릿 예시: `ft_isalpha.c`, `ft_strlen.c`, `ft_bonus.c`, `libft.h`.
- 헤더 의존성 플래그는 `CPPFLAGS`에 둔다: `-I. -MMD -MP`(라이브러리), 실행 파일 예시는 루트 헤더 기준 `-MMD -MP` + 필요 시 `-I...`.

최종 템플릿은 실제 GNU Make로 검증한 아래 동작을 만족해야 한다.

- `make` 후 다시 `make` -> 재컴파일/재링크 없음(`'app' is up to date.`).
- 헤더 `touch` 후 `make` -> 헤더에 의존하는 오브젝트만 재컴파일 + 링크.
- `make clean` -> 오브젝트와 `.d` 제거, 바이너리/아카이브 유지.
- `make fclean` -> `clean` 수행 후 바이너리/아카이브 제거, 빌드 산출물 잔여물 없음.
- `make re` -> `fclean` 후 전체 재빌드.
- `make bonus` 두 번 연속 -> 두 번째는 no-op(no-relink).
- `-MP` 제거 시 헤더 삭제 후 `make`가 `No rule to make target ...`로 실패함을 문서화.
- 라이브러리: `ar rcs $(NAME) $(OBJS)`로 생성, 별도 `ranlib` 없이 동작, 두 번째 `make` no-op.
- `.PHONY`에는 `all`, `clean`, `fclean`, `re`, `bonus`만 포함하고 `$(NAME)`은 포함하지 않음.

## 9. 검증 계획

1. **실제 make 검증**: `/tmp`에 템플릿 프로젝트를 만들어 위 콘텐츠 정확성 기준을 명령어로 확인하고, 그 결과를 본문/시뮬레이터에 반영.
2. **엔진 단위 테스트**: Node 테스트로 no-relink, 헤더 의존성 3모드, bonus naive/guarded, archive 동작, relink 감지 검증.
3. **정적 빌드 검증**: 레포 빌드 실행 후 `docs/42-defense.html`, `docs/42-defense.ko.html`, JS/CSS 자산 생성 및 기존 `docs/index.html` 링크/스타일 회귀 확인.
4. **브라우저 수동 점검**(가능한 도구로): 두 언어 페이지, 헤더/TOC, 토글, 랩 버튼, 퀴즈 정답/오답, 진행도 새로고침 유지, 복사 버튼, 모바일 폭.
5. **JS 문법**: `node --check`로 새 스크립트 검사.

## 10. 남겨둔 판단

- 구체적 문장/서사 톤, 스타일 색상/배지 디자인, 질문 문구는 구현자가 작성한다.
- Node 12 빌드 실행 수단은 구현 시 확보한다(레포 소스 구조는 유지).
- 번역 문장은 구현 시 작성한다.
