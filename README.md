# 빙글(BINGLE) 회복 활동 DB · Recovery Activity Library

> 비임상 웰니스 자기점검·회복 지원용 데이터. **번아웃 진단/치료 기기 아님.**
> 버전 v0.3.0 · 상태: 검토용(전문가 내용타당도 검증 전)

**📖 웹 익스플로러:** <https://chaejun12.github.io/bingle-logic-db/>
— 3축 조합 시뮬레이터, 28그룹 지도, 활동 24종 상세, 근거 DOI 링크를 브라우저에서 바로 볼 수 있습니다.

## 1. 구성 파일

| 파일 | 내용 |
|---|---|
| `config.json` | 해석 설정(P→도메인, S→용량, C→방법) + EMA 계층 포인터 |
| `groups.json` | 정도(S)×증상(P) 28그룹 지도 |
| `activities.json` | 회복 활동 모듈 24종 + **각 활동 evidence 블록(근거논문·DOI·기대효과·앱적용)** |
| `activities.csv` | 위 모듈의 표 버전(references/expected_effect/app_application 열 포함) |
| `ema.json` | **EMA 독립 측정 계층 정의(도메인 아님, 전 구간 공통 적용)** |
| `references.json` | 검증된 근거 6종(DOI 웹검증 완료) |
| `CHANGELOG.md` | 변경 이력 |
| `index.html`, `assets/` | 웹 익스플로러(정적 사이트) |

## 2. EMA는 도메인이 아니라 '계층'이다 (중요)

- `MT`(P0 유지)는 **활동의 종류(도메인)** 이고, `EMA`는 **모든 활동·모든 S구간에 공통으로 붙는 측정 계층**이다.
- 그래서 `activities.json`의 `domain` 필드에는 EMA를 쓰지 않는다. EMA는 각 활동의 `ema_pre`/`ema_post` + `ema.json`의 트리거(시점·신호·사건 기반)로 구현된다.
- EMA는 S0~S3 **전 구간**, MT/EN/CN/MS/CG/EM/SF **전 도메인**에 적용된다. 자세한 규칙은 `ema.json` 참조.
- 순간 상태(EMA)는 초기검사 점수를 **덮어쓰지 않고** 분리 저장한다.

## 3. 3축 조합 모델

- **S(정도)** = 개입 강도·용량. S3는 요구를 낮추고 안전 우선(강도 상향 아님).
- **P(증상)** = 회복 목표 도메인. P0→MT, P1→EN, P2→CN, P3→MS, P4→CG, P5→EM, P6→상위 2도메인.
- **C(부담)** = 방법·프레이밍. C1 직무요구(감정노동 포함, moral_load), C2 직무자원 부족, C3 회복기회 부족, C4 복합, C0 탐색.

## 4. 활동 evidence 블록

각 활동에 다음이 추가됨:

- `evidence.references` : 근거논문 key + 인용 + DOI (references.json과 연결)
- `evidence.expected_effect` : 기대 효과(원리 기반/가설 구분)
- `evidence.app_application` : 앱 내 적용 방법(노출 시점·개인정보 차단·안전 연결)

## 5. 근거 (DOI 검증 완료)

- JD-R: Bakker & Demerouti (2017), JOHP 22(3), 273-285. doi:10.1037/ocp0000056
- 심리적 분리/mastery/control: Sonnentag & Fritz (2007), JOHP 12(3), 204-221. doi:10.1037/1076-8998.12.3.204
- 정서 명명: Lieberman et al. (2007), Psychological Science 18(5), 421-428. doi:10.1111/j.1467-9280.2007.01916.x
- 짧은 낮잠(야간): 20분 낮잠 수면관성 회피, PubMed 36703614
- 간호사 낮잠: van Woerkom et al. (2021), J Nurs Manag 29. doi:10.1111/jonm.13172
- EMA: Shiffman, Stone & Hufford (2008), Annu Rev Clin Psychol 4, 1-32. doi:10.1146/annurev.clinpsy.3.022806.091415
- MBI/BAT는 증상영역 참조용이며 **문항 미복제**.

⚠️ evidence_level은 **원리의 근거 수준**이지 개별 마이크로 활동 효과의 입증이 아님. 대부분 가설~전문가 자문 단계.

