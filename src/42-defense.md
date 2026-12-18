---
title: 42 Defense Story
draft: false
collection: Get Started
layout: layout.ejs
date: 2026-12-18
autotoc: true
lang: en
pageKind: defense
alternateUrl: /42-defense.ko.html
alternateLabel: 한국어
---

<div class="defense-hero">
  <div class="defense-kicker">42 Cursus · Interactive Story</div>
  <h1>42 Defense Story</h1>
  <p class="defense-lead">From your first <code>make</code> to the peer-evaluation boss fight. Run the labs, survive the Defense Checks, and walk out with Makefiles that do not relink.</p>
  <div class="defense-progress-panel">
    <div class="defense-progress-top">
      <span class="defense-progress-label">Defense Readiness</span>
      <strong class="defense-progress-percent" data-defense-readiness>0%</strong>
    </div>
    <div class="defense-progress-track" aria-hidden="true">
      <div class="defense-progress-fill" data-defense-progress-fill style="width: 0%"></div>
    </div>
    <p class="defense-progress-detail" data-defense-readiness-detail>Complete labs and Defense Checks to raise your score.</p>
    <div class="defense-hero-actions">
      <a class="defense-cta" href="#stage-1">Start Stage 1</a>
      <button type="button" class="defense-reset" data-defense-reset>Reset progress</button>
    </div>
  </div>
  <div class="defense-badges-wrap">
    <span class="defense-badges-title">Badges</span>
    <div class="defense-badges" data-defense-badges></div>
  </div>
</div>

# How This Story Works

This is a story-mode upgrade for the Makefile tutorial. You are a 42 cadet heading into peer evaluation. Each stage is one attack an evaluator can use on your Makefile: a second `make`, a `touch` on a header, a second `make bonus`, or a look inside your archive.

Every stage has three parts:

1. **Briefing** - what the evaluator does and what must happen.
2. **Lab** - a small browser simulator. Click buttons, edit files, and run `make` without leaving the page.
3. **Defense Check** - quick questions with immediate feedback and explanations.

Your progress and badges are stored in your browser's `localStorage`. Nothing is sent anywhere. The labs are deterministic teaching simulators for the scenarios on this page, not a full GNU Make parser; the code blocks are real Makefiles that were checked against GNU Make.

# Reality Check: Norm vs. the Makefile Contract

Before the story starts, let us clear up a common piece of internet folklore.

> **Norminette does not grade Makefiles.** The 42 Norm and Norminette apply to C source and header files. The rules that decide whether your Makefile passes come from your **subject PDF** and the **peer-evaluation sheet** - plus the campus habits that make evaluation predictable.

So when you read that "42 forbids wildcard in Makefiles," treat that as a safe community convention, not a Norminette rule. In this story we use **explicit source lists** (`SRCS := main.c utils.c`) instead of `$(wildcard ...)` or `$(shell find ...)` because an explicit list is predictable, easy to audit, and never picks up a stray backup or bonus file. Always check your subject PDF first: it can override flags, directory layout, allowed functions, and bonus rules.

## The 42 Makefile Contract

| Rule or habit | What a peer evaluator expects |
| --- | --- |
| `all` | First target, depends on `$(NAME)`, usually has no recipe of its own. |
| `$(NAME)` | A real file target. Links the executable or creates the archive. Never in `.PHONY`. |
| `clean` | Removes object files and generated `.d` dependency files. Keeps the final output. |
| `fclean` | Runs `clean` and also removes `$(NAME)`. |
| `re` | `fclean` followed by `all`. |
| `bonus` | Builds bonus sources into `$(NAME)`; a second `make bonus` must not relink. |
| `.PHONY` | Utility targets only: `all`, `clean`, `fclean`, `re`, `bonus`. Never `$(NAME)`. |
| `SRCS` | Explicitly listed source files, not wildcard or shell discovery. |
| Flags | `CC := cc` and `CFLAGS := -Wall -Wextra -Werror` in this story. Confirm against your PDF. |
| Headers | `-MMD -MP`, `DEPS := $(OBJS:.o=.d)`, and `-include $(DEPS)`. |

