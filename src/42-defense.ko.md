---
title: 42 디펜스 스토리
draft: false
collection: Get Started
layout: layout.ejs
date: 2026-12-18
autotoc: true
lang: ko
pageKind: defense
alternateUrl: /42-defense.html
alternateLabel: English
---

<div class="defense-hero">
  <div class="defense-kicker">42 Cursus · 인터랙티브 스토리</div>
  <h1>42 디펜스 스토리</h1>
  <p class="defense-lead">첫 <code>make</code>부터 동료평가 최종 보스전까지. 랩을 직접 돌리고 방어 체크를 통과하며, relink되지 않는 Makefile을 손에 넣으세요.</p>
  <div class="defense-progress-panel">
    <div class="defense-progress-top">
      <span class="defense-progress-label">방어 준비도</span>
      <strong class="defense-progress-percent" data-defense-readiness>0%</strong>
    </div>
    <div class="defense-progress-track" aria-hidden="true">
      <div class="defense-progress-fill" data-defense-progress-fill style="width: 0%"></div>
    </div>
    <p class="defense-progress-detail" data-defense-readiness-detail>랩과 방어 체크를 완료해 점수를 올리세요.</p>
    <div class="defense-hero-actions">
      <a class="defense-cta" href="#stage-1">Stage 1 시작</a>
      <button type="button" class="defense-reset" data-defense-reset>진행도 초기화</button>
    </div>
  </div>
  <div class="defense-badges-wrap">
    <span class="defense-badges-title">배지</span>
    <div class="defense-badges" data-defense-badges></div>
  </div>
</div>

# 이 스토리를 즐기는 방법

이 페이지는 Makefile 튜토리얼의 스토리 모드 업그레이드입니다. 당신은 42 동료평가를 앞둔 카뎃입니다. 각 스테이지는 평가자가 당신의 Makefile을 공격할 수 있는 한 가지 방법입니다. 두 번째 `make`, 헤더 `touch`, 두 번째 `make bonus`, 또는 아카이브 내부 확인이죠.

모든 스테이지는 세 부분으로 구성됩니다.

1. **브리핑** - 평가자가 무엇을 하고, 무엇이 일어나야 하는지 설명합니다.
2. **랩** - 작은 브라우저 시뮬레이터입니다. 페이지를 떠나지 않고 버튼을 누르고 파일을 수정하며 `make`를 실행합니다.
3. **방어 체크** - 즉시 피드백과 해설이 있는 짧은 퀴즈입니다.

진행도와 배지는 브라우저의 `localStorage`에 저장됩니다. 어디에도 전송되지 않습니다. 랩은 이 페이지의 시나리오를 결정론적으로 가르치는 시뮬레이터이며 완전한 GNU Make 파서가 아닙니다. 코드 블록은 실제 GNU Make로 검증한 진짜 Makefile입니다.

# 현실 점검: Norm과 Makefile 계약

스토리를 시작하기 전에, 흔히 퍼진 오해 하나를 정리합니다.

> **Norminette는 Makefile을 채점하지 않습니다.** 42 Norm과 Norminette는 C 소스와 헤더 파일에 적용됩니다. Makefile이 통과하는지를 결정하는 규칙은 **과제 PDF**와 **동료평가 시트**, 그리고 캠퍼스에서 통용되는 관행입니다.

따라서 "42는 Makefile에서 wildcard를 금지한다"는 말은 Norminette 규칙이 아니라 안전한 커뮤니티 관행으로 받아들이세요. 이 스토리에서는 `$(wildcard ...)`나 `$(shell find ...)` 대신 **명시적 소스 목록**(`SRCS := main.c utils.c`)을 사용합니다. 명시적 목록은 예측 가능하고 검토하기 쉬우며, 백업 파일이나 보너스 파일을 실수로 끌어들이지 않기 때문입니다. 항상 과제 PDF를 먼저 확인하세요. 플래그, 디렉터리 구조, 허용 함수, 보너스 규칙을 과제가 덮어쓸 수 있습니다.

