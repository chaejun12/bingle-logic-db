# 빙글(BINGLE) 회복 활동 DB · Recovery Activity Library

> 비임상 웰니스 자기점검·회복 지원용 데이터. **번아웃 진단/치료 기기 아님.**
> 버전 v0.2.0 · 상태: 검토용(전문가 내용타당도 검증 전)

## 1. 구성 파일
| 파일 | 내용 |
|---|---|
| `config.json` | 해석(resolution) 설정 — P→도메인, S→용량, C→방법 매핑, 위험 우선순위, 개인정보 원칙 |
| `groups.json` | 정도(S)×증상(P) 28그룹 지도. 내부 코드명 + 사용자 표시 문구 + COMPOSITE 라우팅 |
| `activities.json` | 회복 활동 모듈 24종 (권위 소스) |
| `activities.csv` | 위 모듈의 표 버전(리스트 필드는 `|` 구분) |
| `CHANGELOG.md` | 변경 이력 |

## 2. 3축 조합 모델
- **S (정도)** = 개입 **강도·용량**. S0/S1 관찰·초기, S2 구조화, **S3는 요구를 낮추고 안전 우선(강도 상향 아님)**.
- **P (증상)** = **회복 목표 도메인**. P0→MT, P1→EN(에너지), P2→CN(연결), P3→MS(효능감), P4→CG(인지), P5→EM(정서), P6→상위 2도메인 조합.
- **C (부담)** = **방법·프레이밍**. C1 직무요구(감정노동 포함, `moral_load` 태그), C2 직무자원 부족, C3 회복기회 부족, C4 복합, C0 탐색.

최종 프로필 예: `S2-P1-C3` = 구조화 강도 · 에너지 회복 목표 · 회복기회 부족 방식.

## 3. 그룹→활동 해석(결정론) 
```
domain = P_to_domain[P]           # 결정론
dose   = S_dose[S]                # 결정론
method = C_method[C]              # 결정론
pool   = activities.filter(domain, S in severity_bands, C in burden_affinity,
                           shift_ok(shift), duration<=remaining_time)
if risk_flag: return SF-*         # 안전 최우선
return rank(pool, prefs, past_completion, recency)[:k]
```
- **결정론(고정) 부분**: 매핑·필터·랭킹 → 같은 입력=같은 출력.
- **AI 생성 부분**: 선택된 모듈의 **설명 문장만** 개인화. 수치·활동 정의·사건은 창작 금지.
- P6/전반 소진(S2·S3-P0): 상위 2도메인에서 각 1모듈, 총 시간 상한, 안전 우선.

## 4. 활동 스키마 (activities.json)
| 필드 | 의미 |
|---|---|
| `id` | `RA-{도메인}-{번호}` |
| `name` / `user_facing_label` | 내부명 / 앱 표시명 |
| `domain` | MT·EN·CN·MS·CG·EM·SF |
| `target_symptom` | P0~P6 (SF는 CROSS) |
| `burden_affinity` | 대응 C 코드 목록 |
| `severity_bands` | 적용 S 목록 (RISK=위험신호) |
| `moral_load` | 감정노동·도덕적 부담 특화 여부 |
| `shift_conditions` | ANY/BEFORE_SHIFT/AFTER_SHIFT/AFTER_N/CONSECUTIVE/OFF/OFF_FIRST/AFTER_EVENT |
| `duration_min` | 예상 시간(분) |
| `method` / `completion_criteria` | 수행 방법 / 완료 기준 |
| `ema_pre` / `ema_post` | 활동 전후 효과 확인 문항(0~4) |
| `not_recommended` | 비추천 조건 |
| `evidence_level` | 논문기반원리 / 전문가자문필요 / 가설단계 / 안전정책 |
| `safety_note` | 안전 안내 |

## 5. 근거 & 한계
- 근거 프레임워크: JD-R(Bakker & Demerouti, 2017) · 심리적 분리(Sonnentag & Fritz, 2007; Sonnentag, 2018) · 정서 명명(Lieberman et al., 2007) · 행동활성화 · 인지 오프로딩. MBI/BAT는 증상영역 참조용이며 **문항 미복제**.
- `evidence_level`은 **원리의 출처**이지 개별 활동 효과의 입증이 아님. 대부분 가설~전문가 자문 단계.
- DOI 검증 레퍼런스 표는 별도 산출 예정(추측 금지, 검색 검증).

## 6. 개인정보
환자 이름·병동·사건 세부 등 입력 금지. 활동은 업무 범주/자기 상태만 다룸. UX에서 개인정보 입력 차단.

## 7. 확장 방법
1. 남은 라인(P3 심화, P6 조합 케이스) 모듈 추가 → `activities.json`
2. `severity_bands`/`burden_affinity`/`shift_conditions`만 채우면 해석기가 자동 라우팅
3. 검증 후 `evidence_level` 승급, `CHANGELOG.md` 기록