<a id="stage-1"></a>
# Stage 1 — The Second `make` (No-Relink Gate)

> **The evaluator:** "Nice build. Now I will run `make` again without touching anything. If I see that link command a second time, you score zero."

This is the most common 42 Makefile failure: **relinking**. Make is built around timestamps. If the executable is already newer than every prerequisite, Make has nothing to do. Your job is to keep the dependency graph honest.

## Briefing

- `all` should be the first target and should depend on `$(NAME)`. Do not give `all` a recipe that links - let `$(NAME)` be the file target that Make can compare by timestamp.
- `$(NAME): $(OBJS)` is the real target rule. On a second `make`, Make sees that `$(NAME)` is newer than every `.o` file and runs nothing.
- Do not list `$(NAME)` in `.PHONY`. That tells Make the executable is never a real up-to-date file, so every `make` relinks.
- `$@` is the target, `$<` is the first prerequisite, and `$^` is all prerequisites. Use them so path changes and extra objects do not break your recipe.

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

When everything is already up to date, `make` prints `make: Nothing to be done for 'all'.` because `all` has no recipe. If you run `make app` explicitly, Make prints `'app' is up to date.` Either way, no compile and no link command should run.

> **Trap check:** If you put `.PHONY: $(NAME)` in the file, the link command runs every time. Delete it and try the lab again.

<div class="defense-lab" data-lab="relink"></div>

<div class="defense-quiz" data-quiz="stage-1"></div>

<a id="stage-2"></a>
# Stage 2 — The Header Hydra (Automatic Dependencies)

> **The evaluator:** "I changed a line in `main.h`. Did your objects notice? Now I deleted the header - does Make panic?"

## Briefing

Without header tracking, an object file only depends on its `.c` file. If `main.h` changes, `main.o` is not rebuilt and your executable is stale. Turning on `-MMD` fixes that: GCC writes a small dependency file next to each object as a side effect of compilation.

```makefile
# main.d, generated when main.c is compiled with -MMD -MP
main.o: main.c main.h
main.h:
```

That `.d` file is itself valid Make syntax. It says `main.o` depends on `main.c` and `main.h`. The last line is a dummy rule added by `-MP`.

- `-MMD` generates `.d` files and excludes system headers, so your build reacts to your headers without chasing changes inside `/usr/include`.
- `-MP` adds an empty dummy rule for each header. If a header is deleted, Make no longer stops with `No rule to make target 'main.h', needed by 'main.o'.` Instead, the dummy rule lets Make proceed to the compile step; if the source still includes the missing header, the compiler reports the real missing-header error. If you removed the include, the object recompiles cleanly and regenerates `.d`.
- `DEPS := $(OBJS:.o=.d)` derives the dependency filenames.
- Use `-include $(DEPS)` at the end. The leading `-` ignores missing `.d` files on the first build; plain `include` would fail before the first compile creates them.
- `clean` must remove `.d` files too.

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

If your headers live in a subdirectory (for example `include/main.h`), add `-Iinclude` to `CPPFLAGS`. `-MMD` will then record the dependency path as the compiler sees it.

> **Touch test:** With dependency tracking on, editing `main.h` should recompile only the objects that include it, then relink. With tracking off, `make` sits still while your binary rots.

<div class="defense-lab" data-lab="header"></div>

<div class="defense-quiz" data-quiz="stage-2"></div>

<a id="stage-3"></a>
# Stage 3 — The Bonus Relink Trap

> **The evaluator:** "Your bonus part looks good. Let me run `make bonus`. And again. Why did it link twice?"

## Briefing

Here is the naive bonus rule that shows up in too many Makefiles:

```makefile
BONUS_OBJS := $(BONUS_SRCS:.c=.o)

bonus: $(OBJS) $(BONUS_OBJS)
	$(CC) $(CFLAGS) $^ -o $(NAME)
```

The target is `bonus`, but the recipe creates `$(NAME)` - never a file named `bonus`. Make looks for a file named `bonus`, does not find one, and considers the target out of date **every time**. So every `make bonus` runs the link command. Adding `.PHONY: bonus` makes that behavior explicit; it does not fix it. Never "fix" it by adding `$(NAME)` to `.PHONY`, which creates the Stage 1 relink bug.