## 42 Makefile 계약

| 규칙 또는 관행 | 동료평가에서 기대하는 동작 |
| --- | --- |
| `all` | 첫 번째 타깃이며 `$(NAME)`에 의존합니다. 보통 자체 레시피가 없습니다. |
| `$(NAME)` | 실제 파일 타깃입니다. 실행 파일을 링크하거나 아카이브를 만듭니다. `.PHONY`에 넣지 않습니다. |
| `clean` | 오브젝트 파일과 생성된 `.d` 의존성 파일을 제거합니다. 최종 출력물은 남깁니다. |
| `fclean` | `clean`을 실행하고 `$(NAME)`까지 제거합니다. |
| `re` | `fclean` 후 `all`입니다. |
| `bonus` | 보너스 소스를 `$(NAME)`에 포함해 빌드합니다. 두 번째 `make bonus`는 relink하지 않아야 합니다. |
| `.PHONY` | 유틸리티 타깃만: `all`, `clean`, `fclean`, `re`, `bonus`. `$(NAME)`은 절대 넣지 않습니다. |
| `SRCS` | wildcard나 셸 탐색이 아닌 명시적 소스 파일 목록입니다. |
| 플래그 | 이 스토리에서는 `CC := cc`, `CFLAGS := -Wall -Wextra -Werror`를 사용합니다. 과제 PDF로 확인하세요. |
| 헤더 | `-MMD -MP`, `DEPS := $(OBJS:.o=.d)`, `-include $(DEPS)`. |

<a id="stage-1"></a>
# Stage 1 — 두 번째 `make` (No-Relink 관문)

> **평가자:** "빌드 잘 됐네요. 이제 아무것도 안 건드리고 `make`를 한 번 더 칠게요. 링크 명령이 또 보이면 0점입니다."

가장 흔한 42 Makefile 실패는 **relink**입니다. Make는 타임스탬프를 기준으로 동작합니다. 실행 파일이 모든 전제조건보다 이미 최신이면 Make는 할 일이 없습니다. 당신의 임무는 의존성 그래프를 정직하게 유지하는 것입니다.

## 브리핑

- `all`은 첫 번째 타깃이어야 하고 `$(NAME)`에 의존해야 합니다. `all`에 링크 레시피를 두지 말고, Make가 타임스탬프를 비교할 수 있는 실제 파일 타깃 `$(NAME)`을 두세요.
- `$(NAME): $(OBJS)`가 실제 타깃 규칙입니다. 두 번째 `make`에서 Make는 `$(NAME)`이 모든 `.o`보다 최신임을 확인하고 아무것도 실행하지 않습니다.
- `$(NAME)`을 `.PHONY`에 넣지 마세요. 그러면 Make가 실행 파일을 절대 최신 파일로 보지 않아 매 `make`마다 relink합니다.
- `$@`는 타깃, `$<`는 첫 번째 전제조건, `$^`는 모든 전제조건입니다. 경로가 바뀌거나 오브젝트가 추가되어도 레시피가 깨지지 않도록 자동 변수를 사용하세요.

```makefile
NAME := app
CC := cc
CFLAGS := -Wall -Wextra -Werror
SRCS := main.c utils.c
OBJS := $(SRCS:.c=.o)

all: $(NAME)

$(NAME): $(OBJS)
	$(CC) $(CFLAGS) $^ -o $@

%.o: %.c
	$(CC) $(CFLAGS) -c $< -o $@

clean:
	rm -f $(OBJS)

fclean: clean
	rm -f $(NAME)

re: fclean all

.PHONY: all clean fclean re
```

모든 것이 최신이면 `all`에 레시피가 없기 때문에 `make`는 `make: Nothing to be done for 'all'.`을 출력합니다. `make app`을 직접 실행하면 `'app' is up to date.`를 출력합니다. 어느 쪽이든 컴파일과 링크 명령은 실행되지 않아야 합니다.