## 6. 알려진 수정 필요

- `RA-EN-01` 낮잠 길이: 20분(수면관성 회피) vs ≥120분(야간 누적피로 회복)로 근거가 상반됨 → 앱에서 사용자 선택 분기 권장.

## 7. 개인정보

환자 이름·병동·사건 세부 입력 금지. 업무 범주/자기 상태만 다룸.

---

## 8. 웹 익스플로러 (사이트)

`index.html` + `assets/`는 이 저장소의 JSON을 **런타임에 그대로 읽어** 그리는 정적 사이트다.
빌드 단계·프레임워크·CDN·의존성이 없다. 데이터 사본을 따로 두지 않으므로 JSON을 고치면 화면이 바로 따라온다.

### 구성

| 섹션 | 하는 일 | 읽는 데이터 |
|---|---|---|
| 3축 모델 | S/P/C 축 정의를 표로 | `config.json`, `groups.json` |
| **추천 시뮬레이터** | `resolution_pseudocode`를 실제로 실행. 필터 단계별 통과 수를 그대로 노출 | 전부 |
| 28그룹 지도 | S×P 격자, 클릭 시 시뮬레이터에 적용 | `groups.json` |
| 활동 24종 | 검색·필터, 카드/표 전환, 상세 모달 | `activities.json` |
| 커버리지 | 도메인×S 활동 수 히트맵, 근거 수준 분포 | `activities.json` |
| EMA 계층 | 측정 유형·설계 규칙·점수 분리 | `ema.json` |
| 근거 | DOI 링크 표 | `references.json` |

### 로컬에서 보기

저장소 폴더에서 정적 서버를 하나 띄운다:

```bash
python -m http.server 8000
```

그 뒤 <http://localhost:8000> 을 연다.
`index.html`을 파일로 직접(`file://`) 열면 브라우저가 로컬 파일 읽기를 막기 때문에 동작하지 않는다 —
이 경우 화면에 안내가 뜬다.

### 데이터를 고친 뒤

루트의 `.json` 파일이 **단일 원본(source of truth)** 이고, 사이트는 그 파일을 직접 읽는다.
빌드하거나 다시 생성할 것이 없다 — 저장하고 새로고침하면 끝이다.
스키마(필드 이름·구조)를 바꿨을 때만 `assets/js/app.js`를 함께 손보면 된다.

### 색상

차트·격자 색은 임의로 고른 값이 아니라 검증된 팔레트를 쓴다.

- 도메인 7종(MT·EN·CN·MS·CG·EM·SF) = 카테고리 슬롯 1–7 고정 순서. 인접쌍 기준 CVD ΔE 9.1(light)/8.4(dark), 정상시야 ΔE 19.6/19.3으로 통과.
  전체쌍(all-pairs) 기준으로는 3슬롯을 넘으면 통과할 수 없으므로, **도메인 색은 항상 도메인 코드·이름 텍스트와 함께** 표시하고 색만으로 구분을 요구하지 않는다.
- S0→S3 격자 = 파랑 단일 색상 ordinal 램프(`#86b6ef → #5598e7 → #2a78d6 → #184f95`). 밝기 단조·인접 ΔL·표면 대비 모두 통과.
- 커버리지 히트맵 = 파랑 sequential 램프, 0은 색이 아니라 빈 칸 스타일로 구분.
- 모든 표는 카드/격자와 동등한 **표 보기**를 함께 제공한다(색에 의존하지 않는 경로).
- light/dark 두 모드 각각 별도로 선택된 값이며 자동 반전이 아니다.

### 접근성

- 키보드만으로 전체 조작 가능(격자 칸·히트맵 칸 포함), 포커스 링 표시.
- 색은 언제나 텍스트 라벨과 중복 인코딩.
- `prefers-reduced-motion` 존중, 인쇄 스타일 포함.
- 본문은 한국어, `lang="ko"`.

## 9. GitHub Pages 배포

Settings → Pages → Source를 **Deploy from a branch**, 브랜치 `main` / 폴더 `/ (root)`로 두면
<https://chaejun12.github.io/bingle-logic-db/> 로 게시된다. `.nojekyll` 파일이 있어 Jekyll 처리를 건너뛴다.
