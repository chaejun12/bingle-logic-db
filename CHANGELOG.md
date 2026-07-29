# CHANGELOG

## v0.3.0 (검토용)
- 확정: **EMA는 도메인이 아니라 독립 측정 계층** — `activities.json`의 `domain`에 EMA를 쓰지 않고, 각 활동의 `ema_pre`/`ema_post` + 트리거로 구현. S0~S3 전 구간·전 도메인 공통 적용
- 확정: 순간 상태(EMA) 점수와 초기검사 점수를 **분리 저장**(EMA가 초기 점수를 덮어쓰지 않음)
- 추가: `ema.json` — 측정 유형 4종(활동 전후/시점/신호/사건), 설계 규칙, 점수 계층 4단, 고위험 처리
- 추가: `references.json` — DOI 웹검증 완료된 근거 6종(JDR·DETACH·AFFECT·NAP_NIGHT·NAP_NURSE·EMA)
- 추가: 활동 24종 전체에 `evidence` 블록(근거논문 key+인용+DOI / 기대효과 / 앱 적용 방법)
- 추가: `config.json`에 `evidence_levels`, `disclaimer`, `ema_layer` 필드
- 추가: `activities.csv`에 `references` / `expected_effect` / `app_application` 열
- 추가: **웹 익스플로러**(`index.html`, `assets/`) — 3축 조합 시뮬레이터, 28그룹 지도, 활동 상세, 커버리지 시각화, 근거 DOI 링크. 저장소 JSON을 런타임에 직접 읽으므로 데이터 사본·빌드 단계 없음
- 기록: `RA-EN-01` 낮잠 길이 근거 상충(20분 vs ≥120분) — 앱에서 사용자 선택 분기 권장
- 명시: `evidence_level`은 **원리의 근거 수준**이며 개별 마이크로 활동 효과의 입증이 아님

## v0.2.0 (검토용)
- 확정: 모듈 라이브러리 방식(그룹별 전용 활동 제작 안 함)
- 확정: 매트릭스 사각지대 수정 — S2/S3-P0 "전반적 고른 소진/광범위 소진" 신설(COMPOSITE 라우팅), S0-P6 관찰 수용
- 확정: 감정노동·도덕적 부담 → C1 포함 + `moral_load` 서브태그
- 추가: 회복 활동 모듈 24종 (MT2·EN4·CN4·MS4·CG4·EM4·SF2)
- 추가: config.json(해석 설정), groups.json(28그룹 지도), README

## v0.1.0
- 3축(S/P/C) 그룹화 지도, 네이밍 2계층, 1차 모듈 8종 초안