> **함정 점검:** `.PHONY: $(NAME)`을 넣으면 링크 명령이 매번 실행됩니다. 그것을 지우고 랩을 다시 시도하세요.

<div class="defense-lab" data-lab="relink"></div>

<div class="defense-quiz" data-quiz="stage-1"></div>

<a id="stage-2"></a>
# Stage 2 — 헤더 히드라 (자동 의존성)

> **평가자:** "`main.h` 한 줄을 바꿨어요. 오브젝트가 눈치챘나요? 이제 헤더를 지워 볼게요 — Make가 당황하나요?"

## 브리핑

헤더 추적이 없으면 오브젝트 파일은 자기 `.c` 파일에만 의존합니다. `main.h`가 바뀌어도 `main.o`는 다시 빌드되지 않아 실행 파일이 오래된 상태가 됩니다. `-MMD`를 켜면 GCC가 컴파일의 부산물로 각 오브젝트 옆에 작은 의존성 파일을 만듭니다.

```makefile
# main.d, generated when main.c is compiled with -MMD -MP
main.o: main.c main.h
main.h:
```

이 `.d` 파일은 그 자체로 유효한 Make 문법입니다. `main.o`가 `main.c`와 `main.h`에 의존한다고 말합니다. 마지막 줄은 `-MP`가 추가한 더미 규칙입니다.

- `-MMD`는 `.d` 파일을 생성하며 시스템 헤더는 제외합니다. 그래서 `/usr/include` 내부 변화를 쫓지 않고 내 프로젝트 헤더 변화에만 반응합니다.
- `-MP`는 각 헤더마다 빈 더미 규칙을 추가합니다. 헤더를 삭제해도 Make가 `No rule to make target 'main.h', needed by 'main.o'.`로 멈추지 않습니다. 대신 더미 규칙 덕분에 Make는 컴파일 단계로 진행합니다. 소스가 여전히 없는 헤더를 include하면 컴파일러가 실제 missing header 오류를 보고합니다. include를 제거했다면 오브젝트가 정상 재컴파일되고 `.d`도 새로 생성됩니다.
- `DEPS := $(OBJS:.o=.d)`로 의존성 파일 이름을 만듭니다.
- 마지막에 `-include $(DEPS)`를 둡니다. 맨 앞의 `-`는 첫 빌드에서 아직 없는 `.d` 파일을 무시합니다. 일반 `include`는 첫 컴파일이 `.d`를 만들기 전에 실패합니다.
- `clean`은 `.d` 파일도 지워야 합니다.

```makefile
NAME := app
CC := cc
CFLAGS := -Wall -Wextra -Werror
CPPFLAGS := -MMD -MP
SRCS := main.c utils.c
OBJS := $(SRCS:.c=.o)
DEPS := $(OBJS:.o=.d)

all: $(NAME)

$(NAME): $(OBJS)
	$(CC) $(CFLAGS) $^ -o $@

%.o: %.c
	$(CC) $(CPPFLAGS) $(CFLAGS) -c $< -o $@

clean:
	rm -f $(OBJS) $(DEPS)

fclean: clean
	rm -f $(NAME)

re: fclean all

.PHONY: all clean fclean re

-include $(DEPS)
```

헤더가 하위 디렉터리(예: `include/main.h`)에 있다면 `CPPFLAGS`에 `-Iinclude`를 추가하세요. 그러면 `-MMD`가 컴파일러가 보는 경로로 의존성을 기록합니다.

> **touch 테스트:** 의존성 추적이 켜져 있으면 `main.h`를 수정했을 때 그 헤더를 include한 오브젝트만 재컴파일되고 링크됩니다. 추적이 꺼져 있으면 `make`는 가만히 있고 실행 파일만 낡아 갑니다.

<div class="defense-lab" data-lab="header"></div>

<div class="defense-quiz" data-quiz="stage-2"></div>

