(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.DefenseData = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var strings = {
    en: {
      actions: {
        make: 'Run make',
        makeBonus: 'Run make bonus',
        clean: 'Run make clean',
        fclean: 'Run make fclean',
        resetLab: 'Reset lab',
        editFile: 'Edit {file}',
        deleteFile: 'Delete {file}',
        restoreFile: 'Restore {file}'
      },
      labs: {
        relink: {
          title: 'Relink Lab',
          description: 'Run make twice and watch whether the link step runs again.'
        },
        header: {
          title: 'Header Lab',
          description: 'Switch dependency tracking and edit or delete main.h.',
          inspectD: 'Inspect main.d',
          dFileTitle: 'main.d contents',
          dFileEmpty: '(main.d has not been generated yet)'
        },
        bonus: {
          title: 'Bonus Lab',
          description: 'Run make bonus twice and compare naive vs guarded rules.'
        },
        archive: {
          title: 'Archive Lab',
          description: 'Build libft.a with ar rcs and watch the archive members.',
          membersTitle: 'Archive members (ar -t libft.a)',
          membersEmpty: '(libft.a does not exist yet)'
        }
      },
      settings: {
        depMode: 'Header dependency mode',
        depModeOff: 'off (no header tracking)',
        depModeMmd: '-MMD only',
        depModeMmdMp: '-MMD -MP',
        bonusMode: 'Bonus rule style',
        bonusModeGuarded: 'Guarded (BONUS=1 sub-make)',
        bonusModeNaive: 'Naive (always links)',
        phonyName: 'Sabotage: .PHONY: $(NAME)'
      },
      files: {
        title: 'Files',
        present: 'present',
        missing: 'missing'
      },
      metrics: {
        title: 'Build counters',
        compiles: 'Compiles',
        links: 'Links',
        archives: 'Archive updates',
        relinks: 'Relinks'
      },
      log: {
        title: 'Terminal output',
        empty: 'Run a make command to see the output.'
      },
      status: {
        complete: 'Lab complete — this Makefile passed the defense.',
        incomplete: 'Lab not complete yet. Keep poking the build.',
        relink: 'Relink detected! A link ran again without an input change.',
        stale: 'Stale build: a header changed, but Make did not rebuild the object.',
        error: 'Make stopped with an error.',
        safe: 'Nothing to rebuild — no relink.'
      },
      quiz: {
        title: 'Defense Check',
        solvedLabel: 'Solved',
        correct: 'Correct.',
        incorrect: 'Not quite. Try again.',
        explanation: 'Why:',
        solvedCount: '{done}/{total} solved',
        complete: 'Defense Check passed.',
        incomplete: 'Answer every question correctly to clear this check.',
        tryAgain: 'Try another answer.'
      },
      progress: {
        title: 'Defense Readiness',
        completed: '{done} of {total} items complete',
        badgeTitle: 'Badges',
        locked: 'Locked',
        earned: 'Earned',
        stageClear: 'Stage clear',
        stageInProgress: 'In progress'
      },
      badges: {
        'relink-slayer': {
          name: 'Relink Slayer',
          description: 'Survived two make runs without a relink.'
        },
        'header-hunter': {
          name: 'Header Hunter',
          description: 'Tracked a header change and rebuilt only what depended on it.'
        },
        'bonus-breaker': {
          name: 'Bonus Breaker',
          description: 'Made the second make bonus do nothing.'
        },
        'archive-keeper': {
          name: 'Archive Keeper',
          description: 'Built libft.a with ar rcs and kept it repeatable.'
        },
        '42-survivor': {
          name: '42 Survivor',
          description: 'Cleared the story and the evaluation room.'
        }
      },
      reset: {
        button: 'Reset progress',
        confirm: 'Reset all progress, badges, and lab states?'
      }
    },
    ko: {
      actions: {
        make: 'make 실행',
        makeBonus: 'make bonus 실행',
        clean: 'make clean 실행',
        fclean: 'make fclean 실행',
        resetLab: '랩 초기화',
        editFile: '{file} 편집',
        deleteFile: '{file} 삭제',
        restoreFile: '{file} 복원'
      },
      labs: {
        relink: {
          title: 'Relink 랩',
          description: 'make를 두 번 실행해 링크가 다시 도는지 확인하세요.'
        },
        header: {
          title: '헤더 랩',
          description: '의존성 추적 모드를 바꾸고 main.h를 편집하거나 삭제하세요.',
          inspectD: 'main.d 확인',
          dFileTitle: 'main.d 내용',
          dFileEmpty: '(아직 main.d가 생성되지 않았습니다)'
        },
        bonus: {
          title: '보너스 랩',
          description: 'make bonus를 두 번 실행하며 순진한 규칙과 안전한 규칙을 비교하세요.'
        },
        archive: {
          title: '아카이브 랩',
          description: 'ar rcs로 libft.a를 만들며 아카이브 멤버를 확인하세요.',
          membersTitle: '아카이브 멤버 (ar -t libft.a)',
          membersEmpty: '(아직 libft.a가 없습니다)'
        }
      },
      settings: {
        depMode: '헤더 의존성 모드',
        depModeOff: '끄기 (헤더 추적 없음)',
        depModeMmd: '-MMD만 사용',
        depModeMmdMp: '-MMD -MP',
        bonusMode: '보너스 규칙 스타일',
        bonusModeGuarded: '안전한 패턴 (BONUS=1 서브메이크)',
        bonusModeNaive: '순진한 패턴 (항상 링크)',
        phonyName: '사보타주: .PHONY: $(NAME)'
      },
      files: {
        title: '파일',
        present: '있음',
        missing: '없음'
      },
      metrics: {
        title: '빌드 카운터',
        compiles: '컴파일',
        links: '링크',
        archives: '아카이브 갱신',
        relinks: 'Relink'
      },
      log: {
        title: '터미널 출력',
        empty: 'make 명령을 실행하면 여기에 출력이 나타납니다.'
      },
      status: {
        complete: '랩 완료 — 이 Makefile은 방어에 성공했습니다.',
        incomplete: '아직 완료되지 않았습니다. 빌드를 계속 건드려 보세요.',
        relink: 'Relink 감지! 입력이 바뀌지 않았는데 링크가 다시 실행되었습니다.',
        stale: '오래된 빌드: 헤더가 바뀌었지만 Make가 오브젝트를 다시 빌드하지 않았습니다.',
        error: 'Make가 오류로 멈췄습니다.',
        safe: '다시 빌드할 것이 없습니다 — relink 없음.'
      },
      quiz: {
        title: '방어 체크',
        solvedLabel: '정답',
        correct: '정답입니다.',
        incorrect: '아쉽네요. 다시 시도해 보세요.',
        explanation: '이유:',
        solvedCount: '{total}개 중 {done}개 정답',
        complete: '방어 체크 통과.',
        incomplete: '모든 질문에 정답을 맞혀야 이 체크를 통과합니다.',
        tryAgain: '다른 답을 골라 보세요.'
      },
      progress: {
        title: '방어 준비도',
        completed: '전체 {total}개 항목 중 {done}개 완료',
        badgeTitle: '배지',
        locked: '잠김',
        earned: '획득',
        stageClear: '스테이지 클리어',
        stageInProgress: '진행 중'
      },
      badges: {
        'relink-slayer': {
          name: 'Relink 학살자',
          description: 'relink 없이 make를 두 번 실행했습니다.'
        },
        'header-hunter': {
          name: '헤더 사냥꾼',
          description: '헤더 변경을 추적해 의존하는 오브젝트만 다시 빌드했습니다.'
        },
        'bonus-breaker': {
          name: '보너스 격파자',
          description: '두 번째 make bonus가 아무 일도 하지 않게 만들었습니다.'
        },
        'archive-keeper': {
          name: '아카이브 수호자',
          description: 'ar rcs로 libft.a를 만들고 반복 가능한 상태로 유지했습니다.'
        },
        '42-survivor': {
          name: '42 생존자',
          description: '스토리와 평가실을 모두 통과했습니다.'
        }
      },
      reset: {
        button: '진행도 초기화',
        confirm: '모든 진행도, 배지, 랩 상태를 초기화할까요?'
      }
    }
  };

  var quizzes = {
    'stage-1': {
      items: [
        {
          id: 'stage-1-q1',
          answer: 2,
          en: {
            prompt: 'Which target must never appear under .PHONY?',
            options: [
              'all',
              'clean',
              '$(NAME)',
              're'
            ],
            explain: 'Marking the executable target phony tells Make it is never a real up-to-date file, so the link recipe runs on every make — a relink.'
          },
          ko: {
            prompt: '.PHONY에 절대 넣으면 안 되는 타깃은 무엇인가요?',
            options: [
              'all',
              'clean',
              '$(NAME)',
              're'
            ],
            explain: '실행 파일 타깃을 phony로 선언하면 Make가 항상 최신 파일이 아니라고 판단해 make마다 링크 레시피를 실행합니다. 바로 relink입니다.'
          }
        },
        {
          id: 'stage-1-q2',
          answer: 1,
          en: {
            prompt: 'You run make, it succeeds, and you immediately run make again without changing any file. What should happen?',
            options: [
              'Every object file and the executable are rebuilt.',
              'Make reports there is nothing to be done and runs no commands.',
              'Make deletes the executable and links it again.',
              'Make always relinks because all is a target.'
            ],
            explain: 'Make compares timestamps. The executable is newer than its prerequisites, and a well-written all has no recipe of its own, so nothing runs.'
          },
          ko: {
            prompt: 'make가 성공한 직후 아무 파일도 수정하지 않고 다시 make를 실행했습니다. 어떻게 되어야 하나요?',
            options: [
              '모든 오브젝트 파일과 실행 파일을 다시 빌드한다.',
              'Make가 할 일이 없다고 출력하고 아무 명령도 실행하지 않는다.',
              '실행 파일을 지우고 다시 링크한다.',
              'all이 타깃이므로 항상 relink한다.'
            ],
            explain: 'Make는 타임스탬프를 비교합니다. 실행 파일이 전제조건보다 최신이고, 잘 작성된 all에는 자체 레시피가 없으므로 아무것도 실행되지 않습니다.'
          }
        },
        {
          id: 'stage-1-q3',
          answer: 0,
          en: {
            prompt: 'In the link rule $(CC) $(CFLAGS) $^ -o $@, what do $@, $<, and $^ mean?',
            options: [
              '$@ is the target, $< is the first prerequisite, $^ is all prerequisites.',
              '$@ is the first prerequisite, $< is all prerequisites, $^ is the target.',
              '$@ is all prerequisites, $< is the target, $^ is the first prerequisite.',
              '$@ is the recipe, $< is the shell, $^ is the environment.'
            ],
            explain: 'Automatic variables: $@ names the target, $< the first prerequisite, and $^ every prerequisite.'
          },
          ko: {
            prompt: '링크 규칙 $(CC) $(CFLAGS) $^ -o $@에서 $@, $<, $^의 의미는?',
            options: [
              '$@는 타깃, $<는 첫 번째 전제조건, $^는 모든 전제조건이다.',
              '$@는 첫 번째 전제조건, $<는 모든 전제조건, $^는 타깃이다.',
              '$@는 모든 전제조건, $<는 타깃, $^는 첫 번째 전제조건이다.',
              '$@는 레시피, $<는 셸, $^는 환경 변수다.'
            ],
            explain: '자동 변수에서 $@는 타깃 이름, $<는 첫 번째 전제조건, $^는 모든 전제조건을 뜻합니다.'
          }
        }
      ]
    },
    'stage-2': {
      items: [
        {
          id: 'stage-2-q1',
          answer: 2,
          en: {
            prompt: 'What does -MP add to the generated .d file?',
            options: [
              'A copy of every system header.',
              'A recipe that deletes stale object files.',
              "Empty dummy rules for headers, so deleting a header does not trigger Make's 'No rule to make target' error.",
              'A command that runs Norminette on headers.'
            ],
            explain: 'For each header dependency, -MP emits a dummy target such as main.h: with no prerequisites or recipe. If the header disappears, Make no longer stops with a missing-rule error.'
          },
          ko: {
            prompt: '생성되는 .d 파일에 -MP가 추가하는 것은?',
            options: [
              '모든 시스템 헤더의 복사본',
              '오래된 오브젝트를 지우는 레시피',
              "헤더용 빈 더미 규칙 — 헤더를 삭제해도 Make의 'No rule to make target' 오류를 막아 준다.",
              '헤더에 Norminette를 실행하는 명령'
            ],
            explain: '-MP는 헤더 의존성마다 main.h:처럼 전제조건도 레시피도 없는 더미 타깃을 만듭니다. 헤더가 사라져도 Make가 규칙 없음 오류로 멈추지 않습니다.'
          }
        },
        {
          id: 'stage-2-q2',
          answer: 1,
          en: {
            prompt: 'You compile with -MMD. What is inside main.d?',
            options: [
              'Binary machine code for main.c.',
              'Make rules describing that main.o depends on main.c and the headers it includes.',
              'Only the compiler warning messages.',
              'A backup copy of main.c.'
            ],
            explain: '-MMD generates a small Makefile snippet as a side effect of compilation. It lists the object dependencies so a later header edit rebuilds the object.'
          },
          ko: {
            prompt: '-MMD로 컴파일하면 main.d 안에는 무엇이 들어 있나요?',
            options: [
              'main.c의 기계어 코드',
              'main.o가 main.c와 포함한 헤더에 의존한다는 Make 규칙',
              '컴파일러 경고 메시지만',
              'main.c의 백업 복사본'
            ],
            explain: '-MMD는 컴파일의 부산물로 작은 Makefile 조각을 만듭니다. 오브젝트가 소스와 사용자 헤더에 의존함을 적어 두어, 나중에 헤더를 수정하면 오브젝트를 다시 빌드하게 합니다.'
          }
        },
        {
          id: 'stage-2-q3',
          answer: 1,
          en: {
            prompt: 'Why write -include $(DEPS) instead of include $(DEPS)?',
            options: [
              'The leading dash turns the line into a comment.',
              'On the first build the .d files do not exist yet; -include ignores those missing files instead of failing.',
              'include is not valid GNU Make syntax.',
              'It forces every header to become phony.'
            ],
            explain: 'include fails if a file is missing; -include silently skips missing files. First build has no .d files yet, so the dash avoids an error.'
          },
          ko: {
            prompt: 'include $(DEPS) 대신 -include $(DEPS)를 쓰는 이유는?',
            options: [
              '맨 앞의 -가 그 줄을 주석으로 만든다.',
              '첫 빌드에는 .d 파일이 아직 없으므로, -include는 없는 파일을 오류 없이 건너뛴다.',
              'include는 GNU Make 문법이 아니다.',
              '모든 헤더를 phony로 강제한다.'
            ],
            explain: 'include는 파일이 없으면 실패하지만, -include는 없는 파일을 조용히 넘어갑니다. 첫 빌드에는 .d가 없으니 -를 붙여 불필요한 오류를 막습니다.'
          }
        }
      ]
    },
    'stage-3': {
      items: [
        {
          id: 'stage-3-q1',
          answer: 0,
          en: {
            prompt: 'Why does a naive bonus rule relink on every make bonus?',
            options: [
              'The recipe never creates a file named bonus, so Make considers the target out of date every time.',
              '$^ always expands to every file in the directory.',
              '.PHONY deletes the executable before linking.',
              'bonus.c gets a fresh timestamp on every run.'
            ],
            explain: 'Make decides whether to run a recipe by looking for the target file. No bonus file is ever created, so a recipe whose target is bonus runs on every invocation.'
          },
          ko: {
            prompt: '순진한 bonus 규칙이 make bonus마다 relink하는 이유는?',
            options: [
              '레시피가 bonus라는 파일을 만들지 않으므로 Make가 매번 타깃을 오래된 것으로 본다.',
              '$^는 항상 디렉터리의 모든 파일로 확장된다.',
              '.PHONY가 링크 전에 실행 파일을 삭제한다.',
              'bonus.c의 타임스탬프가 매번 새로워진다.'
            ],
            explain: 'Make는 타깃 파일이 있는지 보고 레시피 실행 여부를 정합니다. bonus 파일은 만들어지지 않으므로 타깃이 bonus인 레시피는 매번 실행됩니다.'
          }
        },
        {
          id: 'stage-3-q2',
          answer: 1,
          en: {
            prompt: 'How does the guarded pattern make a second make bonus a no-op?',
            options: [
              'It deletes bonus.o after every link.',
              'It runs a sub-make with BONUS=1 and lets the real $(NAME) target compare timestamps, so no recipe runs when nothing changed.',
              'It marks both bonus and $(NAME) as .PHONY.',
              'It runs touch $(NAME) at the end.'
            ],
            explain: 'The bonus target stays phony, but it delegates to $(MAKE) BONUS=1 $(NAME). The executable target itself is a real file, so the second sub-make sees it is up to date.'
          },
          ko: {
            prompt: '안전한 패턴에서 두 번째 make bonus가 아무 일도 하지 않게 되는 원리는?',
            options: [
              '링크 후마다 bonus.o를 삭제한다.',
              'BONUS=1로 서브메이크를 실행하되 실제 $(NAME) 타깃이 타임스탬프를 비교하게 두어, 변경이 없으면 레시피가 실행되지 않는다.',
              'bonus와 $(NAME)을 모두 .PHONY로 선언한다.',
              '끝에 touch $(NAME)을 실행한다.'
            ],
            explain: 'bonus 타깃은 phony로 두되 $(MAKE) BONUS=1 $(NAME)에 위임합니다. 실행 파일 타깃은 실제 파일이므로 두 번째 서브메이크는 최신 상태임을 확인합니다.'
          }
        },
        {
          id: 'stage-3-q3',
          answer: 1,
          en: {
            prompt: 'When bonus sources exist, what must clean remove?',
            options: [
              'Only main.o.',
              'All mandatory and bonus object files, plus all generated .d files.',
              'The executable and the Makefile.',
              'Only .d files.'
            ],
            explain: 'clean should return the tree to a state with no compiled objects or dependency files. fclean then also removes the executable/archive.'
          },
          ko: {
            prompt: '보너스 소스가 있을 때 clean이 지워야 하는 것은?',
            options: [
              'main.o만',
              '필수와 보너스 오브젝트 파일 전부, 그리고 생성된 모든 .d 파일',
              '실행 파일과 Makefile',
              '.d 파일만'
            ],
            explain: 'clean은 컴파일된 오브젝트와 의존성 파일이 없는 상태로 되돌려야 합니다. 그다음 fclean이 실행 파일/아카이브까지 제거합니다.'
          }
        }
      ]
    },
    'stage-4': {
      items: [
        {
          id: 'stage-4-q1',
          answer: 1,
          en: {
            prompt: 'In ar rcs $(NAME) $(OBJS), what does the s flag do?',
            options: [
              'Strips symbols from every object.',
              'Writes the archive symbol index, so a separate ranlib is generally unnecessary.',
              'Sorts source files alphabetically.',
              'Prints the archive contents.'
            ],
            explain: 'ar rcs means replace/insert (r), create if needed (c), and write an index (s). Because s writes the index, ranlib is usually redundant.'
          },
          ko: {
            prompt: 'ar rcs $(NAME) $(OBJS)에서 s 플래그의 역할은?',
            options: [
              '모든 오브젝트에서 심볼을 제거한다.',
              '아카이브 심볼 인덱스를 기록하므로 보통 별도의 ranlib이 필요 없다.',
              '소스 파일을 알파벳순으로 정렬한다.',
              '아카이브 내용을 출력한다.'
            ],
            explain: 'ar rcs는 교체/삽입(r), 없으면 생성(c), 인덱스 작성(s)을 뜻합니다. s가 인덱스를 쓰므로 ranlib은 보통 중복입니다.'
          }
        },
        {
          id: 'stage-4-q2',
          answer: 0,
          en: {
            prompt: 'Why must fclean remove libft.a (in addition to clean)?',
            options: [
              'clean only removes objects and .d files; fclean is the rule that removes the built archive.',
              'ar rcs deletes the archive automatically.',
              '.PHONY targets cannot delete object files.',
              'ranlib requires an existing archive.'
            ],
            explain: 'The conventional split: clean removes build intermediates, fclean removes those and the final output. For a library, that final output is the .a archive.'
          },
          ko: {
            prompt: 'fclean이 clean과 별도로 libft.a까지 지워야 하는 이유는?',
            options: [
              'clean은 오브젝트와 .d만 지우고, fclean이 빌드된 아카이브까지 지우는 규칙이다.',
              'ar rcs가 아카이브를 자동으로 삭제한다.',
              '.PHONY 타깃은 오브젝트를 지울 수 없다.',
              'ranlib은 기존 아카이브가 있어야 한다.'
            ],
            explain: '관례적으로 clean은 중간 산출물을, fclean은 중간 산출물과 최종 결과물을 지웁니다. 라이브러리에서는 최종 결과물이 .a 아카이브입니다.'
          }
        },
        {
          id: 'stage-4-q3',
          answer: 1,
          en: {
            prompt: 'You remove ft_strlen.c from SRCS, keep the old object and archive, and run make. What can happen?',
            options: [
              'ar rcs removes every unlisted member automatically, so nothing stale remains.',
              'The old ft_strlen.o member can remain inside the archive until you rebuild from a clean state (fclean then make).',
              'Make refuses to run because SRCS changed.',
              'The archive becomes empty.'
            ],
            explain: 'ar rcs adds or replaces the objects you list; it does not remove members you stop listing. A clean rebuild (fclean or re) prevents stale members.'
          },
          ko: {
            prompt: 'SRCS에서 ft_strlen.c를 빼고 기존 오브젝트와 아카이브를 남긴 채 make를 실행하면?',
            options: [
              'ar rcs가 목록에 없는 멤버를 자동으로 지우므로 오래된 멤버가 남지 않는다.',
              'fclean 후 다시 빌드하기 전까지 ft_strlen.o 멤버가 아카이브에 남을 수 있다.',
              'SRCS가 바뀌었으므로 Make가 실행을 거부한다.',
              '아카이브가 비워진다.'
            ],
            explain: 'ar rcs는 나열한 오브젝트를 추가/교체할 뿐, 목록에서 빠진 멤버를 지우지 않습니다. fclean이나 re로 깨끗이 다시 빌드하면 오래된 멤버를 막을 수 있습니다.'
          }
        }
      ]
    },
    'final-boss': {
      items: [
        {
          id: 'final-boss-q1',
          answer: 1,
          en: {
            prompt: 'You touch main.h in a project compiled with -MMD -MP, then run make. What should happen?',
            options: [
              'Nothing; headers are not tracked.',
              'main.o recompiles and the executable relinks; unrelated objects do not need to recompile.',
              'Every .c file recompiles even without including main.h.',
              'Make deletes main.h.'
            ],
            explain: 'The generated .d file makes main.o depend on main.h, so its timestamp change triggers only the affected object and then the link.'
          },
          ko: {
            prompt: '-MMD -MP로 컴파일한 프로젝트에서 main.h를 touch한 뒤 make를 실행하면?',
            options: [
              '아무 일도 없다. 헤더는 추적되지 않는다.',
              'main.o가 재컴파일되고 실행 파일이 다시 링크된다. main.h를 포함하지 않은 오브젝트는 재컴파일할 필요가 없다.',
              'main.h를 포함하지 않아도 모든 .c 파일이 재컴파일된다.',
              'Make가 main.h를 삭제한다.'
            ],
            explain: '생성된 .d 파일이 main.o가 main.h에 의존하게 하므로, 헤더 타임스탬프가 바뀌면 영향받는 오브젝트만 재컴파일되고 이어서 링크됩니다.'
          }
        },
        {
          id: 'final-boss-q2',
          answer: 0,
          en: {
            prompt: 'A file named clean exists in the project root, and clean is not in .PHONY. What happens when you run make clean?',
            options: [
              'Make sees the clean file as up to date and runs no commands.',
              'Make always deletes objects because clean is a reserved word.',
              'Make runs the recipe twice.',
              'Make refuses to start because clean is a reserved target.'
            ],
            explain: 'Make targets are file names by default. If a file named clean exists and there are no prerequisites newer than it, Make treats the target as up to date. .PHONY: clean prevents this.'
          },
          ko: {
            prompt: '프로젝트 루트에 clean이라는 파일이 있고 clean이 .PHONY에 없다면 make clean은?',
            options: [
              'Make가 clean 파일을 최신으로 보고 아무 명령도 실행하지 않는다.',
              'clean은 예약어이므로 항상 오브젝트를 지운다.',
              '레시피를 두 번 실행한다.',
              'clean이 예약 타깃이라 실행을 거부한다.'
            ],
            explain: 'Make 타깃은 기본적으로 파일 이름입니다. clean 파일이 있고 더 최신인 전제조건이 없으면 최신으로 판단해 레시피를 실행하지 않습니다. .PHONY: clean이 이를 막아 줍니다.'
          }
        },
        {
          id: 'final-boss-q3',
          answer: 1,
          en: {
            prompt: 'You delete main.h (still included by main.c) in a project built with -MMD but without -MP, then run make. What happens?',
            options: [
              'Make succeeds and silently skips the object.',
              "Make stops with No rule to make target 'main.h', needed by 'main.o'.",
              'Make recreates main.h from .d.',
              'Make ignores the deleted header because -MMD excludes headers.'
            ],
            explain: 'Without -MP, the .d file makes main.o depend on a header that has no rule and does not exist. Make stops before compiling. -MP adds a dummy rule for that header.'
          },
          ko: {
            prompt: '-MMD만 쓰고 -MP는 쓰지 않은 프로젝트에서 main.h를 삭제한 뒤(main.c는 여전히 include) make를 실행하면?',
            options: [
              'Make가 성공하고 해당 오브젝트를 조용히 건너뛴다.',
              "Make가 No rule to make target 'main.h', needed by 'main.o' 오류로 멈춘다.",
              'Make가 .d에서 main.h를 다시 만든다.',
              '-MMD는 헤더를 제외하므로 삭제된 헤더를 무시한다.'
            ],
            explain: '-MP가 없으면 .d 파일이 main.o를 존재하지도 않고 규칙도 없는 헤더에 의존하게 합니다. Make는 컴파일 전에 멈춥니다. -MP는 그 헤더에 더미 규칙을 추가합니다.'
          }
        },
        {
          id: 'final-boss-q4',
          answer: 0,
          en: {
            prompt: 'What is the difference between SRCS := $(A) $(B) and SRCS = $(A) $(B)?',
            options: [
              ':= expands the right-hand side immediately; = stores a recursive definition that expands each time SRCS is used.',
              ':= is only for command-line variables.',
              '= expands immediately; := expands when used.',
              'They are identical in every situation.'
            ],
            explain: 'Simply expanded (:=) captures the current value. Recursive (=) re-expands when referenced, so later changes to A or B affect SRCS.'
          },
          ko: {
            prompt: 'SRCS := $(A) $(B)와 SRCS = $(A) $(B)의 차이는?',
            options: [
              ':=는 오른쪽을 즉시 확장하고, =는 SRCS를 사용할 때마다 확장하는 재귀 정의를 저장한다.',
              ':=는 명령줄 변수에만 쓴다.',
              '=가 즉시 확장되고 :=는 사용할 때 확장한다.',
              '모든 상황에서 동일하다.'
            ],
            explain: '단순 확장(:=)은 현재 값을 고정합니다. 재귀 확장(=)은 참조할 때 다시 확장하므로, 나중에 A나 B가 바뀌면 SRCS에도 반영됩니다.'
          }
        },
        {
          id: 'final-boss-q5',
          answer: 2,
          en: {
            prompt: 'What does the automatic variable $? expand to?',
            options: [
              'All prerequisites.',
              'The target name.',
              'Only the prerequisites newer than the target.',
              'The first prerequisite.'
            ],
            explain: '$? lists prerequisites newer than the target; when the target does not exist, all prerequisites are considered newer.'
          },
          ko: {
            prompt: '자동 변수 $?는 무엇으로 확장되나요?',
            options: [
              '모든 전제조건',
              '타깃 이름',
              '타깃보다 최신인 전제조건만',
              '첫 번째 전제조건'
            ],
            explain: '$?는 타깃보다 최신인 전제조건을 나열합니다. 타깃이 없으면 모든 전제조건이 최신으로 간주됩니다.'
          }
        },
        {
          id: 'final-boss-q6',
          answer: 0,
          en: {
            prompt: 'In a conventional 42 Makefile, what does re: fclean all do?',
            options: [
              'Runs the fclean prerequisites and then all, rebuilding from a clean state.',
              'Only renames the executable.',
              'Deletes the Makefile.',
              'Runs all first and then fclean.'
            ],
            explain: 're has no recipe; it delegates through prerequisites. fclean runs first (left to right), then all rebuilds the project.'
          },
          ko: {
            prompt: '관례적인 42 Makefile에서 re: fclean all은 무엇을 하나요?',
            options: [
              'fclean 전제조건을 실행한 뒤 all로 깨끗한 상태에서 다시 빌드한다.',
              '실행 파일 이름만 바꾼다.',
              'Makefile을 삭제한다.',
              'all을 먼저 실행한 뒤 fclean을 실행한다.'
            ],
            explain: 're에는 레시피가 없고 전제조건으로 위임합니다. 왼쪽부터 fclean을 실행한 뒤 all이 프로젝트를 다시 빌드합니다.'
          }
        },
        {
          id: 'final-boss-q7',
          answer: 1,
          en: {
            prompt: 'Why should a recursive recipe use $(MAKE) instead of the literal word make?',
            options: [
              '$(MAKE) is just a shorter spelling of make with no behavioral difference.',
              'It tells Make this is a recursive invocation, so flags and jobserver information are passed to the sub-make.',
              'It runs the sub-make in a brand-new shell without flags.',
              'It prevents the sub-make from reading the Makefile.'
            ],
            explain: 'Using $(MAKE) marks the recipe line for recursive make: flags such as -n and -j propagate, and the line still runs under make -n as expected.'
          },
          ko: {
            prompt: '재귀 레시피에서 make 대신 $(MAKE)를 써야 하는 이유는?',
            options: [
              '$(MAKE)는 동작 차이 없이 make를 짧게 쓴 것일 뿐이다.',
              '이 줄이 재귀 호출임을 Make에 알려 flags와 jobserver 정보를 서브메이크에 전달한다.',
              'flags 없이 완전히 새로운 셸에서 서브메이크를 실행한다.',
              '서브메이크가 Makefile을 읽지 못하게 한다.'
            ],
            explain: '$(MAKE)를 쓰면 재귀 make 줄로 인식되어 -n, -j 같은 flags와 변수 오버라이드가 전달되고, make -n에서도 예상대로 동작합니다.'
          }
        },
        {
          id: 'final-boss-q8',
          answer: 1,
          en: {
            prompt: 'Which warning flags do the C templates in this story use for the 42 contract?',
            options: [
              '-O2 -g',
              '-Wall -Wextra -Werror',
              '-Wno-error -w',
              '-std=c89 -pedantic'
            ],
            explain: "This story's templates use -Wall -Wextra -Werror. Always check your subject PDF first, because project-specific requirements (compiler, flags, allowed functions) take precedence."
          },
          ko: {
            prompt: '이 스토리의 C 템플릿이 42 계약에 따라 사용하는 경고 플래그는?',
            options: [
              '-O2 -g',
              '-Wall -Wextra -Werror',
              '-Wno-error -w',
              '-std=c89 -pedantic'
            ],
            explain: '이 스토리의 템플릿은 -Wall -Wextra -Werror를 사용합니다. 컴파일러, 플래그, 허용 함수 등 과제별 요구사항은 과제 PDF를 먼저 확인하세요.'
          }
        }
      ]
    }
  };

  var stages = [
    {
      id: 'stage-1',
      labId: 'relink',
      badge: 'relink-slayer',
      items: ['lab-relink', 'stage-1-q1', 'stage-1-q2', 'stage-1-q3']
    },
    {
      id: 'stage-2',
      labId: 'header',
      badge: 'header-hunter',
      items: ['lab-header', 'stage-2-q1', 'stage-2-q2', 'stage-2-q3']
    },
    {
      id: 'stage-3',
      labId: 'bonus',
      badge: 'bonus-breaker',
      items: ['lab-bonus', 'stage-3-q1', 'stage-3-q2', 'stage-3-q3']
    },
    {
      id: 'stage-4',
      labId: 'archive',
      badge: 'archive-keeper',
      items: ['lab-archive', 'stage-4-q1', 'stage-4-q2', 'stage-4-q3']
    },
    {
      id: 'stage-5',
      labId: null,
      badge: '42-survivor',
      items: [
        'final-boss-q1',
        'final-boss-q2',
        'final-boss-q3',
        'final-boss-q4',
        'final-boss-q5',
        'final-boss-q6',
        'final-boss-q7',
        'final-boss-q8'
      ]
    }
  ];

  var allItemIds = [];
  stages.forEach(function (stage) {
    stage.items.forEach(function (item) {
      if (allItemIds.indexOf(item) === -1) {
        allItemIds.push(item);
      }
    });
  });

  var badges = [
    { id: 'relink-slayer', items: stages[0].items.slice() },
    { id: 'header-hunter', items: stages[1].items.slice() },
    { id: 'bonus-breaker', items: stages[2].items.slice() },
    { id: 'archive-keeper', items: stages[3].items.slice() },
    { id: '42-survivor', items: allItemIds.slice() }
  ];

  return {
    strings: strings,
    quizzes: quizzes,
    stages: stages,
    badges: badges,
    allItemIds: allItemIds
  };
});