The guarded pattern keeps `bonus` as a thin, phony entry point that delegates to the real `$(NAME)` target with `BONUS=1`:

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

Why this survives the second `make bonus`:

- `bonus` itself is expected to run every time because it does not create a file named `bonus`. That is fine; its recipe only starts a sub-make.
- The sub-make runs with `BONUS=1`, so `OBJS` includes both mandatory and bonus objects. It checks the real `$(NAME)` file rule, which compares timestamps. After the first bonus build, `$(NAME)` is newer than all objects, so the second sub-make prints `'app' is up to date.` and runs no link recipe.
- `ALL_OBJS` and `DEPS` list both mandatory and bonus artifacts unconditionally. That way `make clean` and `make fclean` remove bonus objects and `.d` files even when `BONUS` is not set.
- Use `$(MAKE)`, not the literal word `make`, so flags such as `-n` and `-j` and the jobserver propagate to the sub-make.

> **Bonus code caveat:** This split assumes your mandatory sources still compile and link without bonus sources, which is typical for optional extra functions. If mandatory code calls a bonus function, adjust the source split or conditional compilation according to your subject PDF.

<div class="defense-lab" data-lab="bonus"></div>

<div class="defense-quiz" data-quiz="stage-3"></div>

<a id="stage-4"></a>
# Stage 4 — The Archive Vault (`ar rcs`)

> **The evaluator:** "Show me `libft.a`. Then `make bonus`. Then `ar -t`."

## Briefing

A static library is an archive of object files. The classic 42 command is:

```makefile
$(NAME): $(OBJS)
	ar rcs $@ $^
```

The flags in `ar rcs` are:

- `r` - insert or replace members in the archive.
- `c` - create the archive if it does not exist.
- `s` - write the archive symbol index. Because `s` already writes the index, a separate `ranlib` is usually unnecessary. Some guides still show `ranlib`; it is harmless but redundant when you use `ar rcs`.

Two archive-specific pitfalls:

- `ar rcs` only adds or replaces the objects you list. If you remove a source file from `SRCS` but keep the old archive, the old member can stay inside until you rebuild from a clean state (`fclean` or `re`).
- The archive target is a real file, so the no-relink logic works exactly like the executable: `all: $(NAME)`, `$(NAME): $(OBJS)`, and no `.PHONY: $(NAME)`.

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
# Stage 5 — The Evaluation Room (Final Boss)

> **The evaluator:** "No more warm-ups. Rapid fire. I will point at a line and you explain what happens."

Answer the Final Boss questions, then keep the two templates below as your copy-paste starting point. Use the Copy button on any code block.

<div class="defense-quiz" data-quiz="final-boss"></div>

## Final Template: Executable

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

## Final Template: Static Library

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

## Submission Checklist

- Makefile is at the project root, and `all` is the first target.
- `SRCS` is an explicit list; no wildcard or `$(shell find ...)`.
- `CC := cc`, `CFLAGS := -Wall -Wextra -Werror` (subject PDF wins if it says otherwise).
- `$(NAME)` is a real file target and is not in `.PHONY`.
- `.PHONY` lists only utility targets (`all`, `clean`, `fclean`, `re`, and `bonus` if present).
- Compile rules use `-MMD -MP`; `DEPS` is included with `-include $(DEPS)`.
- `clean` removes all object files and all `.d` files, including bonus ones.
- `fclean` runs `clean` and removes the executable or archive.
- `re` is `fclean all`.
- `make` twice does not relink.
- `touch main.h && make` rebuilds the affected object and relinks.
- `make bonus` twice does not relink on the second run.
- `make fclean` leaves no `.o`, `.d`, executable, or archive behind.

## The Evaluator's Command Script

Run these yourself before you submit:

```shell
make && make
touch main.h && make
make bonus && make bonus
make clean
make fclean
```

Expected: the first `make` builds; the second prints `Nothing to be done for 'all'.`; touching the header rebuilds only dependent objects and relinks; the second `make bonus` does no link; `clean` leaves the final output; `fclean` removes it.