<a id="stage-3"></a>
# Stage 3 — 보너스 Relink 함정

> **평가자:** "보너스 파트가 좋네요. `make bonus`를 칠게요. 한 번 더. 왜 링크가 두 번 됐죠?"

## 브리핑

너무 많은 Makefile에 등장하는 순진한 bonus 규칙입니다.

```makefile
BONUS_OBJS := $(BONUS_SRCS:.c=.o)

bonus: $(OBJS) $(BONUS_OBJS)
	$(CC) $(CFLAGS) $^ -o $(NAME)
```

타깃은 `bonus`인데 레시피는 `$(NAME)`을 만듭니다. `bonus`라는 파일은 절대 생기지 않습니다. Make는 `bonus` 파일을 찾지 못하고 **매번** 타깃이 오래됐다고 판단합니다. 따라서 `make bonus`를 칠 때마다 링크 명령이 실행됩니다. `.PHONY: bonus`를 추가하면 그 동작을 명시할 뿐 고치지 못합니다. `$(NAME)`을 `.PHONY`에 넣어서 "고치려" 하지 마세요. Stage 1의 relink 버그가 생깁니다.

안전한 패턴은 `bonus`를 얇은 phony 진입점으로 두고, `BONUS=1`을 넘겨 실제 `$(NAME)` 타깃에 위임합니다.

```makefile
NAME := app
CC := cc
CFLAGS := -Wall -Wextra -Werror
CPPFLAGS := -MMD -MP

MANDATORY_SRCS := main.c utils.c
BONUS_SRCS := bonus.c

ifeq ($(BONUS),1)
SRCS := $(MANDATORY_SRCS) $(BONUS_SRCS)
else
SRCS := $(MANDATORY_SRCS)
endif

OBJS := $(SRCS:.c=.o)
ALL_OBJS := $(MANDATORY_SRCS:.c=.o) $(BONUS_SRCS:.c=.o)
DEPS := $(ALL_OBJS:.o=.d)

all: $(NAME)

bonus:
	$(MAKE) BONUS=1 $(NAME)

$(NAME): $(OBJS)
	$(CC) $(CFLAGS) $^ -o $@

%.o: %.c
	$(CC) $(CPPFLAGS) $(CFLAGS) -c $< -o $@

clean:
	rm -f $(ALL_OBJS) $(DEPS)

fclean: clean
	rm -f $(NAME)

re: fclean all

.PHONY: all bonus clean fclean re

-include $(DEPS)
```

두 번째 `make bonus`가 버티는 이유:

- `bonus` 자체는 `bonus`라는 파일을 만들지 않으므로 매번 실행되는 것이 정상입니다. 다만 그 레시피는 서브메이크만 시작합니다.
- 서브메이크는 `BONUS=1`로 실행되어 `OBJS`에 필수와 보너스 오브젝트가 모두 들어갑니다. 실제 `$(NAME)` 파일 규칙이 타임스탬프를 비교합니다. 첫 보너스 빌드 후 `$(NAME)`이 모든 오브젝트보다 최신이므로 두 번째 서브메이크는 `'app' is up to date.`를 출력하고 링크 레시피를 실행하지 않습니다.
- `ALL_OBJS`와 `DEPS`는 필수와 보너스 산출물을 조건 없이 모두 나열합니다. 그래서 `BONUS`가 설정되지 않았어도 `make clean`과 `make fclean`이 보너스 오브젝트와 `.d` 파일을 지웁니다.
- 리터럴 `make`가 아니라 `$(MAKE)`를 사용하세요. `-n`, `-j` 같은 플래그와 jobserver 정보가 서브메이크로 전달됩니다.

> **보너스 코드 주의:** 이 분리는 필수 소스가 보너스 소스 없이도 컴파일·링크된다고 가정합니다. 보너스 함수가 선택적 추가 기능일 때 흔한 구조입니다. 필수 코드가 보너스 함수를 호출한다면 과제 PDF에 맞게 소스 분리나 조건부 컴파일을 조정하세요.

