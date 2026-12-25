# 놀 롤링페이퍼

우리 반이 함께 쓰는 롤링페이퍼. 주소는 <https://rollingpaper.knolquiz.com>입니다.

- 선생님이 만들 때 받는 방식을 고릅니다: 학생마다 한 병, 고른 학생에게만, 반 전체가 한 병.
- 학생은 받는 사람마다 한 장씩 쓰고 스티커를 붙입니다. 친구에게는 쓴 사람이 보이지 않고, 담임 선생님에게는 보입니다.
- 생일, 학기말, 졸업, 전학, 칭찬 같은 상황별 참고 문구를 읽어 보게 하고(글에 바로 붙지는 않습니다), 너무 짧거나, 참고 문구나 다른 글과 똑같으면 저장 전에 한 번 더 묻습니다. 막지는 않습니다.
- 공개하는 선생님이 종이학 유리병, 종이꽃 꽃다발, 종이별 밤하늘, 종이 장식 트리 중 하나를 고르고, 받는 학생은 그 연출로 봅니다.
- 쓴 날짜는 전체로 또는 글마다 따로 보이거나 숨깁니다. 족자 모습, 글 차례, 글 길이, 스티커도 고를 수 있습니다.
- 선생님은 쓰기 멈추기, 학생별 쓰기 제한, 자동 승인, 이름 공개, 로그인 없이 쓰는 링크를 켜고 끌 수 있습니다. 처음에는 모두 꺼져 있습니다.
- 선생님이 확인한 글만 정한 날에 열립니다. 글이 적은 학생은 선생님에게만 알려 줍니다.
- 선생님이 지우지 않으면 학급과 학생 계정이 있는 동안 남습니다. A4로 인쇄할 수 있습니다.

## 구조

빌드 없는 정적 사이트입니다. `docs/`가 그대로 공개됩니다(GitHub Pages의 `main` / `docs`).

| 파일 | 하는 일 |
|---|---|
| `docs/app.mjs` | 화면과 동작 |
| `docs/core.mjs` | 화면 없이 검사하는 규칙 |
| `docs/api.mjs` | 놀스토리 서버 호출 |
| `docs/art.mjs`, `docs/art/` | 코드로 그린 정지 그림과 스티커. `scripts/stills.mjs`, `scripts/stickers.mjs`로 다시 그린다 |
| `docs/jar.mjs`, `docs/crane.mjs` | 받은 글을 여는 3D 유리병 장면. 그 화면에서만 불러온다 |
| `docs/bouquet.mjs` | 종이꽃 꽃다발의 포장지, 줄기, 잎, 안개꽃. 꽃송이는 `crane.mjs`가 그린다 |
| `docs/night.mjs` | 종이별 밤하늘의 하늘, 달, 언덕, 별자리와 빛. 종이별은 `crane.mjs`가 그린다 |
| `docs/tree.mjs` | 크리스마스 트리, 전구, 선물 상자와 눈 내리는 창. 걸린 장식은 `crane.mjs`가 그린다 |
| `docs/fold.mjs`, `docs/sound.mjs` | 저장한 글이 종이학, 종이꽃, 종이별, 종이 장식으로 접히는 움직임, 코드로 만든 소리(처음에는 꺼짐) |
| `docs/vendor/three.mjs` | three.js 0.188.0에서 쓰는 부분만 묶은 파일(MIT, 고지 동봉) |
| `docs/fonts/` | Pretendard, 놀스토리 손글씨(나눔펜 변환본). 둘 다 SIL OFL, 고지 파일 동봉 |
| `docs/knol-login.mjs` | 놀 시리즈 공통 로그인창(리듬 산타에서 가져옴) |

로그인과 저장은 `LUCKYBRIDGE/new-knolstory`의 `/api/v1/rolling`이 맡습니다. 계약은 그 저장소의 `docs/architecture/rollingpaper-account.md`에 있습니다. 이 저장소에는 비밀번호, 계정 ID, 학생 글이 없습니다.

## 실행과 검사

```bash
npm test
npm run serve
npm run demo   # 로그인 없이 모든 화면 보기. 주소는 scripts/demo.mjs 첫머리에 있다
```

로컬 서버로 시험할 때는 브라우저 `localStorage`의 `rolling-story-origin`에 `http://localhost:<포트>`를 넣습니다. localhost에서만 읽습니다.

## 공개 순서

1. 놀스토리의 DB 변경, API, 웹, Edge를 배포하고 `rolling-origin`으로 켭니다.
2. 이 저장소의 Pages를 켜고 `docs/CNAME`과 DNS에 주소를 연결합니다.
3. 놀퀴즈 홈과 서비스 전환 메뉴에 링크를 넣습니다.

스티커와 선생님 설정은 서버에 `057-rollingpaper-options.sql`이 있어야 보입니다. 서버가 `stickers:true`를 주지 않으면 화면이 알아서 숨깁니다.

뒤로 미룬 것: 답장, 교실 TV 슬라이드쇼, 타임캡슐.