<div class="defense-lab" data-lab="bonus"></div>

<div class="defense-quiz" data-quiz="stage-3"></div>

<a id="stage-4"></a>
# Stage 4 — 아카이브 금고 (`ar rcs`)

> **평가자:** "`libft.a` 보여주세요. 그다음 `make bonus`. 그다음 `ar -t`."

## 브리핑

정적 라이브러리는 오브젝트 파일의 아카이브입니다. 42의 고전 명령은 다음과 같습니다.

```makefile
$(NAME): $(OBJS)
	ar rcs $@ $^
```

`ar rcs`의 플래그는:

- `r` - 아카이브의 멤버를 삽입하거나 교체합니다.
- `c` - 아카이브가 없으면 생성합니다.
- `s` - 아카이브 심볼 인덱스를 씁니다. `s`가 이미 인덱스를 쓰므로 보통 별도의 `ranlib`은 필요 없습니다. 많은 가이드가 여전히 `ranlib`을 보여주지만, `ar rcs`를 쓸 때는 중복일 뿐 해롭지는 않습니다.

아카이브 특유의 함정 두 가지:

- `ar rcs`는 나열한 오브젝트를 추가하거나 교체할 뿐입니다. `SRCS`에서 소스 파일을 뺐는데 기존 아카이브를 남겨 두면, 깨끗하게 다시 빌드(`fclean` 또는 `re`)하기 전까지 예전 멤버가 안에 남을 수 있습니다.
- 아카이브 타깃도 실제 파일이므로 no-relink 논리는 실행 파일과 똑같이 동작합니다. `all: $(NAME)`, `$(NAME): $(OBJS)`, 그리고 `.PHONY: $(NAME)` 금지입니다.

```makefile
NAME := libft.a
CC := cc
CFLAGS := -Wall -Wextra -Werror
CPPFLAGS := -I. -MMD -MP

MANDATORY_SRCS := ft_isalpha.c ft_strlen.c
BONUS_SRCS := ft_bonus.c

ifeq ($(BONUS),1)
SRCS := $(MANDATORY_SRCS) $(BONUS_SRCS)
else
SRCS := $(MANDATORY_SRCS)
endif

OBJS := $(SRCS:.c=.o)
ALL_OBJS := $(MANDATORY_SRCS:.c=.o) $(BONUS_SRCS:.c=.o)
DEPS := $(ALL_OBJS:.o=.d)

all: $(NAME)

bonus:
	$(MAKE) BONUS=1 $(NAME)

$(NAME): $(OBJS)
	ar rcs $@ $^

%.o: %.c
	$(CC) $(CPPFLAGS) $(CFLAGS) -c $< -o $@

clean:
	rm -f $(ALL_OBJS) $(DEPS)

fclean: clean
	rm -f $(NAME)

re: fclean all

.PHONY: all bonus clean fclean re

-include $(DEPS)
```

<div class="defense-lab" data-lab="archive"></div>

<div class="defense-quiz" data-quiz="stage-4"></div>

<a id="stage-5"></a>
# Stage 5 — 평가실 (최종 보스)

> **평가자:** "워밍업 끝. 속사포로 갑니다. 한 줄을 가리킬 테니 무슨 일이 벌어지는지 설명해 보세요."

최종 보스 질문에 답한 뒤, 아래 두 템플릿을 복사해서 시작점으로 쓰세요. 모든 코드 블록에서 복사 버튼을 사용할 수 있습니다.

<div class="defense-quiz" data-quiz="final-boss"></div>

## 최종 템플릿: 실행 파일

```makefile
NAME := app
CC := cc
CFLAGS := -Wall -Wextra -Werror
CPPFLAGS := -MMD -MP

MANDATORY_SRCS := main.c utils.c
BONUS_SRCS := bonus.c

ifeq ($(BONUS),1)
SRCS := $(MANDATORY_SRCS) $(BONUS_SRCS)
else
SRCS := $(MANDATORY_SRCS)
endif

OBJS := $(SRCS:.c=.o)
ALL_OBJS := $(MANDATORY_SRCS:.c=.o) $(BONUS_SRCS:.c=.o)
DEPS := $(ALL_OBJS:.o=.d)

all: $(NAME)

bonus:
	$(MAKE) BONUS=1 $(NAME)

$(NAME): $(OBJS)
	$(CC) $(CFLAGS) $^ -o $@

%.o: %.c
	$(CC) $(CPPFLAGS) $(CFLAGS) -c $< -o $@

clean:
	rm -f $(ALL_OBJS) $(DEPS)

fclean: clean
	rm -f $(NAME)

re: fclean all

.PHONY: all bonus clean fclean re

-include $(DEPS)
```

## 최종 템플릿: 정적 라이브러리

```makefile
NAME := libft.a
CC := cc
CFLAGS := -Wall -Wextra -Werror
CPPFLAGS := -I. -MMD -MP

MANDATORY_SRCS := ft_isalpha.c ft_strlen.c
BONUS_SRCS := ft_bonus.c

ifeq ($(BONUS),1)
SRCS := $(MANDATORY_SRCS) $(BONUS_SRCS)
else
SRCS := $(MANDATORY_SRCS)
endif

OBJS := $(SRCS:.c=.o)
ALL_OBJS := $(MANDATORY_SRCS:.c=.o) $(BONUS_SRCS:.c=.o)
DEPS := $(ALL_OBJS:.o=.d)

all: $(NAME)

bonus:
	$(MAKE) BONUS=1 $(NAME)

$(NAME): $(OBJS)
	ar rcs $@ $^

%.o: %.c
	$(CC) $(CPPFLAGS) $(CFLAGS) -c $< -o $@

clean:
	rm -f $(ALL_OBJS) $(DEPS)

fclean: clean
	rm -f $(NAME)

re: fclean all

.PHONY: all bonus clean fclean re

-include $(DEPS)
```

## 제출 전 체크리스트

- Makefile이 프로젝트 루트에 있고 `all`이 첫 번째 타깃입니다.
- `SRCS`는 명시적 목록이며 wildcard나 `$(shell find ...)`가 없습니다.
- `CC := cc`, `CFLAGS := -Wall -Wextra -Werror`입니다(과제 PDF가 다르면 그쪽 우선).
- `$(NAME)`은 실제 파일 타깃이고 `.PHONY`에 없습니다.
- `.PHONY`에는 유틸리티 타깃만 있습니다(`all`, `clean`, `fclean`, `re`, 필요 시 `bonus`).
- 컴파일 규칙에 `-MMD -MP`가 있고 `-include $(DEPS)`로 의존성을 포함합니다.
- `clean`은 보너스 오브젝트를 포함한 모든 `.o`와 `.d`를 제거합니다.
- `fclean`은 `clean`을 실행하고 실행 파일 또는 아카이브를 제거합니다.
- `re`는 `fclean all`입니다.
- `make`를 두 번 실행해도 relink하지 않습니다.
- `touch main.h && make`는 영향을 받는 오브젝트를 재컴파일하고 다시 링크합니다.
- `make bonus`를 두 번 실행하면 두 번째는 relink하지 않습니다.
- `make fclean` 후 `.o`, `.d`, 실행 파일, 아카이브가 남지 않습니다.

## 평가자의 명령 스크립트

제출 전에 직접 실행해 보세요.

```shell
make && make
touch main.h && make
make bonus && make bonus
make clean
make fclean
```

기대 결과: 첫 `make`는 빌드합니다. 두 번째는 `Nothing to be done for 'all'.`을 출력합니다. 헤더를 touch하면 의존하는 오브젝트만 재컴파일되고 링크됩니다. 두 번째 `make bonus`는 링크하지 않습니다. `clean`은 최종 출력물을 남기고, `fclean`은 그것까지 제거합니다.
