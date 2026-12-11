# -*- coding: utf-8 -*-
"""G1 CS 수집기 ↔ System V3 CS 관리(웹) 연결 프로그램 (2026-10-29)

수집기 PC에서 켜 두면:
  · 웹(System V3 > CS 관리)에서 누른 [수집 시작]·[리뷰 수집]·[테스트 수집]·[📤 등록] 요청을 가져와 이 PC에서 실행
  · 수집 결과(수집_*.json · 리뷰_*.json)를 CS 시트로 올림 — 수집기 창에서 직접 수집한 것도 자동으로 올라감
  · 15초마다 "살아 있음"을 알려 웹에 수집기 PC 상태가 보이게 함

수집·등록은 수집기(g1_cs_collector.py · g1_register.py)의 함수를 그대로 부릅니다. 수집기 파일은 고치지 않습니다.
안전장치
  · 등록은 수집기와 같은 순서: 등록 직전 다시 조회 → 이미 답변이 있으면 건너뜀 → 등록 후 다시 조회해서 확인
  · 등록 결과는 답변안\\승인\\V3_등록요청_<요청ID>_등록결과.json 에도 기록 → 같은 요청이 다시 와도 이미 등록된 건은 다시 안 올림
  · 테스트 수집 결과는 시트에 올리지 않음
  · 수집기 창에서 수집 중일 때 웹 수집 요청이 오면 브라우저가 겹쳐 실패할 수 있음 → 실패로 표시하고 끝냄(재시도는 웹에서)

처음 한 번: ▶G1수집기_5_웹연결.bat 실행 → 웹앱 주소와 수집기 비밀번호(COLLECTOR_TOKEN) 붙여넣기 (이 PC에만 암호화 저장)

창 없이(백그라운드) 돌리기 (1.2, 2026-10-29)
  · G1웹연결_백그라운드_등록.bat → Windows 로그인 때 자동 시작 (pythonw g1_v3_link.py --bg, 죽으면 30초 뒤 다시)
  · 상태는 %APPDATA%\\G1CS\\v3link_beat.json 에 10초마다 기록 → 원격보드 러너 트레이 아이콘 오른쪽 반쪽 색으로 보임
  · 기록은 %APPDATA%\\G1CS\\v3link_log.txt · 중지: G1웹연결_중지.bat (%TEMP%\\G1_weblink_stop.flag)

웹에서 다 하기 (1.3, 2026-10-29) — 수집기 창은 열지 않아도 됨
  · 🔑 로그인: 이 PC 브라우저(수집기 프로필)에서 로그인 창을 열고, 저장된 아이디·비밀번호로 자동 로그인.
    휴대폰 2단계 인증은 3분 기다림(웹에 "휴대폰에서 [확인]" 안내). 웹에서 넣은 비밀번호는 이 PC 공개키로 잠겨 오고,
    로그인에 성공하면 이 PC에만 Windows 암호화(DPAPI)로 저장 — 시트·웹에는 남지 않음
  · 설정 저장(기간·업체·지그재그 주소명·브라우저 보이기·자동 수집), 자동 수집(시작 시각·간격 — 이 프로그램이 직접 실행)
  · 스마트스토어 API 키 저장(잠겨 옴)·연결 테스트·이 PC 공인 IP 확인·수집 파일 목록
  · 잠금: 이 PC에서 만든 RSA-2048 키(개인키는 DPAPI 로 v3link.json 에). 순수 파이썬 RSA-OAEP(SHA-256) — 추가 설치 없음

웹연결 업데이트 (1.4, 2026-10-29) — V3 [설정] 탭 [웹연결 업데이트]
  · 저장소(w-works-official/Picking_System)의 정해진 커밋 파일만 받음 → 해시 확인 → 문법 확인 → 지금 파일은 _patch 폴더에 백업
    → 같은 자리에서 바꿔 씀(드라이브 이름 겹침 (1) 안 생김) → 이 프로그램 종료 → 감시 루프가 30초 뒤 새 버전으로 다시 켬

메이크샵 부운영자 로그인 (1.5, 2026-11-02)
  · 웹 로그인 창에서 [부운영자로 로그인] + 상점 URL 을 넣으면 아이디가 "부운영자|상점URL|아이디" 모양으로 잠겨 옴
  · 메이크샵 로그인 화면의 [부운영자] 탭을 누르고 상점 URL · 부운영자 아이디 · 비밀번호 3칸을 채워 로그인
  · 운영자(대표) 계정과 다른 계정이라 동시 로그인으로 서로 튕기지 않음

리뷰 수집 보강 · 직접 로그인 (1.6, 2026-11-03)
  · 지그재그는 창 없이 연 브라우저의 리뷰 조회를 거절(invalid_access) → [브라우저 보이기] 를 꺼 두어도 리뷰는 화면 밖에 띄운 창에서 조회
  · 지그재그 리뷰는 화면 기본(최근 1주일) 대신 설정의 리뷰 기간으로 다시 조회
  · 스마트스토어 리뷰도 같은 방식(숨김이면 화면 밖 창). 커머스 API 에는 리뷰가 없어 판매자센터 로그인 필요
  · 🔑 로그인 — 스마트스토어는 직접 로그인: 아무것도 자동으로 채우지 않고 창을 띄워 5분 기다림 (퀴즈·2단계 인증은 사람이)

스마트스토어 = 일반 크롬 창으로 로그인 (1.7, 2026-11-04)
  · 1.6 의 직접 로그인 창도 자동화 브라우저라 네이버가 퀴즈·2단계 인증을 막음 (11/3·11/4 두 번 실패)
  · 자동화가 아닌 일반 크롬을 수집기 프로필(browser_profile)로 띄움 → 사람이 평소처럼 로그인 → 창을 닫으면
    수집기가 숨김 브라우저로 판매자센터를 열어 로그인 확인. 예전에 저장해 둔 네이버 쿠키(cookies.enc)는 지워서 새 로그인을 덮지 않게
  · PC에 크롬이 없으면 1.6 방식(자동화 창에서 직접)으로

로그인 = 자동 한 번 → 막히면 사람 → 되면 자동으로 닫기 (1.8, 2026-11-04 대표님 지시)
  · 1.7 은 창을 닫은 뒤에 확인 → 네이버 세션 쿠키(로그인 상태 유지 안 함)가 창과 함께 사라져 "확인 안 됨" (15:11)
  · 스마트스토어: 일반 크롬(네이버 전용 프로필 native_profile)을 원격 연결(CDP)로 띄움 — 자동화 표시 없음
    저장된 아이디·비번(또는 크롬 자동완성)으로 한 번 로그인 시도 → 40초 안에 안 되면 창 그대로 사람에게 →
    로그인되는 순간 쿠키(세션 포함)를 native_cookies.enc 에 보관하고 창을 자동으로 닫음
  · 스마트스토어 리뷰 수집도 같은 일반 크롬(화면 밖)으로 — 보관한 쿠키를 넣어서
  · 다른 업체(자동화 창): 30초 안에 안 되거나 자동입력 방지 문자가 나오면 "직접 로그인" 안내, 최대 5분 기다림, 되면 창 닫힘
  · 1.8.1: 기다리는 동안 time.sleep 대신 창의 wait_for_timeout — sleep 중엔 주소 바뀜 소식을 못 받아
    판매자센터에 들어가도 로그인을 못 알아챘음 (11/4 15:23). 빈 탭 없이 처음부터 로그인 주소 탭 하나로 엶

1.9 (2026-11-04)
  · 스마트스토어 리뷰: 화면 기본 1주일 대신 리뷰 기간(30일) 전체 — 화면이 보낸 검색 요청(reviews/search)을 날짜만 바꿔 쪽마다 다시 조회
    (11/4 첫 수집은 1주일치 150건만 — 11/1~11/4)
  · 요청 빨리 가져가기: 시트 v8 이 "누가 CS 화면을 보고 있음(hot)"을 알려 주면 3초마다 요청 확인 (평소 15초 그대로)
  · 로그인 뒤 [게시판 + 리뷰 수집] 체크 = 로그인 → 게시판 → 리뷰 차례로

1.10 (2026-11-05) 메신저 창 도우미
  · 웹 💬 메신저 탭 슬롯에 카톡 대화창을 끌어 가까이 놓으면 슬롯에 딱 맞춰 붙임 + '항상 위'(브라우저 뒤로 안 숨음)
  · 웹 [📐 일괄 정렬] = 열린 대화창을 슬롯에 같은 크기로 한 번에 / [📌 놓아주기] = 항상 위 풀기
  · 127.0.0.1:47811 에서만 받고 System V3 화면에서 온 요청만 따름. 카톡 창 위치·크기만 바꿈 (Windows 에서만, 실패해도 연결은 그대로)
  · 1.10.1: 네이트온 대화창도 붙임 (NateOn.exe — 친구 목록 본 창은 제외)

1.11 (2026-11-05) 메신저 보내기
  · 웹 슬롯 [↵ 보내기]·Enter = 붙은 대화창에 붙여넣기(Ctrl+V) + Enter, 커서는 System V3 입력칸으로 되돌림
  · 네이트온: 프로그램 이름이 nateon 으로 시작하면 모두 (NateOnMain.exe 등), 도구 창 모양이어도 붙임
  · 진단 GET /msn/windows: 카톡·네이트온 프로그램 창 목록 (이 PC 화면에만)

1.12 (2026-11-05) 메신저 AI 추천
  · POST /msn/capture: 슬롯에 붙은 대화창이 보이는 자리를 그림(PNG)으로 → 웹 [🤖 추천]이 시트 v9(msnSuggest)로 AI 답장 후보를 받음
  · 슬롯 최대 10칸 (위 5 · 아래 5)

1.13 (2026-11-05) 메신저 빈 슬롯 알림
  · /msn/ping · /msn/slots 응답에 used = 대화창이 붙어 있는 슬롯 번호 → 웹은 빈 슬롯의 ★ 주목 표시를 저절로 끔

1.14 (2026-11-05) 메이크샵 리뷰 답글 + 적립금
  · 웹 ⭐ 리뷰 [📤 등록] (시트 v10) → 메이크샵 파워리뷰 관리 화면에서 답글 등록(CommentProc INSERT) → 적립금 지급
  · 적립금 = 파워리뷰 목록의 (상품 실구매 금액) × 시트 설정 % → 10원 미만 버림 · 사유 = 시트 설정 ([PRODUCT_NAME] = 상품명)
  · 등록 직전 다시 조회: 이미 답글 있으면 건너뜀(적립금도 안 줌) · 회원 아님(네이버페이)·이미 적립됨·실구매 0원이면 답글만
  · 적립금은 사람이 누르는 [적립금] 창(reserve_money.html)을 화면 밖 작은 틀에 열어 같은 순서로 채우고 [지급] → 다시 조회해 지급됨 확인

1.15 (2026-11-05) 거래처 메신저
  · 슬롯 묶음 2개: 메신저 답변(reply) · 거래처 메신저(vendor). 슬롯 최대 30칸
  · 다른 탭으로 바꾸면 그 탭 슬롯의 대화창은 내려두고(최소화), 돌아오면 다시 붙임
  · [📐 일괄 붙이기] = 창 제목에 슬롯 메모 이름이 들어 있으면 그 슬롯에 (예: 메모 '헤세드' ↔ 창 '0-헤세드 >아트'), 남은 창은 메모 없는 빈 슬롯에

1.16 (2026-11-05) 거래처 일괄 붙이기 = 메모 이름이 맞는 창만
  · 거래처 탭 [📐 일괄 붙이기]는 메모 이름과 맞는 카톡 창만 붙임 (다른 창은 그대로 둠) · 메신저 답변 탭은 예전처럼 남은 창도 빈 슬롯에

1.17 (2026-11-05) 메신저 전용 모드 (--msn)
  · 수집기 PC가 아닌 PC(집 PC 등)에서 메신저 창 도우미만 켬: python g1_v3_link.py --msn
  · 시트 요청은 안 가져감 (수집·등록·로그인은 수집기 PC 한 대만) · 시트 주소·비밀번호 설정도 필요 없음

1.18 (2026-11-06) 스마트스토어 로그인 창 자리 · 아이디·비밀번호 미리 채움
  · 로그인 창(일반 크롬)을 모니터 왼쪽 끝이 아니라 V3 왼쪽 메뉴 보드를 가리지 않게 살짝 오른쪽에 (x 560 · y 100 · 1000×1000, 화면보다 크면 줄임)
  · 자동 로그인이 막혀 사람에게 넘길 때: 아이디·비밀번호 칸이 비어 있으면 저장된 값으로 다시 채워 둠 ([로그인]은 누르지 않음 — 퀴즈·2단계 인증은 사람이)

1.19 (2026-11-06) 원격 로그인 (시트 v11)
  · 사람에게 넘긴 로그인 창 화면을 4초마다(바뀌었을 때만) 웹(V3 CS 관리)에 보여 줌 → 웹에서 퀴즈 정답을 넣으면 이 PC가 정답 칸에 넣고 [로그인]
  · 웹에서 화면을 누르면 그 자리를 이 PC 창에서 누름 (탭·버튼 등). 퀴즈를 푸는 건 사람 — 프로그램은 옮겨 넣기만
  · 화면 그림은 시트 임시 보관(10분)에만, 로그인이 끝나면 지움

1.20 (2026-11-06) 거래처 일괄 붙이기 = 카톡에서 찾아 열기 · 일괄 보내기
  · 거래처 탭 [📐 일괄 붙이기]: 슬롯 메모(업체명)마다 열린 대화창이 없으면 카톡 PC 검색칸에 업체명을 넣고 Enter → 대화방을 열어 그 슬롯에 붙임
  · 업체별 결과를 웹에 돌려줌: 못 찾음 · 이름이 같은 방 여러 개 · 이름이 조금 다른 방 → 웹이 그 슬롯에 "대화방 이름을 ○○로 바꿔 주세요" 안내
  · POST /msn/confirm: 슬롯 대화창에 떠 있는 [사진 보내기] 미리보기 창에서 Enter(전송) — 웹 [📨 일괄 보내기]

1.21 (2026-11-06) 거래처 일괄 비우기
  · POST /msn/reset: 지금 탭(슬롯 묶음)에 붙은 대화창마다 [이미지 전송] 창을 닫고 대화창도 닫음 (카톡방을 나가는 것은 아님) — 웹 [🗑 일괄 비우기]

1.22 (2026-11-06) 붙은 대화창을 옮길 때 [이미지 전송] 창도 같이
  · 브라우저를 옮기거나 화면을 내려서 대화창이 슬롯을 따라 움직이면, 대화창에 딸린 [이미지 전송]·미리보기 창도 같은 만큼 따라 움직임

1.23 (2026-11-06) [클립보드 이미지 전송] 창 찾기 보강
  · 카톡 이미지 전송 창이 대화창에 '딸린 창'으로 안 잡히는 경우가 있어, 붙여넣기 직후 새로 뜬 카톡 창을 그 대화창의 전송 창으로 기억
  · 그 창이 대화창을 따라 움직이고 · [📨 선택 보내기] Enter · [🗑 일괄 비우기] 닫기에 같이 쓰임

1.24 (2026-11-09) 메신저 전용 PC 에서 창 도우미가 켜지자마자 꺼지던 문제
  · 검은 창 없이(pythonw) 켜지면 기록 파일 자리를 수집기 파일(g1_cs_collector)에서 찾다가, 그 파일이 없는 PC(C:\SystemV3)에서 바로 멈췄음
  · 수집기 파일이 없으면 이 파일 폴더에 v3link_log.txt 로 기록 · 기록 파일을 못 열어도 창 도우미는 켬

1.25 (2026-11-09) 메신저 전용 PC 창 도우미 스스로 업데이트
  · POST /msn/update: GitHub main 의 이 파일을 받아 문법·버전 확인 → 더 새 버전이면 바꿔 쓰고(전 버전은 .bak) 스스로 다시 켬
  · V3 화면이 창 도우미 버전이 낮으면 알아서 부름 — 사람이 끄고 켤 일 없음 · 수집기(마스터) PC 는 기존 [업데이트]로만

1.28 (2026-11-13) 메신저 창 붙이기 = 카톡 대화창만
  · 카톡에서 사진을 열면 사진 보기 창까지 슬롯 틀에 붙어 비율이 망가지고 다시 못 펼치던 문제 → 메시지 입력칸이 있는 대화창만 붙임. 사진 보기 창 등은 자유롭게
  · 이미 붙어 버린 사진 창은 '항상 위'를 풀고 놓아 줌
  · 네이트온은 정리(붙이기·일괄 붙이기) 대상에서 뺌 (진단 목록에는 보임)

1.30 (2026-11-17) 📊 오늘 CS 리포트 카톡 보내기
  · POST /msn/text {room, texts}: 카톡방 이름이 똑같은 대화창을 찾고(없으면 카톡 검색으로 열고) 글을 하나씩 붙여넣기 + Enter
  · 이름이 정확히 같은 방만 (다른 방에 잘못 보내지 않게) · 같은 이름 방이 여러 개 열려 있으면 보내지 않음
  · 글은 이 프로그램이 클립보드에 직접 넣음 (웹 V3 ⚙ 설정 › 오늘 CS 리포트 [📨 카톡 3건 보내기])

1.33 (2026-11-17) 토스 API 키를 웹에서 한 번 넣으면 끝 (키 파일 복사 필요 없음)
  · V3 CS 관리 › ⚙ 설정 › 🖥 마스터 PC 설정 › 🩷 토스쇼핑 API 에 Access Key · Secret Key → 수집기 PC 공개키로 잠가 보냄
    → 이 PC 설정에 Windows 암호화로 저장 (시트·화면에는 안 남음) → 바로 연결 시험(방 목록 1개 읽기)
  · 키를 찾는 순서: 웹에서 저장한 키 → 키 파일 C:\\Users\\Public\\toss_api.txt
  · 토스 연결 상태(저장된 키 · 마지막 읽기 결과)를 웹 설정 칸에 보여 줌

1.32 (2026-11-17) [게시판 수집] 업체에 토스
  · 웹 게시판 탭 [수집할 업체]에서 토스를 켜면, 게시판 수집 때 토스 문의 중 진행중이고 고객이 마지막에 말한 방을 게시판 줄로 (업체=토스, 게시판=문의방)
  · 수집기 본체 파일은 그대로 — 수집이 끝난 결과 파일에 토스 줄을 덧붙임 (자동 수집도 같음) · 읽기(GET)만
  · 키 파일이 없으면 업체 결과 '키 없음' 으로 알림

1.54 (2026-12-11) 톡톡 방 10개를 읽고도 1개만 보내던 것 → 방 번호 칸 이름을 넓게 찾음(chatId·no·chatNo·chatRoomNo·userId…, 없으면 이름+시각) · 진단(talk_diag.json)에 방 칸 이름·서로 다른 번호 수 기록
1.53 (2026-12-09) 스마트스토어 톡톡이 늘 '방 0개'였던 것 → 방 목록이 모두 display=false 로 와서 '안 보이는 방'으로 걸러 버리던 것 고침 (12/9 진단: 10개 받아 10개 다 걸러짐) — 이제 상담톡에 톡톡 방이 들어감 (읽기만 · 방을 열지 않음)
1.52 (2026-12-08) 메이크샵 리뷰 적립금이 '적립금 창을 읽지 못함'으로 빠지던 것 → 숨은 틀의 빈 화면(about:blank)은 기다림에서 건너뜀 · 창을 못 읽으면(지급 전) 2초 뒤 한 번 더 · 그래도 못 읽으면 왜인지(다른 주소로 넘어감 · 빈 화면) 함께 알림 · 스마트스토어 톡톡 '방 0개' 원인을 보려고 목록 요청 조건·방 수를 %APPDATA%\\G1CS\\talk_diag.json 에 남김(대화 내용은 안 남김)
1.51 (2026-12-04) 스마트스토어 로그인에 '현재 로그인 중인 네이버 아이디' 화면이 나오면 그 아이디 상자를 자동으로 누름 (그 뒤 퀴즈·인증은 예전처럼 원격 로그인 창)
1.50 (2026-12-04) 메이크샵 리뷰 목록이 '불러오는 중'에서 멈춰 '파워리뷰 표를 못 읽음' 오류가 하루 종일 나던 것 → 한 번 더 읽고, 그래도 안 되면 '로그인 필요'로 알림 ([🔑 로그인] 메이크샵으로 풀림)
1.49 (2026-11-30) 올린 기록에서 빠진 옛 파일(가장 최근에 올린 파일보다 오래된 것)은 다시 올리지 않고 기록만 채움 — 1.48 로 바꾼 직후 한 바퀴(15~30분)도 없앰
1.48 (2026-11-30) 결과 파일이 200개를 넘으면 옛 파일을 매번 처음부터 다시 올려 한 바퀴에 15~30분씩 웹 요청(로그인 · 업데이트)을 못 받던 것 → 폴더에 남아 있는 파일의 올린 기록은 지우지 않음
1.47 (2026-11-30) 자동 수집 뒤 결과를 시트에 올리는 데 30분 가까이 걸리는 동안 웹에 신호가 없어 '수집기 PC가 꺼져 있어요' 로 보이던 것 → 올리는 중에도 1분마다 '바쁨' 신호 (poll busy=True · 요청은 안 가져감)
1.46 (2026-11-27) 톡톡 방 목록을 못 받을 때 '정상 · 방 0개' 로 보이던 것 → 이유(톡톡 요청 수 · 마지막 주소 · 화면 주소)를 상담톡에 표시 · 기다리는 시간 15초 → 30초
1.45 (2026-11-27) 메이크샵 리뷰 적립금 — 리뷰마다 시트가 정한 % (사진 리뷰 · 글 리뷰 따로, 시트 v46)
1.44 (2026-11-27) 톡톡 읽기 상태를 웹(상담톡)에 표시 — 로그인 필요 · 방 개수 · 마지막 시각
1.43 (2026-11-26) 지난 답변 모으기 최대 180일 · 한도 늘림 · 요청 파일 _이력요청_6개월.json (1.41·1.42 는 이 파일을 모름)
1.42 (2026-11-26) 스마트스토어 톡톡 → 💬 상담톡 (방 목록만 · 읽기만)
  · 5분마다 수집기 PC 의 네이버 전용 크롬(창 밖)으로 판매자센터 톡톡 화면을 열고, 화면이 스스로 받는 방 목록 응답만 읽음
  · 방마다 고객 이름 · 마지막 메시지 · 안 읽은 수 · 상태(대기/진행/완료) → 시트 chatIngest platform=smart
  · 방을 열지 않음 (읽음 처리 안 됨) · 대화 전체는 아직 안 읽음 · 수집 중(RUN_LOCK)이면 1분 뒤
  · 로그인이 풀려 있으면 30분 뒤 다시 (메인보드 › 로그인 현황 › 스마트스토어 리뷰 연결로 로그인)

1.41 (2026-11-25) 지난 게시판·리뷰 답변 모으기 — AI 추천 문구를 실제 답변 말투에 맞추려고
  · 수집 폴더에 _이력요청.json ({"days": 90}) 이 있을 때만 한 번: 업체마다 지난 문의·리뷰와 우리가 단 답변 글을 모아 수집\_이력\이력_<날짜>.json
  · 스마트스토어(상품문의·고객문의 API, 리뷰) · 지그재그(상품문의·주문문의·리뷰) · 메이크샵(게시판·파워리뷰) · 에이블리 문의방 · 토스(Q&A·문의방)
  · 읽기만 (아무것도 쓰거나 누르지 않음) · 사진은 안 받음 · 끝나면 요청 파일 이름을 _이력요청_완료_<날짜>.json 으로

1.40 (2026-11-25) 게시판·리뷰 자동 수집 기본 켜기 — 미리 모아 두어 기다리는 시간 줄이기
  · 이 버전으로 처음 켤 때 한 번만: 자동 수집이 꺼져 있으면 켜고(08:30부터 20분마다 · 게시판 + 리뷰), 간격이 20분보다 길면 20분으로
  · 그 뒤 웹 CS 관리 › ⚙ 설정에서 끄거나 간격을 바꾸면 그 설정을 그대로 둠 (다시 켜지 않음)

1.39 (2026-11-25) 스마트스토어 톡톡 구조 확인 — 한 번만 · 읽기만
  · 톡톡은 판매자센터 한 창 안에서 대화를 바꾸는 방식 → 대화를 글자로 읽어 상담톡 칸에 넣으려고, 먼저 화면이 주고받는 요청 모양을 확인
  · 업데이트 뒤 처음 한 번: 화면 밖 네이버 크롬으로 sell.smartstore.naver.com/#/talktalk/chat 을 열어 15초 동안 본 요청 주소 · 칸 이름만
    이 폴더 _talk_probe.json 에 저장 (고객 이름·대화 글·번호 값은 안 남김 · 아무것도 누르지 않음 · 파일을 지우면 다시 함)

1.31 (2026-11-17) 토스쇼핑 문의(채팅방) 읽기 — 조회만
  · 토스 문의는 게시판이 아니라 채팅방 → 토스쇼핑 API(상품 등록에 쓰는 키 C:\\Users\\Public\\toss_api.txt)로 3분마다 방 목록 · 대화를 읽어
    V3 CS 관리 › 💬 상담톡 의 '토스쇼핑 문의' 칸으로 (시트 chatIngest platform=toss)
  · 읽기(GET)만 함 — 답변 보내기(POST)는 아직 없음 (보낸 답은 고칠 수 없어서, 확인 단계를 만든 뒤에)
  · 토큰은 1년짜리 → 이 폴더 _toss_token.json 에 두고 다시 씀 (부를 때마다 새로 받지 않음 · 401 이면 한 번만 새로)
  · 키 파일이 없거나 권한·IP 가 막히면 기록(v3link_log)에 이유를 남기고 30분 뒤 다시

1.29 (2026-11-13) 에이블리 문의(채팅방) 수집
  · 에이블리 문의 화면이 채팅방 모양으로 바뀌면서 방 번호가 id 가 아니라 sno 로 와서 수집기가 방을 0개로 읽고 있었음
  · 문의 화면이 보내는 목록 요청(로그인 머리말 포함)을 잡아 같은 방식으로 방마다 대화를 다시 받음 — 진행중 방 + 최근 완료 방
  · 게시판(문의방) 줄은 예전처럼, 대화는 V3 CS 관리 › 💬 상담톡 의 '에이블리' 칸으로 (시트 chatIngest platform=ably)
"""
import os, sys, json, time, glob, socket, datetime, traceback, threading, base64, hashlib, secrets, re, shutil, zlib

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)

LINK_VER = "1.54 (2026-12-11)"
LINK_NOTE = "옛 결과 파일을 매번 다시 올리던 것 고침 (올린 기록을 200개만 남기던 것 → 폴더에 있는 파일은 모두 기억) · 결과를 시트에 올리는 동안에도 웹에 '바쁨' 신호를 보냄 (웹이 'PC 꺼짐'으로 착각하지 않게) · 톡톡 방 목록을 못 받으면 '정상 · 0개' 대신 이유(톡톡 요청 수 · 마지막 주소 · 화면)를 웹에 표시 · 기다리는 시간 30초 · 메이크샵 리뷰 적립금을 리뷰마다 (사진 리뷰 · 글 리뷰 % 따로) · 상담톡에 스마트스토어 톡톡 읽기 상태(로그인 필요 · 방 개수 · 시각)를 웹으로 보냄 · 지난 답변 모으기 6개월까지(메이크샵 글 700 · 리뷰 150쪽 · 지그재그 주문문의 400 · 에이블리 방 400) · 스마트스토어 톡톡 방 목록 → 💬 상담톡(5분마다 · 방을 열지 않음 · 마지막 메시지만) · 지난 게시판·리뷰 답변 모으기(요청 파일이 있을 때 한 번 · 읽기만 · 수집\\_이력\\ 에 글만) · 게시판·리뷰 자동 수집 기본 켜짐(20분마다 · 08:30부터, 한 번만 켜 둠 — 웹 설정에서 끄거나 간격 바꾸면 그대로) · 스마트스토어 톡톡 구조 확인(한 번만 · 읽기만 · 요청 주소와 칸 이름만 _talk_probe.json 에, 고객 이름·대화 글은 안 남김) · 에이블리 로그인 판정을 실제 판매자 API 응답으로 (풀린 세션을 로그인됨으로 착각하던 것) · 사람 로그인 15분 · 원격 로그인: 퀴즈가 네이버 로그인 창(팝업)이나 화면 아래에 떠도 그 화면을 보여 줌 · 아트피어스/14K 구분 · 리포트 입력칸 비우기"
POLL_SEC = 15
HOT_POLL_SEC = 3          # 1.9: CS 화면이 열려 있으면(시트 v8 이 hot 으로 알려 줌) 3초마다 — 요청한 창이 빨리 뜨게
CHUNK = 150
URL_RE = "https://script.google.com/macros/s/"
BEAT_SEC = 10
STOP_FLAG = os.path.join(os.environ.get("TEMP") or os.environ.get("TMP") or HERE, "G1_weblink_stop.flag")
LOG_MAX = 1_000_000


def _G():
    import g1_cs_collector as G          # 수집기 본체 (불러오기만 — 창은 안 뜸)
    if not getattr(G, "_v3_review_patch", False):
        patch_review_collectors(G)
    return G


# ───────── 리뷰 수집 보강 (1.6, 2026-11-03) — 수집기 파일은 그대로 두고 이 프로그램 안에서만 바꿔 끼움 ─────────
# 지그재그는 창 없이(헤드리스) 연 브라우저의 리뷰 조회를 "잘못된 접근(invalid_access)" 으로 거절함
#   (11/3 확인: 같은 계정·같은 요청이 [브라우저 보이기] 에서는 18건, 숨김에서는 거절)
# → 브라우저가 숨김이면 리뷰만 '화면 밖에 띄운 창'(보이지 않는 위치)에서 엶. 로그인은 수집기 프로필의 쿠키를 복사해 씀
# → 지그재그 리뷰 화면 기본값(최근 1주일) 대신 설정의 리뷰 기간(review_days)으로 다시 조회 (화면이 보낸 요청 그대로, 날짜만 바꿈)
OFFSCREEN_ARGS = ["--window-position=-32000,-32000", "--window-size=1400,1000"]
LOGIN_WINDOW = (560, 100, 1000, 1000)   # 1.18: 로그인 창 자리 (x, y, 폭, 높이) — V3 왼쪽 메뉴 보드(약 520px)를 가리지 않게


def screen_size():
    """주 모니터 크기 (윈도우) — 못 읽으면 None"""
    try:
        import ctypes
        u = ctypes.windll.user32
        try:
            u.SetProcessDPIAware()
        except Exception:
            pass
        return int(u.GetSystemMetrics(0)), int(u.GetSystemMetrics(1))
    except Exception:
        return None


def login_window_bounds(screen=None):
    """로그인 창 자리 — 화면보다 크면 오른쪽·아래가 화면 안에 들어오게 줄임 (작은 화면이면 왼쪽으로 당김)"""
    x, y, w, h = LOGIN_WINDOW
    if screen:
        sw, sh = screen
        w = min(w, max(600, sw - 40))
        h = min(h, max(500, sh - y - 60))
        x = max(0, min(x, sw - w - 20))
        y = max(0, min(y, sh - h - 40))
    return x, y, w, h


def login_window_args(screen=None):
    x, y, w, h = login_window_bounds(screen)
    return [f"--window-position={x},{y}", f"--window-size={w},{h}"]


def place_window(pg, screen=None):
    """이미 떠 있는 창도 같은 자리로 (크롬이 지난번 창 위치를 기억하는 경우) — 실패해도 그냥 넘어감"""
    try:
        x, y, w, h = login_window_bounds(screen)
        cdp = pg.context.new_cdp_session(pg)
        wid = cdp.send("Browser.getWindowForTarget")["windowId"]
        cdp.send("Browser.setWindowBounds", {"windowId": wid, "bounds": {"windowState": "normal"}})
        cdp.send("Browser.setWindowBounds", {"windowId": wid, "bounds": {"left": x, "top": y, "width": w, "height": h}})
        return True
    except Exception:
        return False


CAPTCHA_SEL = ("input#captcha, input[name*='captcha' i], input[id*='captcha' i], input[placeholder*='정답'], "
               "input[placeholder*='자동입력'], input[placeholder*='보이는'], input[placeholder*='문자']")


def shoot(pg, limit=330000):
    """로그인 창 화면(보이는 만큼) → data:image/jpeg;base64,… (너무 크면 화질을 낮춤) · 못 찍으면 ''"""
    for q in (55, 40, 25):
        try:
            try:
                raw = pg.screenshot(type="jpeg", quality=q, scale="css")
            except TypeError:
                raw = pg.screenshot(type="jpeg", quality=q)
        except Exception:
            return ""
        url = "data:image/jpeg;base64," + base64.b64encode(raw).decode("ascii")
        if len(url) <= limit:
            return url
    return ""


def apply_remote(pg, ans, use=None):
    """웹에서 넣은 것 → 이 PC 창에: 클릭 자리 또는 퀴즈 정답(+ 비밀번호 칸이 비었으면 저장된 값) + [로그인] · 결과 글 돌려줌"""
    if ans.get("click"):
        x, y = (float(v) for v in ans["click"][:2])
        pg.mouse.click(x, y)
        return f"화면 ({int(x)}, {int(y)}) 누름"
    text = str(ans.get("answer") or "")[:40]
    if not text:
        return "정답이 비어 있음"
    box = None
    try:
        cands = pg.locator(CAPTCHA_SEL)
        box = next((cands.nth(i) for i in range(min(cands.count(), 6)) if cands.nth(i).is_visible()), None)
    except Exception:
        box = None
    if box is None:
        return "정답 칸을 찾지 못함 — 화면에서 정답 칸을 한 번 누른 뒤 다시 넣어 주세요"
    box.fill(text)
    if use and use[1]:
        try:
            pws = pg.locator("input[type=password]")
            pbox = next((pws.nth(i) for i in range(min(pws.count(), 4)) if pws.nth(i).is_visible()), None)
            if pbox is not None and not pbox.input_value():
                pbox.fill(use[1])
        except Exception:
            pass
    if ans.get("submit", True):
        return "정답 넣고 " + (submit_login(pg) or "[로그인] 누름")
    return "정답 넣음"


def _visible_captcha(p):
    """보이는 퀴즈 정답 칸 (없으면 None)"""
    try:
        cands = p.locator(CAPTCHA_SEL)
        return next((cands.nth(i) for i in range(min(cands.count(), 6)) if cands.nth(i).is_visible()), None)
    except Exception:
        return None


def login_target(pg):
    """1.37 원격 로그인으로 보여 줄 창: 퀴즈가 다른 창(네이버 로그인 팝업·새 탭)에 뜨면 그 창.
       퀴즈 칸이 보이는 창 → 나중에 열린 네이버 로그인 창 → 원래 창 순서"""
    try:
        pages = [p for p in pg.context.pages if not p.is_closed()] or [pg]
    except Exception:
        return pg
    for p in reversed(pages):
        if _visible_captcha(p) is not None:
            return p
    for p in reversed(pages):
        try:
            u = (p.url or "").lower()
        except Exception:
            u = ""
        if p is not pg and any(k in u for k in ("nid.naver.com", "accounts.", "login", "captcha")):
            return p
    return pg


def reveal_captcha(p):
    """1.37 퀴즈가 화면 아래에 있으면 퀴즈 그림·정답 칸이 보이게 내림 (웹에 보내는 그림은 보이는 부분만이라)"""
    box = _visible_captcha(p)
    if box is None:
        return False
    try:
        box.scroll_into_view_if_needed(timeout=1500)
        # 퀴즈 그림과 정답 칸이 함께 보이게: 그림이 있으면 그림을 화면 가운데 위쪽으로
        p.evaluate("() => { const im = document.querySelector('#captchaimg, img[src*=captcha i]'); if (im) im.scrollIntoView({block: 'center'}); }")
    except Exception:
        pass
    return True


class RemoteLogin:
    """1.19 원격 로그인: 사람에게 넘긴 로그인 창 화면을 웹에 올리고(바뀌었을 때만), 웹에서 넣은 정답·클릭을 대신 넣음
       relay(**kw) = 시트 loginShot 호출 (없으면 아무것도 안 함)"""
    EVERY, RESEND = 4, 20

    def __init__(self, relay, vendor, use=None, progress=None, clock=time.time):
        self.relay, self.vendor, self.use, self.progress, self.clock = relay, vendor, use, progress, clock
        self.last = self.sent = -1e9
        self.sig = None

    def step(self, pg):
        if not self.relay:
            return None
        now = self.clock()
        if now - self.last < self.EVERY:
            return None
        self.last = now
        pg = login_target(pg)            # 1.37 퀴즈가 다른 창(네이버 로그인 팝업)에 뜨면 그 창을
        reveal_captcha(pg)               # 1.37 퀴즈가 화면 아래면 보이게 내림
        img = shoot(pg)
        sig = hashlib.md5(img.encode("ascii")).hexdigest() if img else None
        send = img if img and (sig != self.sig or now - self.sent > self.RESEND) else ""
        try:
            vp = pg.viewport_size or {}
        except Exception:
            vp = {}
        try:
            r = self.relay(vendor=self.vendor, image=send, note="", w=vp.get("width") or 0, h=vp.get("height") or 0) or {}
        except Exception:
            return None
        if send:
            self.sig, self.sent = sig, now
        ans = r.get("answer")
        if not ans:
            return None
        try:
            msg = apply_remote(pg, ans, self.use)
        except Exception as e:
            msg = f"넣지 못함 ({str(e)[:60]})"
        self.sig, self.last = None, now - self.EVERY + 1.5   # 넣은 뒤 화면을 곧 다시 보냄
        if self.progress:
            self.progress(f"{self.vendor}: 웹에서 받은 {'클릭' if ans.get('click') else '퀴즈 정답'} → {msg} (원격 로그인)")
        return msg

    def done(self):
        if self.relay:
            try:
                self.relay(vendor=self.vendor, image="", done=True)
            except Exception:
                pass


def prefill_login(pg, uid, pw):
    """아이디·비밀번호 칸이 둘 다 비어 있으면 채워 둠 ([로그인]은 안 누름 — 사람이 퀴즈·2단계 인증 후 누름) · 채웠으면 True"""
    if not uid or not pw or parse_sub(uid):
        return False
    try:
        pws = pg.locator("input[type=password]")
        pbox = next((pws.nth(i) for i in range(min(pws.count(), 4)) if pws.nth(i).is_visible()), None)
        if pbox is None or pbox.input_value():
            return False
        ids = pg.locator("input#id, input[name=id], input[type=email], input[type=text]:not([readonly]), input:not([type])")
        ibox = next((ids.nth(i) for i in range(min(ids.count(), 6)) if ids.nth(i).is_visible()), None)
        if ibox is None or ibox.input_value():
            return False
        ibox.fill(uid)
        pbox.fill(pw)
        return True
    except Exception:
        return False
ZZ_REVIEW_MAX = 2000

ZZ_REVIEW_FETCH_JS = r"""
async ({url, body, gte, lt, lim, maxn}) => {
  const b = JSON.parse(body); const v = b.variables || {};
  v.input = Object.assign({}, v.input || {}, {date_created_gte: gte, date_created_lt: lt});
  const out = {rows: [], total: 0, errors: []}; let skip = 0;
  while (true) {
    v.pagination = Object.assign({}, v.pagination || {}, {skip_count: skip, limit_count: lim});
    let t = '', j = null;
    try {
      const r = await fetch(url, {method: 'POST', credentials: 'include', headers: {'accept': 'application/json', 'content-type': 'application/json'}, body: JSON.stringify(Object.assign({}, b, {variables: v}))});
      t = await r.text(); try { j = JSON.parse(t); } catch (e) {}
    } catch (e) { out.errors.push(String(e).slice(0, 300)); break; }
    const L = j && j.data && j.data.internal_product_review_list;
    if (!L) { out.errors.push(t.slice(0, 300)); break; }
    const items = L.item_list || [];
    out.total = L.total_count; out.rows.push(...items); skip += items.length;
    if (!items.length || skip >= L.total_count || skip >= maxn) break;
  }
  return out;
}
"""


class OffscreenBrowser:
    """수집기 Browser 와 같은 모양(.page() · .ctx · .show) — 창은 띄우되 화면 밖에 둠. 쿠키는 수집기 프로필에서 복사, 끝나면 되돌려 넣음"""
    def __init__(self, br):
        self.br, self.show, self.b, self.ctx = br, True, None, None

    def __enter__(self):
        kw = dict(headless=False, args=OFFSCREEN_ARGS)
        try:
            self.b = self.br.pw.chromium.launch(channel="chrome", **kw)      # PC에 설치된 크롬
        except Exception:
            self.b = self.br.pw.chromium.launch(**kw)                        # 없으면 내장 크로미움
        self.ctx = self.b.new_context(viewport={"width": 1400, "height": 1000})
        ck = self.br.ctx.cookies()
        try:
            self.ctx.add_cookies(ck)
        except Exception:
            for c in ck:
                try:
                    self.ctx.add_cookies([c])
                except Exception:
                    pass
        return self

    def page(self):
        return self.ctx.new_page()

    def __exit__(self, *a):
        try:                                   # 로그인 세션이 새로 고쳐졌으면 수집기 프로필에도 반영
            ck = [c for c in self.ctx.cookies() if any(k in (c.get("domain") or "") for k in ("kakaostyle", "naver.com"))]
            if ck:
                self.br.ctx.add_cookies(ck)
        except Exception:
            pass
        try:
            self.b.close()
        except Exception:
            pass


def zz_review_rows(G, items, test=False, limit=3):
    if not test:
        items = [v for v in items if not v.get("reply_list")]
    else:
        items = items[:int(limit)]
    rows = []
    for v in items:
        pp = v.get("purchased_product") or {}
        attrs = ", ".join(f"{a.get('name')}:{a.get('value')}" for a in ((pp.get("item") or {}).get("attributes") or []))
        pid = str(v.get("product_id") or "")
        rows.append(dict(업체="지그재그", 게시판="리뷰", id=str(v.get("id")), 날짜=G.kst(v.get("date_created")), 상품명=pp.get("name", ""), 옵션=attrs,
                         상품ID=pid, 상품링크=(f"https://zigzag.kr/catalog/products/{pid}" if pid else ""), 상품이미지=pp.get("main_image_url", ""),
                         별점=v.get("rating"), 내용=v.get("contents") or "", 주문상품번호=v.get("order_item_number") or "",
                         답글=" / ".join(x.get("contents", "") for x in (v.get("reply_list") or [])), 답글여부=bool(v.get("reply_list")),
                         사진URL=[x.get("original_url") or x.get("thumbnail_url") for x in (v.get("image_list") or []) if x.get("original_url") or x.get("thumbnail_url")],
                         영상URL=[x.get("url") for x in (v.get("video_list") or []) if x.get("url")]))
    return rows


def zz_reviews_core(G, br, cfg, now_ms=None):
    """지그재그 리뷰 화면을 열어 화면이 보내는 리뷰 조회 요청을 잡고, 같은 요청을 리뷰 기간으로 다시 보냄"""
    days = int(cfg.get("review_days", 30) or 30)
    pg = br.page()
    cap, got = {}, []

    def on_req(req):
        try:
            if req.method == "POST" and "GetProductReviewList" in req.url and "Counts" not in req.url and not cap:
                cap["url"] = req.url; cap["body"] = req.post_data
        except Exception:
            pass

    def on_resp(resp):
        try:
            if resp.request.method == "POST" and "GetProductReviewList" in resp.url and "Counts" not in resp.url:
                got.append(resp.json())
        except Exception:
            pass
    pg.on("request", on_req)
    pg.on("response", on_resp)
    try:
        pg.goto(f"https://partners.kakaostyle.com/shop/{cfg['zz_slug']}/product_review", wait_until="domcontentloaded", timeout=60000)
        for _ in range(30):
            if cap or "login" in (pg.url or ""):
                break
            pg.wait_for_timeout(500)
        if "login" in (pg.url or ""):
            return "로그인 필요", [], pg.url
        if not cap:
            return "오류", [], "리뷰 화면의 조회 요청을 찾지 못함"
        for _ in range(20):                    # 화면 자체의 첫 응답 기다림 (최대 10초)
            if got:
                break
            pg.wait_for_timeout(500)
        now_ms = int(now_ms if now_ms is not None else time.time() * 1000)
        try:
            res = pg.evaluate(ZZ_REVIEW_FETCH_JS, {"url": cap["url"], "body": cap["body"], "gte": now_ms - days * 86400000, "lt": now_ms, "lim": 50, "maxn": ZZ_REVIEW_MAX})
        except Exception as e:
            res = {"rows": [], "total": "", "errors": [f"{e}"[:300]]}
        items, note = list(res.get("rows") or []), f"최근 {days}일 전체 {res.get('total', '')}건"
        if res.get("errors") and not items:
            for js in got:                     # 다시 조회가 안 되면 화면이 받은 것(기본 1주일)이라도
                try:
                    items += js["data"]["internal_product_review_list"].get("item_list") or []
                except Exception:
                    pass
            if not items:
                err = str(res["errors"][0])
                for js in got:
                    for e in (js.get("errors") or [])[:1]:
                        err = f"{(e.get('extensions') or {}).get('code', '')} {e.get('message', '')}".strip()
                dbg = getattr(G, "_dbg", None)
                if dbg:
                    dbg(cfg, "지그재그_리뷰_요청", {"url": cap.get("url"), "오류": err, "창": "보임" if getattr(br, "show", False) else "숨김"})
                return "오류", [], "리뷰 조회 거절: " + err[:200]
            note = "기간 지정 조회 실패 → 화면 기본(최근 1주일)만"
        if cfg.get("_raw"):                    # 1.41 지난 답변 모으기: 답글 있는 것까지 원본 그대로
            return "ok", items, note
        return "ok", zz_review_rows(G, items, bool(cfg.get("test")), cfg.get("test_limit", 3)), note
    finally:
        try:
            pg.close()
        except Exception:
            pass


def run_offscreen(br, fn):
    """숨김 브라우저면 화면 밖 창에서 fn(브라우저) 실행, 이미 보이는 브라우저면 그대로"""
    if getattr(br, "show", False) or not hasattr(br, "pw"):
        return fn(br)
    with OffscreenBrowser(br) as b2:
        return fn(b2)


# ───────── 스마트스토어 리뷰 30일치 (1.9, 2026-11-04) ─────────
# 판매자센터 리뷰 화면은 처음에 "1주일" 로 POST /api/v3/contents/reviews/search 를 보냄 (fromDate·toDate·page·size=500)
# → 화면이 보낸 요청을 그대로, 날짜만 리뷰 기간(review_days)으로 바꾸고 다음 쪽까지 다시 조회
SS_REVIEW_URL = "https://sell.smartstore.naver.com/#/review/search"
SS_REVIEW_SEARCH = "/api/v3/contents/reviews/search"
SS_REVIEW_MAX_PAGES = 20
SS_HEADER_SKIP = ("cookie", "host", "content-length", "origin", "referer", "user-agent", "accept-encoding", "connection")

SS_REVIEW_FETCH_JS = r"""
async ({url, body, headers, from, to, size, maxPages}) => {
  const b = JSON.parse(body || '{}'); const out = {rows: [], errors: [], pages: 0}; const seen = new Set();
  for (let page = 0; page < maxPages; page++) {
    const q = Object.assign({}, b, {fromDate: from, toDate: to, page: page, size: size});
    let t = '', j = null, ok = false;
    try {
      const r = await fetch(url, {method: 'POST', credentials: 'include', headers: headers, body: JSON.stringify(q)});
      t = await r.text(); ok = r.ok; try { j = JSON.parse(t); } catch (e) {}
    } catch (e) { out.errors.push(String(e).slice(0, 200)); break; }
    const list = j && (Array.isArray(j.contents) ? j.contents : (j.data && Array.isArray(j.data.contents) ? j.data.contents : null));
    if (!ok || !list) { out.errors.push(t.slice(0, 200)); break; }
    let fresh = 0;
    for (const x of list) { const k = String(x && x.id); if (!seen.has(k)) { seen.add(k); out.rows.push(x); fresh += 1; } }
    out.pages = page + 1;
    if (list.length < size || !fresh) break;
  }
  return out;
}
"""


def ss_dates(days, now=None):
    """판매자센터 리뷰 검색 날짜 (한국 시간, 화면과 같은 모양)"""
    kst = datetime.timezone(datetime.timedelta(hours=9))
    now = now or datetime.datetime.now(kst)
    start = now - datetime.timedelta(days=int(days))
    return start.strftime("%Y-%m-%dT00:00:00.000+09:00"), now.strftime("%Y-%m-%dT23:59:59.999+09:00")


def ss_review_rows(G, items, cfg):
    """판매자센터 리뷰 → 수집기 리뷰 줄 (수집기 collect_reviews_smartstore 와 같은 칸)"""
    test = bool(cfg.get("test"))
    cutoff = (datetime.datetime.now() - datetime.timedelta(days=int(cfg.get("review_days", 30) or 30))).strftime("%Y-%m-%d")
    img_urls = getattr(G, "_img_urls", lambda d: [])
    rows, seen = [], set()
    for it in items:
        rid = str(it.get("id") or it.get("reviewId") or it.get("reviewNo") or "")
        if not rid or rid in seen:
            continue
        seen.add(rid)
        txt = it.get("reviewContent") or it.get("content") or it.get("contents") or ""
        reply = it.get("reviewComment") or it.get("commentContent") or it.get("replyContent") or it.get("sellerComment") or ""
        if isinstance(reply, dict):
            reply = reply.get("commentContent") or reply.get("content") or ""
        dt = G.kst(it.get("createDate") or it.get("reviewCreatedDate") or it.get("createdDate") or it.get("registerDate") or "")
        if it.get("hasComment"):
            reply = reply or "있음"
        if not test and (reply or (dt and dt[:10] < cutoff)):
            continue
        pid = str(it.get("productNo") or it.get("channelProductNo") or it.get("productId") or "")
        imgs = [x.get("attachUrl") or x.get("imageUrl") or x.get("url") for x in (it.get("reviewAttaches") or it.get("attaches") or it.get("images") or []) if isinstance(x, dict)]
        rows.append(dict(업체="스마트스토어", 게시판="리뷰", id=rid, 날짜=dt, 상품명=it.get("productName") or it.get("productNm") or "", 상품ID=pid,
                         상품링크=(f"https://smartstore.naver.com/main/products/{pid}" if pid else ""), 옵션=it.get("productOptionContent") or it.get("optionContent") or "",
                         별점=it.get("reviewScore") or it.get("score") or it.get("rating") or "", 내용=txt, 답글=reply, 답글여부=bool(reply),
                         작성자=it.get("maskedWriterId") or "", 주문번호=it.get("productOrderNo") or "",
                         사진URL=list(dict.fromkeys([u for u in imgs if u])) or list(dict.fromkeys(img_urls({k: v for k, v in it.items() if "image" in k.lower() or "attach" in k.lower()})))))
        if test and len(rows) >= int(cfg.get("test_limit", 3)):
            break
    return rows


def ss_reviews_core(G, br, cfg, now=None):
    """스마트스토어 리뷰: 판매자센터 리뷰 화면을 열어 화면이 보내는 검색 요청을 잡고, 같은 요청을 리뷰 기간으로 쪽마다 다시 보냄"""
    days = int(cfg.get("review_days", 30) or 30)
    pg = br.page()
    cap, got = {}, []

    def on_req(req):
        try:
            if req.method == "POST" and SS_REVIEW_SEARCH in req.url and not cap:
                cap["url"], cap["body"] = req.url, req.post_data
                cap["headers"] = {k: v for k, v in (req.headers or {}).items()
                                  if k.lower() not in SS_HEADER_SKIP and not k.lower().startswith("sec-") and not k.startswith(":")}
        except Exception:
            pass

    def on_resp(resp):
        try:
            if resp.request.method == "POST" and SS_REVIEW_SEARCH in resp.url:
                got.append(resp.json())
        except Exception:
            pass
    pg.on("request", on_req)
    pg.on("response", on_resp)
    try:
        pg.goto(cfg.get("ss_review_url") or SS_REVIEW_URL, wait_until="domcontentloaded", timeout=60000)
        for _ in range(20):
            if cap or "nid.naver.com" in (pg.url or ""):
                break
            pg.wait_for_timeout(500)
        if not cap and "nid.naver.com" not in (pg.url or ""):      # 목록이 저절로 안 뜨면 [검색] 눌러 보기 (수집기와 같음)
            for fr in pg.frames:
                try:
                    b = fr.locator("button:has-text('검색')").first
                    if b.count():
                        b.click(timeout=3000)
                        break
                except Exception:
                    pass
            for _ in range(20):
                if cap:
                    break
                pg.wait_for_timeout(500)
        if "nid.naver.com" in (pg.url or "") or ("login" in (pg.url or "") and not cap):
            return "로그인 필요", [], "판매자센터 로그인 필요 — [🔑 직접 로그인]"
        if not cap:
            dbg = getattr(G, "_dbg", None)
            if dbg:
                dbg(cfg, "스마트스토어_리뷰_요청", {"주소": pg.url, "창": "보임" if getattr(br, "show", False) else "숨김"})
            return "오류", [], "리뷰 화면의 검색 요청을 찾지 못함"
        f, t = ss_dates(days, now)
        try:
            body = json.loads(cap.get("body") or "{}")
        except Exception:
            body = {}
        size = int(body.get("size") or 500)
        try:
            res = pg.evaluate(SS_REVIEW_FETCH_JS, {"url": cap["url"], "body": cap.get("body") or "{}",
                                                    "headers": cap.get("headers") or {"content-type": "application/json"},
                                                    "from": f, "to": t, "size": size, "maxPages": SS_REVIEW_MAX_PAGES})
        except Exception as e:
            res = {"rows": [], "errors": [f"{e}"[:200]], "pages": 0}
        items = list(res.get("rows") or [])
        note = f"최근 {days}일 {len(items)}건 ({res.get('pages', 0)}쪽)"
        if res.get("errors") and not items:
            for js in got:                           # 다시 조회가 안 되면 화면이 받은 것(기본 1주일)이라도
                try:
                    items += (js.get("contents") or (js.get("data") or {}).get("contents") or [])
                except Exception:
                    pass
            if not items:
                return "오류", [], "리뷰 다시 조회 실패: " + str(res["errors"][0])[:200]
            note = "기간 지정 조회 실패 → 화면 기본(최근 1주일)만"
        if cfg.get("_raw"):                          # 1.41 지난 답변 모으기
            return "ok", items, note
        return "ok", ss_review_rows(G, items, cfg), note
    finally:
        try:
            pg.close()
        except Exception:
            pass


# ───────── 1.27 (2026-11-12) 메이크샵 글자 깨짐 ─────────
# 수집기의 메이크샵 수집 JS(MS_JS · MS_BOARDS_JS)는 관리자 화면을 늘 EUC-KR 로 풀어 읽음
# → 메이크샵이 화면을 UTF-8 로 바꾼 뒤 '교환/반품' 이 '援먰솚/諛섑뭹' 처럼 깨져 들어옴 (11/12 확인)
# → 먼저 UTF-8 로 엄격하게 풀어 보고, 안 되면 EUC-KR (예전 화면도 그대로 읽힘). 수집기 파일은 그대로, 여기서만 바꿔 끼움
MS_DEC_OLD = "const dec = async u => new TextDecoder('euc-kr').decode(await (await fetch(u, {credentials:'include'})).arrayBuffer());"
MS_DEC_NEW = ("const dec = async u => { const b = await (await fetch(u, {credentials:'include'})).arrayBuffer(); "
              "try { return new TextDecoder('utf-8', {fatal: true}).decode(b); } catch (e) { return new TextDecoder('euc-kr').decode(b); } };")


def patch_makeshop_charset(G):
    done = []
    for name in ("MS_JS", "MS_BOARDS_JS"):
        js = getattr(G, name, None)
        if isinstance(js, str) and MS_DEC_OLD in js:
            setattr(G, name, js.replace(MS_DEC_OLD, MS_DEC_NEW))
            done.append(name)
    G._v3_ms_charset = done
    return done


# ───────── 1.29 (2026-11-13) 에이블리 문의 = 채팅방 ─────────
# 문의 화면(seller-admin.a-bly.com/inquiry)은 GET api.a-bly.com/seller/contact_rooms/?… 로 방 목록(contact_rooms[].sno)을,
# GET …/contact_rooms/{sno}/ 로 대화(contact_messages[] — member_type USER|SELLER, type 1 글 · 3 주문 · 5 안내 카드)를 받음
# → 화면이 보낸 목록 요청의 머리말(로그인)을 그대로 써서 방마다 대화를 다시 받음 (값은 이 PC 브라우저 안에서만 씀)
ABLY_LIST_RE = re.compile(r"api\.a-bly\.com/seller/contact_rooms/(\?|$)")
ABLY_MAX_ROOMS = 30
ABLY_CHAT = []                          # 수집 뒤 시트 상담톡(chatIngest)으로 보낼 대화 — 연결 루프가 보냄

ABLY_FETCH_JS = r"""
async ({listUrls, headers, max}) => {
  const out = {rooms: [], details: {}, errors: []}; const seen = new Set();
  for (const u of listUrls) {
    try {
      const r = await fetch(u, {headers: headers, credentials: 'include'});
      if (r.status === 401 || r.status === 403) { out.auth = r.status; out.errors.push('목록 HTTP ' + r.status); continue; }
      const j = await r.json();
      for (const x of (j && j.contact_rooms) || []) { if (x && x.sno && !seen.has(x.sno) && out.rooms.length < max) { seen.add(x.sno); out.rooms.push(x); } }
    } catch (e) { out.errors.push('목록 ' + String(e).slice(0, 120)); }
  }
  for (const x of out.rooms) {
    try {
      const r = await fetch('https://api.a-bly.com/seller/contact_rooms/' + x.sno + '/', {headers: headers, credentials: 'include'});
      if (r.ok) out.details[x.sno] = await r.json(); else out.errors.push(x.sno + ' HTTP ' + r.status);
    } catch (e) { out.errors.push(x.sno + ' ' + String(e).slice(0, 120)); }
  }
  return out;
}
"""


def ably_list_urls(url):
    """화면이 보낸 목록 주소 → [진행중(화면 그대로), 완료(status=3)] — 날짜·정렬은 화면 그대로"""
    base = re.sub(r"&?status%5B%5D=\d+|&?status\[\]=\d+", "", url)
    sep = "&" if "?" in base else "?"
    return [url, base + sep + "status%5B%5D=3"]


def _ably_text(m):
    """대화 한 줄 글 — 글(1) · 주문(3) · 안내 카드(5) · 사진"""
    c = m.get("content")
    if isinstance(c, str) and c.strip():
        return c.strip()
    oi = m.get("order_item") or {}
    if isinstance(oi, dict) and oi.get("goods"):
        g = oi.get("goods") or {}
        return f"[주문 상품] {g.get('name', '')}".strip()
    g = m.get("goods")
    if isinstance(g, dict) and g.get("name"):
        return f"[상품] {g.get('name')}"
    card = m.get("card")
    if isinstance(card, dict):
        parts = [str(v).strip() for k, v in card.items() if isinstance(v, str) and v.strip() and k in ("title", "text", "description", "content", "message", "body")]
        if parts:
            return " ".join(parts)[:300]
    if m.get("image_url") or m.get("transformed_image_url"):
        return "(사진)"
    return ""


def ably_conv(room, detail):
    """에이블리 방 + 대화 → 상담톡 대화 { id, name, tag, time, preview, unread, messages, aux }"""
    detail = detail or {}
    cr = detail.get("contact_room") or room or {}
    msgs = []
    for m in detail.get("contact_messages") or []:
        if not isinstance(m, dict) or m.get("deleted_at"):
            continue
        t = _ably_text(m)
        if not t:
            continue
        msgs.append({"who": "c" if str(m.get("member_type") or "").upper() == "USER" else "s", "text": t[:2000], "time": str(m.get("created_at") or "")[:19].replace("T", " ")})
    member = (room or {}).get("member") or cr.get("member") or {}
    tag = " / ".join(x for x in (cr.get("parent_category_display"), cr.get("child_category_display")) if x)
    status = str(cr.get("get_status_display") or "")
    items = []
    goods = (room or {}).get("goods") or cr.get("goods")
    oi = cr.get("order_item") or (room or {}).get("order_item")
    if isinstance(oi, dict) and isinstance(oi.get("goods"), dict):
        g = oi["goods"]
        items.append({"img": g.get("image") or "", "name": g.get("name") or "", "option": str(oi.get("option_name") or oi.get("options") or "")[:120] if not isinstance(oi.get("options"), (list, dict)) else "",
                      "price": str(oi.get("total_price") or ""), "status": str(oi.get("status_display") or oi.get("get_status_display") or ""), "order": str(oi.get("order_number") or oi.get("sno") or "")})
    elif isinstance(goods, dict) and goods.get("name"):
        items.append({"img": goods.get("image") or "", "name": goods.get("name") or "", "option": "", "price": "", "status": "", "order": ""})
    last = msgs[-1] if msgs else {}
    return {"id": str((room or {}).get("sno") or cr.get("sno") or ""), "name": str(member.get("name") or "고객")[:60], "tag": tag[:30],
            "time": str((room or {}).get("updated_latest_message_at") or cr.get("updated_latest_message_at") or "")[:19].replace("T", " "),
            "preview": str(last.get("text") or "")[:200], "unread": 1 if (last.get("who") == "c" and status != "완료") else 0,
            "messages": msgs[-60:], "aux": {"title": f"에이블리 문의 · {status}" if status else "에이블리 문의", "lines": [x for x in (tag, status) if x], "items": items}}


def ably_board_row(G, room, conv):
    """에이블리 진행중 방 → 수집기 게시판 줄 (예전 collect_ably 와 같은 칸)"""
    rid = conv["id"]
    g = (room or {}).get("goods") or {}
    gsno = str(g.get("sno") or "") if isinstance(g, dict) else ""
    msgs = conv["messages"]
    kst = getattr(G, "kst", lambda x: x)
    return dict(업체="에이블리", 게시판="문의방", id=rid, 날짜=kst(room.get("created_at") or room.get("updated_latest_message_at") or ""),
                상품명=(g.get("name") or "") if isinstance(g, dict) else "", 상품ID=gsno, 상품링크=(f"https://m.a-bly.com/goods/{gsno}" if gsno else ""),
                관리링크=(f"https://seller-admin.a-bly.com/goods/{gsno}?iframe=true" if gsno else ""),
                글링크=f"https://seller-admin.a-bly.com/inquiry/{rid}?iframe=true",
                문의=(msgs[-1]["text"] if msgs else ""), 유형=conv.get("tag", ""),
                맥락=[{"구분": "고객" if m["who"] == "c" else "판매자", "날짜": m["time"], "내용": m["text"], "사진URL": []} for m in msgs[:-1]][-12:],
                사진URL=[], 원본={k: v for k, v in (room or {}).items() if k not in ("member",)})


def ably_inquiry_core(G, br, cfg):
    pg = br.page()
    cap = {}

    def on_req(req):
        try:
            if req.method == "GET" and ABLY_LIST_RE.search(req.url) and not cap:
                cap["url"] = req.url
                cap["headers"] = {k: v for k, v in (req.headers or {}).items()
                                  if k.lower() not in SS_HEADER_SKIP and not k.lower().startswith("sec-") and not k.startswith(":")}
        except Exception:
            pass
    pg.on("request", on_req)
    note = ""
    try:
        pg.goto("https://my.a-bly.com/inquiry", wait_until="domcontentloaded", timeout=60000)   # 껍데기를 거쳐야 로그인이 넘어감
        pg.wait_for_timeout(4000)
        if "login" in pg.url or pg.locator("input[type=password]").count() > 0:
            note = G.ably_autologin(pg) if hasattr(G, "ably_autologin") else ""
            pg.goto("https://my.a-bly.com/inquiry", wait_until="domcontentloaded", timeout=60000)
            pg.wait_for_timeout(4000)
            if "login" in pg.url or pg.locator("input[type=password]").count() > 0:
                return "로그인 필요", [], note or "에이블리 로그인 필요"
        cap.clear()
        pg.goto("https://seller-admin.a-bly.com/inquiry?iframe=true", wait_until="domcontentloaded", timeout=60000)
        for _ in range(30):
            if cap:
                break
            pg.wait_for_timeout(500)
        if "login" in pg.url:
            return "로그인 필요", [], "에이블리 로그인 필요"
        if not cap:
            return "오류", [], "문의 화면의 목록 요청을 찾지 못함"
        test = bool(cfg.get("test"))
        mx = int(cfg.get("test_limit", 3)) if test else ABLY_MAX_ROOMS
        res = pg.evaluate(ABLY_FETCH_JS, {"listUrls": ably_list_urls(cap["url"]), "headers": cap["headers"], "max": mx})
        if res.get("auth") and not res.get("rooms"):        # 1.38 화면은 떠도 판매자 API 가 거절 = 로그인 풀림 ('방 0개'로 넘어가지 않게)
            return "로그인 필요", [], f"에이블리 로그인이 풀림 (목록 HTTP {res.get('auth')}) — 메인보드 › 로그인 현황 › 에이블리 [연결]"
    finally:
        try:
            pg.close()
        except Exception:
            pass
    rows, convs = [], []
    for room in res.get("rooms") or []:
        conv = ably_conv(room, (res.get("details") or {}).get(str(room.get("sno"))) or (res.get("details") or {}).get(room.get("sno")))
        if not conv["id"]:
            continue
        convs.append(conv)
        if room.get("status") != 3 or test:          # 게시판에는 진행중 방만 (예전과 같음)
            rows.append(ably_board_row(G, room, conv))
    ABLY_CHAT[:] = convs
    err = res.get("errors") or []
    msg = (f"{note} / " if note else "") + f"진행중 방 {len(rows)}개 · 상담톡 {len(convs)}개" + (f" · 확인 필요 {len(err)}건 ({err[0]})" if err else "")
    return "ok", rows, msg


def push_ably_chat(link, say=print):
    """1.29: 수집 때 읽은 에이블리 대화 → 시트 상담톡 (platform=ably)"""
    if not ABLY_CHAT:
        return 0
    convs = list(ABLY_CHAT)
    try:
        js = link.call("chatIngest", platform="ably", convs=convs)
        ABLY_CHAT.clear()
        say(f"💬 에이블리 상담톡 {len(convs)}개 보냄 (새 {js.get('added', 0)} · 바뀜 {js.get('changed', 0)})")
        return len(convs)
    except Exception as e:
        say(f"⚠ 에이블리 상담톡 보내기 실패 (다음에 다시): {e}"[:200])
        return 0


# ───────── 1.31 (2026-11-17) 토스쇼핑 문의 = 채팅방 (API · 읽기만) ─────────
# 문서: shopping-docs.toss.im › 문의 API — GET /business-chat/rooms · GET /business-chat/rooms/{roomId}/messages
# 토큰: POST https://oauth2.cert.toss.im/token (client_credentials, scope toss-shopping-fep:write) — 약 1년, 자주 새로 받으면 막힐 수 있음
# 응답은 성공·실패 모두 HTTP 200 → resultType 으로 판단
TOSS_KEY_FILE = r"C:\Users\Public\toss_api.txt"
TOSS_API = "https://shopping-fep.toss.im/api/v3/shopping-fep"
TOSS_TOKEN_URL = "https://oauth2.cert.toss.im/token"
TOSS_EVERY = 180                 # 3분마다
TOSS_RETRY = 1800                # 키 없음 · 막힘이면 30분 뒤
TOSS_MAX_ROOMS = 40
TOSS_STATE = {"next": 0.0, "note": ""}
TOSS_INQ = {"PRODUCT": "상품 문의", "DELIVERY": "배송 문의", "EXCHANGE": "교환 문의", "RETURN": "반품 문의", "CANCEL": "취소 문의", "OTHER": "기타 문의"}


def toss_token_path():
    return os.path.join(HERE, "_toss_token.json")


def toss_keys(text):
    """키 파일 글 → {access, secret, token} — JSON · 이름=값 · 이름: 값 · 줄 두 개(키 / 시크릿) 모두 받음"""
    text = (text or "").strip().lstrip("\ufeff")
    out = {"access": "", "secret": "", "token": ""}
    pairs = []
    try:
        js = json.loads(text)
        def walk(o):
            if isinstance(o, dict):
                for k, v in o.items():
                    if isinstance(v, (dict, list)):
                        walk(v)
                    elif v is not None:
                        pairs.append((str(k), str(v).strip()))
            elif isinstance(o, list):
                for v in o:
                    walk(v)
        walk(js)
    except Exception:
        for line in text.splitlines():
            m = re.match(r"\s*([A-Za-z_\-\. 가-힣]+?)\s*[=:]\s*(\S.*?)\s*$", line)
            if m and not line.strip().startswith("#"):
                pairs.append((m.group(1), m.group(2).strip().strip('"').strip("'")))
    for k, v in pairs:
        kk = re.sub(r"[^a-z가-힣]", "", k.lower())
        if not v:
            continue
        if "secret" in kk or "시크릿" in kk:
            out["secret"] = out["secret"] or v
        elif "token" in kk or "토큰" in kk:
            out["token"] = out["token"] or v
        elif "access" in kk or "client" in kk or "apikey" in kk or kk in ("key", "id", "키", "액세스키"):
            out["access"] = out["access"] or v
    if not out["access"] and not out["token"]:
        bare = [x.strip() for x in text.splitlines() if x.strip() and not x.strip().startswith("#") and not re.search(r"[=:]", x)]
        if len(bare) == 1 and bare[0].startswith("eyJ"):
            out["token"] = bare[0]
        elif len(bare) >= 2:
            out["access"], out["secret"] = bare[0], bare[1]
    return out


def _toss_req(url, data=None, headers=None, timeout=20):
    import urllib.request, urllib.error
    req = urllib.request.Request(url, data=data, headers=headers or {}, method="POST" if data is not None else "GET")
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            return r.status, r.read().decode("utf-8", "replace")
    except urllib.error.HTTPError as e:
        return e.code, e.read().decode("utf-8", "replace")


def toss_token(keys, fresh=False):
    """토큰 — 저장해 둔 것을 쓰고, 없거나 끝났거나 fresh 면 새로 받음"""
    if keys.get("token") and not keys.get("access"):
        return keys["token"]
    p = toss_token_path()
    if not fresh:
        try:
            with open(p, encoding="utf-8") as f:
                t = json.load(f)
            if t.get("access") == hashlib.sha256(keys["access"].encode()).hexdigest()[:16] and t.get("exp", 0) > time.time() + 3600 and t.get("token"):
                return t["token"]
        except Exception:
            pass
    if not keys.get("access") or not keys.get("secret"):
        raise RuntimeError("키 파일에서 Access Key · Secret Key 를 찾지 못함")
    import urllib.parse
    body = urllib.parse.urlencode({"grant_type": "client_credentials", "client_id": keys["access"], "client_secret": keys["secret"],
                                   "scope": "toss-shopping-fep:write"}).encode()
    code, txt = _toss_req(TOSS_TOKEN_URL, body, {"Content-Type": "application/x-www-form-urlencoded", "Accept": "application/json; charset=UTF-8"})
    try:
        js = json.loads(txt)
    except Exception:
        js = {}
    tok = js.get("access_token") or (js.get("success") or {}).get("accessToken") if isinstance(js, dict) else ""
    if code != 200 or not tok:
        raise RuntimeError(f"토큰 발급 실패 (HTTP {code}) {str(js.get('error_description') or js.get('error') or txt)[:160]}")
    try:
        with open(p, "w", encoding="utf-8") as f:
            json.dump({"access": hashlib.sha256(keys["access"].encode()).hexdigest()[:16], "token": tok,
                       "exp": time.time() + float(js.get("expires_in") or 86400) - 60}, f)
    except Exception:
        pass
    return tok


def toss_get(keys, path, params=None):
    """GET → success 묶음 (실패면 RuntimeError) · 401 이면 토큰을 한 번만 새로 받아 다시"""
    import urllib.parse
    url = TOSS_API + path + ("?" + urllib.parse.urlencode(params) if params else "")
    for fresh in (False, True):
        tok = toss_token(keys, fresh)
        code, txt = _toss_req(url, headers={"Authorization": f"Bearer {tok}", "Accept": "application/json"})
        if code == 401 and not fresh and keys.get("access"):
            continue
        try:
            js = json.loads(txt)
        except Exception:
            raise RuntimeError(f"HTTP {code} {txt[:160]}")
        if code != 200 or js.get("resultType") != "SUCCESS":
            err = js.get("error") or {}
            raise RuntimeError(f"HTTP {code} {err.get('errorCode') or js.get('resultType') or ''} {str(err.get('reason') or txt)[:160]}".strip())
        return js.get("success") or {}
    raise RuntimeError("인증 실패 (401) — 키 권한 · 호출 IP 등록 확인")


def _toss_time(v):
    """'2026-11-17T05:08:03Z' 등 → 한국 시각 'YYYY-MM-DD HH:MM:SS'"""
    s = str(v or "")
    try:
        d = datetime.datetime.fromisoformat(s.replace("Z", "+00:00"))
        if d.tzinfo:
            d = d.astimezone(datetime.timezone(datetime.timedelta(hours=9)))
        return d.strftime("%Y-%m-%d %H:%M:%S")
    except Exception:
        return s[:19].replace("T", " ")


def _toss_card_text(card):
    ri = (card or {}).get("renderInfo") or {}
    t = " · ".join(str(x) for x in (TOSS_INQ.get(str((card or {}).get("inquiryType") or ""), ""), ri.get("title"), ri.get("subtitle")) if x)
    return f"[문의 카드] {t}" if t else ""


def toss_conv(room, msgs):
    """토스 방 + 메시지 → 상담톡 대화 { id, name, tag, time, preview, unread, messages, aux }"""
    room = room or {}
    rcv = room.get("receiver") or {}
    cust = str(rcv.get("tossUserNo") or "")
    sess = room.get("lastSession") or {}
    card = sess.get("startCard") or {}
    out = []
    for m in sorted(msgs or [], key=lambda x: (str(x.get("sentAt") or ""), int(x.get("messageId") or 0))):
        c = m.get("content") or {}
        t = str(c.get("text") or "").strip()
        if not t and c.get("card"):
            t = _toss_card_text(c.get("card"))
        imgs = [u for u in (c.get("imageUrls") or []) if isinstance(u, str)]
        if imgs:
            t = (t + " " if t else "") + f"(사진 {len(imgs)}장)"
        if not t:
            continue
        st = str(m.get("senderType") or "").upper()
        if cust and str(m.get("senderId") or "") == cust:
            who = "c"
        elif st and re.search(r"USER|CUSTOMER|BUYER|CONSUMER", st):
            who = "c"
        else:
            who = "s"
        out.append({"who": who, "text": t[:2000], "time": _toss_time(m.get("sentAt"))})
    if not out and room.get("lastMessage"):
        lm = room["lastMessage"]
        txt = str(lm.get("content") or "").strip()
        if txt:
            out.append({"who": "c" if re.search(r"USER|CUSTOMER|BUYER|CONSUMER", str(lm.get("senderType") or "").upper()) else "s", "text": txt[:2000], "time": _toss_time(lm.get("sentAt"))})
    ri = card.get("renderInfo") or {}
    inq = TOSS_INQ.get(str(card.get("inquiryType") or ""), "")
    status = "진행중" if str(room.get("sessionStatus") or sess.get("status") or "").upper() == "ACTIVE" else "종료"
    items = []
    if ri.get("title") or ri.get("thumbnail"):
        ids = card.get("entryRefIds") or {}
        order = " ".join(f"{v}" for k, v in ids.items() if v not in (None, "")) if isinstance(ids, dict) else str(ids)
        items.append({"img": str(ri.get("thumbnail") or ""), "name": str(ri.get("title") or ""), "option": str(ri.get("subtitle") or ""),
                      "price": "", "status": str(ri.get("badge") or ""), "order": order[:40]})
    last = out[-1] if out else {}
    lm = room.get("lastMessage") or {}
    return {"id": str(room.get("roomId") or ""), "name": str(rcv.get("name") or "고객")[:60], "tag": inq[:30],
            "time": _toss_time(lm.get("sentAt") or sess.get("startedAt")),
            "preview": str(last.get("text") or lm.get("content") or "")[:200],
            "unread": int(room.get("unreadCount") or 0),
            "messages": out[-60:], "aux": {"title": f"토스쇼핑 문의 · {status}", "lines": [x for x in (inq, status, str(ri.get("title") or "")) if x], "items": items}}


def toss_collect(keys, max_rooms=TOSS_MAX_ROOMS):
    pairs, errs = toss_collect_pairs(keys, max_rooms)
    return [c for _, c in pairs], errs


def toss_collect_pairs(keys, max_rooms=TOSS_MAX_ROOMS):
    """[(방, 상담톡 대화)] · 오류 목록"""
    rooms, page = [], 0
    while len(rooms) < max_rooms and page < 5:
        js = toss_get(keys, "/business-chat/rooms", {"filter": "ALL", "page": page, "size": min(100, max_rooms)})
        rooms += js.get("rooms") or []
        if not js.get("hasNext"):
            break
        page += 1
    convs, errs = [], []
    for room in rooms[:max_rooms]:
        rid = room.get("roomId")
        if rid in (None, ""):
            continue
        try:
            js = toss_get(keys, f"/business-chat/rooms/{rid}/messages", {"before": 0, "limit": 40})
            msgs = js.get("messages") or []
        except Exception as e:
            msgs = []
            errs.append(f"{rid} {e}"[:120])
        conv = toss_conv(room, msgs)
        if conv["id"]:
            convs.append((room, conv))
    return convs, errs


def toss_read_keys(path=None):
    path = path or TOSS_KEY_FILE
    try:
        text = open(path, encoding="utf-8-sig").read()
    except UnicodeDecodeError:
        text = open(path, encoding="cp949").read()
    return toss_keys(text)


def toss_board_row(room, conv):
    """토스 방 → 수집기 게시판 줄 (에이블리 문의방과 같은 칸)"""
    card = ((room or {}).get("lastSession") or {}).get("startCard") or {}
    ri = card.get("renderInfo") or {}
    msgs = conv["messages"]
    last_c = next((m for m in reversed(msgs) if m["who"] == "c"), {})
    return dict(업체="토스", 게시판="문의방", id=conv["id"], 날짜=last_c.get("time") or conv.get("time") or "",
                상품명=str(ri.get("title") or ""), 상품ID="", 상품링크=str(ri.get("link") or ""),
                관리링크="https://shopping-seller.toss.im", 글링크="https://shopping-seller.toss.im",
                문의=last_c.get("text") or conv.get("preview") or "", 유형=conv.get("tag", ""), 옵션=str(ri.get("subtitle") or ""),
                맥락=[{"구분": "고객" if m["who"] == "c" else "판매자", "날짜": m["time"], "내용": m["text"], "사진URL": []} for m in msgs[:-1]][-12:],
                사진URL=[], 원본={"roomId": conv["id"], "sessionStatus": (room or {}).get("sessionStatus"), "unreadCount": (room or {}).get("unreadCount"), "startCard": card})


def toss_keys_saved(cfg=None):
    """1.33: 웹에서 저장한 토스 키 (이 PC 설정에 암호화) — 없으면 None"""
    try:
        G = _G()
        c = cfg if cfg and cfg.get("toss_access") else G.load_cfg()
        if c.get("toss_access") and c.get("toss_secret_enc"):
            return {"access": c["toss_access"], "secret": G.dec_secret(c["toss_secret_enc"]), "token": ""}
    except Exception:
        pass
    return None


def toss_find_keys(key_file=None, cfg=None):
    """키 찾기: 웹에서 저장한 키 → 키 파일. 없으면 None"""
    k = toss_keys_saved(cfg)
    if k:
        return k
    path = key_file or TOSS_KEY_FILE
    return toss_read_keys(path) if os.path.exists(path) else None


def toss_source(key_file=None, cfg=None):
    if toss_keys_saved(cfg):
        return "own"
    return "file" if os.path.exists(key_file or TOSS_KEY_FILE) else ""


def toss_board_collect(cfg, key_file=None):
    """게시판 수집용: (상태, 줄, 메모) — 진행중 + 고객이 마지막에 말한 방 (테스트면 최근 n개)"""
    keys = toss_find_keys(key_file, cfg)
    if not keys:
        return "키 없음", [], "토스 API 키가 없습니다 — ⚙ 설정 › 🩷 토스쇼핑 API 에 넣어 주세요"
    test = bool(cfg.get("test"))
    pairs, errs = toss_collect_pairs(keys)
    rows = []
    for room, conv in pairs:
        active = str((room or {}).get("sessionStatus") or "").upper() == "ACTIVE"
        waiting = bool(conv["messages"]) and conv["messages"][-1]["who"] == "c"
        if test or (active and waiting):
            rows.append(toss_board_row(room, conv))
        if test and len(rows) >= int(cfg.get("test_limit", 3)):
            break
    return "ok", rows, f"방 {len(pairs)}개 중 답할 방 {len(rows)}개" + (f" · 확인 필요 {len(errs)}건 ({errs[0]})" if errs else "")


def add_toss_to_result(fn, cfg, say=print, key_file=None):
    """1.32: 게시판 수집 결과 파일에 토스 줄 덧붙임 (토스가 켜져 있을 때만)"""
    on = (cfg.get("vendors") or {}).get("토스")
    if not fn or on is False or (on is None and not toss_source(key_file, cfg)):
        return 0                      # 끔 · 또는 아직 고른 적 없고 키 파일도 없으면 조용히 건너뜀
    try:
        d = json.load(open(fn, encoding="utf-8"))
    except Exception:
        return 0
    say("토스 수집 중… (API · 읽기만)")
    try:
        st, rows, note = toss_board_collect(cfg, key_file)
    except Exception as e:
        st, rows, note = "오류", [], f"{e}"[:300]
    if cfg.get("test"):
        for r in rows:
            r["가상"] = True
    d.setdefault("업체결과", {})["토스"] = {"상태": st, "건수": len(rows), "메모": note[:300]}
    d["rows"] = (d.get("rows") or []) + rows
    json.dump(d, open(fn, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    say(f"  → 토스: {st} {len(rows)}건 ({note})"[:200])
    return len(rows)


def run_toss_key_job(job, cfg, say, d):
    """1.33: 웹에서 잠가 보낸 토스 Access Key · Secret Key 저장 (비었으면 시험만) → 방 목록 1개 읽어 연결 확인"""
    G = _G()
    body = job.get("body") or {}
    if body.get("access") and body.get("secret"):
        key = rsa_key(d)
        acc, sec = rsa_decrypt(key, body["access"]).strip(), rsa_decrypt(key, body["secret"]).strip()
        if not acc or not sec:
            return False, "Access Key · Secret Key 가 비어 있습니다", {}
        c = G.load_cfg(); c["toss_access"] = acc; c["toss_secret_enc"] = G.enc_secret(sec); G.save_cfg(c)
        try:
            os.remove(toss_token_path())          # 키가 바뀌면 토큰도 새로
        except Exception:
            pass
        saved = "토스 키 저장 · "
    else:
        saved = ""
    _SETUP_CACHE["info"] = None
    keys = toss_find_keys()
    if not keys:
        return False, saved + "키가 없습니다 — Access Key · Secret Key 를 넣고 [저장]", {"toss": {"ok": False}}
    try:
        js = toss_get(keys, "/business-chat/rooms", {"filter": "ALL", "page": 0, "size": 1})
    except Exception as e:
        TOSS_STATE["note"] = f"{e}"[:200]
        return False, saved + f"❌ 연결 실패: {e}"[:300] + " (토스 파트너센터 › 자체 개발: 키 · 호출 IP 확인)", {"toss": {"ok": False}}
    TOSS_STATE.update(next=0.0, note="ok")           # 바로 상담톡 읽기
    n = len(js.get("rooms") or [])
    return True, saved + f"✅ 토스 문의 API 연결됨 (문의방 {'있음' if n else '없음'})", {"toss": {"ok": True}}


def push_toss_chat(link, say=print, now=None, key_file=None):
    """1.31: 3분마다 토스 문의 방을 읽어 시트 상담톡 (platform=toss) — 읽기만"""
    now = time.time() if now is None else now
    if now < TOSS_STATE["next"]:
        return 0
    path = key_file or TOSS_KEY_FILE
    try:
        keys = toss_find_keys(key_file)
    except Exception:
        keys = None
    if not keys:
        TOSS_STATE["next"] = now + TOSS_RETRY
        if TOSS_STATE["note"] != "nokey":
            TOSS_STATE["note"] = "nokey"
            say(f"토스 문의: 키가 없어 건너뜀 (웹 ⚙ 설정 › 토스쇼핑 API 또는 {path}) — 30분마다 다시 봄")
        return 0
    try:
        convs, errs = toss_collect(keys)
    except Exception as e:
        TOSS_STATE["next"] = now + TOSS_RETRY
        note = f"{e}"[:200]
        if TOSS_STATE["note"] != note:
            TOSS_STATE["note"] = note
            say(f"⚠ 토스 문의 읽기 실패 (30분 뒤 다시): {note}")
        return 0
    TOSS_STATE["next"] = now + TOSS_EVERY
    if TOSS_STATE["note"] != "ok":
        TOSS_STATE["note"] = "ok"
        say(f"💬 토스 문의 읽기 됨 — 방 {len(convs)}개" + (f" · 확인 필요 {len(errs)}건 ({errs[0]})" if errs else ""))
    if not convs:
        return 0
    try:
        js = link.call("chatIngest", platform="toss", convs=convs)
        if js.get("added") or js.get("changed"):
            say(f"💬 토스 상담톡 {len(convs)}개 보냄 (새 {js.get('added', 0)} · 바뀜 {js.get('changed', 0)})")
        return len(convs)
    except Exception as e:
        TOSS_STATE["next"] = now + 60
        say(f"⚠ 토스 상담톡 보내기 실패 (1분 뒤 다시): {e}"[:200])
        return 0


# ───────── 1.34 (2026-11-17) 토스쇼핑 상품 Q&A · 상품 리뷰 = 판매자센터 화면 (읽기만) ─────────
# 공식 API 에 상품 Q&A · 리뷰가 없음 → 수집기 브라우저로 판매자센터를 열고, 화면이 스스로 받는 목록 응답을 그대로 읽음 (에이블리와 같은 방식)
#  · 상품 Q&A 목록: GET api-public.toss.im/…/shopping-chat/product-qna?tab=… → items[{qnaId, productName, productItemName, contentPreview, customerName, regDt, answered}]
#    상세: …/product-qna/{qnaId} → {product{productId, productName, productItemName, thumbnailUrl}, question{customerName, content, regDt}, answers[{content, regDt}]}
#    상세·답변대기 목록은 화면이 보낸 요청의 머리말(판매자 번호 등)을 그대로 써서 이 PC 브라우저 안에서만 다시 받음
#  · 리뷰 목록: GET api-public.toss.im/…/shopping-review/product/reviews → 화면이 받은 응답에서 리뷰처럼 보이는 항목을 읽음
#  · 로그인은 토스 앱 인증이라 사람이 직접 (메인보드 › 로그인 현황 › 토스 [연결])
TOSS_SELLER = "https://shopping-seller.toss.im"
TOSS_QNA_RE = re.compile(r"api-public\.toss\.im/.*/shopping-chat/product-qna(\?|$)")
TOSS_REVIEW_RE = re.compile(r"api-public\.toss\.im/.*/shopping-review/.*reviews")
TOSS_QNA_MAX = 40

TOSS_QNA_JS = r"""
async ({listUrl, headers, max, waitingOnly}) => {
  const out = {items: [], details: {}, errors: []};
  const urls = [];
  try { const u = new URL(listUrl); if (waitingOnly) u.searchParams.set('tab', 'WAITING_ANSWER'); urls.push(u.toString()); } catch (e) { urls.push(listUrl); }
  const seen = new Set();
  for (let u of urls) {
    for (let page = 0; page < 5 && u && out.items.length < max; page++) {
      try {
        const r = await fetch(u, {headers: headers, credentials: 'include'});
        if (!r.ok) { out.errors.push('목록 HTTP ' + r.status); break; }
        const j = await r.json(); const d = (j && j.success) || j || {};
        for (const x of d.items || []) { if (x && x.qnaId != null && !seen.has(x.qnaId) && out.items.length < max) { seen.add(x.qnaId); out.items.push(x); } }
        const nc = d.paging && d.paging.nextCursor;
        if (!nc) break;
        const nu = new URL(u); nu.searchParams.set('cursor', nc); u = nu.toString();
      } catch (e) { out.errors.push('목록 ' + String(e).slice(0, 120)); break; }
    }
  }
  for (const x of out.items) {
    try {
      const base = listUrl.split('?')[0];
      const r = await fetch(base + '/' + x.qnaId, {headers: headers, credentials: 'include'});
      if (r.ok) { const j = await r.json(); out.details[x.qnaId] = (j && j.success) || j; } else out.errors.push(x.qnaId + ' HTTP ' + r.status);
    } catch (e) { out.errors.push(x.qnaId + ' ' + String(e).slice(0, 120)); }
  }
  return out;
}
"""


def _toss_dt(v):
    """'2026-11-16T20:35:43' · 밀리초 숫자 → '2026-11-16 20:35'"""
    if isinstance(v, (int, float)) and v > 1e11:
        return datetime.datetime.fromtimestamp(v / 1000).strftime("%Y-%m-%d %H:%M")
    return str(v or "")[:16].replace("T", " ")


def _toss_payload(js):
    """토스 응답 껍데기 {resultType, success:{…}} 벗기기"""
    if isinstance(js, dict) and isinstance(js.get("success"), (dict, list)):
        return js["success"]
    return js


def toss_qna_row(item, detail):
    """토스 상품 Q&A 1건 → 수집기 게시판 줄 (업체=토스, 게시판=상품Q&A)"""
    detail = detail if isinstance(detail, dict) else {}
    p = detail.get("product") or {}
    q = detail.get("question") or {}
    ans = [a for a in (detail.get("answers") or []) if isinstance(a, dict)]
    qid = str(item.get("qnaId") or detail.get("qnaId") or "")
    맥락 = [{"구분": "판매자", "날짜": _toss_dt(a.get("regDt")), "내용": str(a.get("content") or ""), "사진URL": []} for a in ans]
    return dict(업체="토스", 게시판="상품Q&A", id=f"qna-{qid}", 날짜=_toss_dt(q.get("regDt") or item.get("regDt")),
                상품명=str(p.get("productName") or item.get("productName") or ""), 상품ID=str(p.get("productId") or ""),
                옵션=str(p.get("productItemName") or item.get("productItemName") or ""), 상품링크="", 상품이미지=str(p.get("thumbnailUrl") or ""),
                관리링크=f"{TOSS_SELLER}/product-qna", 글링크=f"{TOSS_SELLER}/product-qna",
                문의=str(q.get("content") or item.get("contentPreview") or ""), 작성자=str(q.get("customerName") or item.get("customerName") or ""),
                유형="상품 Q&A", 답변여부=bool(item.get("answered") or ans), 맥락=맥락[-12:], 사진URL=[],
                원본={"qnaId": item.get("qnaId"), "answered": item.get("answered"), "read": item.get("read")})


def _toss_review_items(js):
    """리뷰 응답에서 리뷰처럼 보이는 항목 (필드 이름이 정해지지 않아 넓게)"""
    out = []

    def walk(o, depth=0):
        if depth > 6:
            return
        if isinstance(o, dict):
            keys = set(o)
            if (keys & {"reviewId", "id", "productReviewId"}) and (keys & {"content", "contents", "reviewContent", "text"}):
                out.append(o)
                return
            for v in o.values():
                walk(v, depth + 1)
        elif isinstance(o, list):
            for v in o:
                walk(v, depth + 1)
    walk(_toss_payload(js))
    return out


def toss_review_row(it):
    """토스 리뷰 1건 → 수집기 리뷰 줄 (답글은 아직 읽기만)"""
    g = lambda *ks: next((it[k] for k in ks if it.get(k) not in (None, "")), "")
    p = it.get("product") if isinstance(it.get("product"), dict) else {}
    rating = g("rating", "score", "starRating", "star", "reviewScore")
    imgs = []
    for k in ("attachments", "images", "imageUrls", "photos", "files", "medias"):
        for x in it.get(k) or []:
            u = x if isinstance(x, str) else (x.get("url") or x.get("imageUrl") or x.get("thumbnailUrl") or "") if isinstance(x, dict) else ""
            if u:
                imgs.append(u)
    reply = g("reply", "answer", "comment", "sellerReply")
    reply_txt = reply.get("content", "") if isinstance(reply, dict) else str(reply or "")
    return dict(업체="토스", 게시판="리뷰", id=str(g("reviewId", "productReviewId", "id")), 날짜=_toss_dt(g("regDt", "createdAt", "createdDt", "writtenAt", "reviewDt")),
                상품명=str(g("productName") or p.get("productName") or ""), 상품ID=str(g("productId") or p.get("productId") or ""),
                옵션=str(g("productItemName", "optionName", "itemName") or p.get("productItemName") or ""), 상품링크="",
                상품이미지=str(g("thumbnailUrl", "productImageUrl") or p.get("thumbnailUrl") or ""),
                별점=rating, 내용=str(g("content", "contents", "reviewContent", "text")), 답글=reply_txt, 답글여부=bool(reply_txt), 답글불가=True,
                사진URL=imgs[:10], 원본={k: v for k, v in it.items() if k not in ("customer", "member")})


def toss_screen_core(G, br, cfg, qna=True, reviews=True):
    """수집기 브라우저로 토스 판매자센터를 열어 Q&A · 리뷰 읽기 → {"qna": (상태, 줄, 메모), "review": (…)}"""
    pg = br.page()
    cap = {"qna": None, "rv": []}

    def heads(req):
        return {k: v for k, v in (req.headers or {}).items() if k.lower() not in SS_HEADER_SKIP and not k.lower().startswith("sec-") and not k.startswith(":")}

    def on_resp(resp):
        try:
            req = resp.request
            if req.method != "GET":
                return
            if TOSS_QNA_RE.search(resp.url) and resp.status == 200 and cap["qna"] is None:
                cap["qna"] = {"url": resp.url, "headers": heads(req)}
            elif TOSS_REVIEW_RE.search(resp.url):
                cap["rv"].append((resp.status, resp.json() if resp.status == 200 else None))
        except Exception:
            pass
    pg.on("response", on_resp)
    out, test = {}, bool(cfg.get("test"))
    lim = int(cfg.get("test_limit", 3))
    need_login = ("로그인 필요", [], "토스 판매자센터 로그인 필요 — 메인보드 › 로그인 현황 › 토스 [연결] (토스 앱 인증, 수집기 PC 앞에서)")
    try:
        pg.goto(f"{TOSS_SELLER}/product-qna", wait_until="domcontentloaded", timeout=60000)
        for _ in range(30):
            if cap["qna"]:
                break
            pg.wait_for_timeout(500)
        u = (pg.url or "").lower()
        if not cap["qna"] and ("shopping-seller.toss.im/product-qna" not in u or any(k in u for k in ("login", "signin", "sign-in"))):
            return {k: need_login for k, on in (("qna", qna), ("review", reviews)) if on}
        if qna:
            if not cap["qna"]:
                out["qna"] = ("오류", [], "Q&A 화면의 목록 요청을 찾지 못함")
            else:
                res = pg.evaluate(TOSS_QNA_JS, {"listUrl": cap["qna"]["url"], "headers": cap["qna"]["headers"],
                                                "max": lim if test else TOSS_QNA_MAX, "waitingOnly": not test})
                det = res.get("details") or {}
                rows = [toss_qna_row(it, det.get(str(it.get("qnaId"))) or det.get(it.get("qnaId"))) for it in res.get("items") or []]
                rows = [r for r in rows if test or not r["답변여부"]]
                err = res.get("errors") or []
                out["qna"] = ("ok", rows, f"답변 대기 Q&A {len(rows)}건" + (f" · 확인 필요 {len(err)}건 ({err[0]})" if err else ""))
        if reviews:
            cap["rv"].clear()
            pg.goto(f"{TOSS_SELLER}/product-reviews", wait_until="domcontentloaded", timeout=60000)
            for _ in range(30):
                if cap["rv"]:
                    break
                pg.wait_for_timeout(500)
            pg.wait_for_timeout(1500)
            oks = [js for st, js in cap["rv"] if st == 200 and js is not None]
            if not cap["rv"]:
                out["review"] = ("오류", [], "리뷰 화면의 목록 응답을 찾지 못함")
            elif not oks:
                out["review"] = ("오류", [], f"리뷰 목록 HTTP {cap['rv'][0][0]}")
            else:
                cutoff = (datetime.datetime.now() - datetime.timedelta(days=int(cfg.get("review_days", cfg.get("days", 30))))).strftime("%Y-%m-%d")
                seen, rows = set(), []
                for js in oks:
                    for it in _toss_review_items(js):
                        r = toss_review_row(it)
                        if not r["id"] or r["id"] in seen:
                            continue
                        seen.add(r["id"])
                        if test or ((not r["날짜"] or r["날짜"][:10] >= cutoff) and not r["답글여부"]):
                            rows.append(r)
                if test:
                    rows = rows[:lim]
                out["review"] = ("ok", rows, f"리뷰 {len(seen)}건 확인 · 이번 {len(rows)}건 (토스 리뷰 답글은 아직 읽기만)" if seen else "등록된 리뷰 없음")
    finally:
        try:
            pg.close()
        except Exception:
            pass
    return out


def toss_screen_on(cfg, part):
    """토스 화면 수집을 할지: 웹·수집기에서 토스를 켰을 때만 (아직 고른 적 없으면 로그인 성공한 적 있을 때)"""
    V = cfg.get("vendors") or {}
    if part == "review":
        V = {**V, **(cfg.get("review_vendors") or {})}
    on = V.get("토스")
    return on is True or (on is None and bool(cfg.get("toss_login_ok")))


def add_toss_screen_to_result(G, fn, cfg, say=print, qna=True, reviews=True):
    """1.34: 결과 파일에 토스 상품 Q&A(게시판) · 리뷰 덧붙임"""
    qna = qna and toss_screen_on(cfg, "qna")
    reviews = reviews and toss_screen_on(cfg, "review")
    if not fn or not (qna or reviews):
        return 0
    try:
        d = json.load(open(fn, encoding="utf-8"))
    except Exception:
        return 0
    say("토스 판매자센터 화면 읽는 중… (" + " · ".join(x for x, on in (("상품 Q&A", qna), ("리뷰", reviews)) if on) + ", 읽기만)")
    try:
        with G.Browser(cfg.get("show_browser")) as br:
            res = toss_screen_core(G, br, cfg, qna=qna, reviews=reviews)
    except Exception as e:
        res = {k: ("오류", [], f"브라우저 실행 실패: {e}"[:300]) for k, on in (("qna", qna), ("review", reviews)) if on}
    n = 0
    if "qna" in res:
        st, rows, note = res["qna"]
        if cfg.get("test"):
            for r in rows:
                r["가상"] = True
        vr = d.setdefault("업체결과", {})
        prev = vr.get("토스")
        if prev:                                   # 문의방(API) 결과와 합침 — 하나라도 문제면 그 상태
            vr["토스"] = {"상태": prev.get("상태") if prev.get("상태") != "ok" else st, "건수": int(prev.get("건수") or 0) + len(rows),
                         "메모": f"{prev.get('메모') or prev.get('메시지') or ''} / 상품 Q&A: {note}"[:300]}
        else:
            vr["토스"] = {"상태": st, "건수": len(rows), "메모": f"상품 Q&A: {note}"[:300]}
        d["rows"] = (d.get("rows") or []) + rows
        n += len(rows)
        say(f"  → 토스 상품 Q&A: {st} {len(rows)}건 ({note})"[:200])
    if "review" in res:
        st, rows, note = res["review"]
        for r in rows:
            r["게시판"] = "리뷰"
            if cfg.get("test"):
                r["가상"] = True
        d.setdefault("리뷰결과", {})["토스"] = {"상태": st, "건수": len(rows), "메모": note[:300]}
        d["리뷰"] = (d.get("리뷰") or []) + rows
        n += len(rows)
        say(f"  → 토스 리뷰: {st} {len(rows)}건 ({note})"[:200])
    if any(x[0] == "ok" for x in res.values()):
        try:
            c = G.load_cfg(); c["toss_login_ok"] = True; G.save_cfg(c)
        except Exception:
            pass
    json.dump(d, open(fn, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    return n


def patch_review_collectors(G):
    G._v3_review_patch = True
    if getattr(G, "run_collect", None) and not getattr(G, "_v3_orig_run_collect", None):   # 1.32 게시판 수집에 토스
        G._v3_orig_run_collect = G.run_collect

        def run_collect(cfg, say):
            fn = G._v3_orig_run_collect(cfg, say)
            try:
                add_toss_to_result(fn, cfg, say)
            except Exception as e:
                say(f"⚠ 토스 수집 실패: {e}"[:200])
            try:                                          # 1.34 상품 Q&A (+ 리뷰) — 판매자센터 화면
                add_toss_screen_to_result(G, fn, cfg, say, qna=True, reviews=not cfg.get("no_reviews"))
            except Exception as e:
                say(f"⚠ 토스 화면 수집 실패: {e}"[:200])
            return fn
        G.run_collect = run_collect
    if getattr(G, "run_reviews", None) and not getattr(G, "_v3_orig_run_reviews", None):   # 1.34 리뷰 수집에 토스
        G._v3_orig_run_reviews = G.run_reviews

        def run_reviews(cfg, say):
            fn = G._v3_orig_run_reviews(cfg, say)
            try:
                c = dict(cfg); c["vendors"] = {**cfg.get("vendors", {}), **cfg.get("review_vendors", {})}
                c["days"] = int(cfg.get("review_days", cfg.get("days", 30)))
                add_toss_screen_to_result(G, fn, c, say, qna=False, reviews=True)
            except Exception as e:
                say(f"⚠ 토스 리뷰 수집 실패: {e}"[:200])
            return fn
        G.run_reviews = run_reviews
    patch_makeshop_charset(G)
    if getattr(G, "collect_reviews_makeshop", None) and not getattr(G, "_v3_orig_ms_reviews", None):   # 1.50 리뷰 목록 못 읽음
        G._v3_orig_ms_reviews = G.collect_reviews_makeshop

        def collect_reviews_makeshop(br, cfg, say=None):
            st, rows, note = G._v3_orig_ms_reviews(br, cfg, say)
            if st == "오류" and "표를 못 읽음" in str(note):     # 목록이 늦게 뜬 것이면 두 번째에 읽힘
                time.sleep(3)
                st, rows, note = G._v3_orig_ms_reviews(br, cfg, say)
                if st == "오류" and "표를 못 읽음" in str(note):  # 12/3: 관리자 로그인이 반쯤 풀려 목록이 계속 '불러오는 중'
                    return "로그인 필요", [], "메이크샵 리뷰 목록이 안 불러와짐 (관리자 로그인이 반쯤 풀린 것으로 보임) — [🔑 로그인] 메이크샵 뒤 다시 수집"
            return st, rows, note
        G.collect_reviews_makeshop = collect_reviews_makeshop
    if getattr(G, "collect_ably", None):                  # 1.29 에이블리 문의(채팅방)
        G._v3_orig_ably = G.collect_ably

        def collect_ably(br, cfg):
            try:
                return ably_inquiry_core(G, br, cfg)
            except Exception as e:
                return "오류", [], f"에이블리 문의 수집 실패: {e}"[:300]
        G.collect_ably = collect_ably
    orig_ss = getattr(G, "collect_reviews_smartstore", None)
    if getattr(G, "collect_reviews_zigzag", None) and hasattr(G, "kst"):
        def collect_reviews_zigzag(br, cfg):
            try:
                return run_offscreen(br, lambda b: zz_reviews_core(G, b, cfg))
            except Exception as e:
                return "오류", [], f"지그재그 리뷰 창 실행 실패: {e}"[:300]
        G._v3_orig_zz_reviews = G.collect_reviews_zigzag
        G.collect_reviews_zigzag = collect_reviews_zigzag
    if orig_ss:
        def collect_reviews_smartstore(br, cfg):   # 1.8: 일반 크롬(네이버 전용 프로필, 화면 밖) · 1.9: 리뷰 기간(30일) 전체
            try:
                if find_chrome() and hasattr(br, "pw"):
                    with NativeChrome(G, pw=br.pw, offscreen=True) as nb:
                        return ss_reviews_core(G, nb, cfg)
                return run_offscreen(br, lambda b: ss_reviews_core(G, b, cfg))
            except Exception as e:
                return "오류", [], f"스마트스토어 리뷰 창 실행 실패: {e}"[:300]
        G._v3_orig_ss_reviews = orig_ss
        G.collect_reviews_smartstore = collect_reviews_smartstore


# ───────── 1.39 (2026-11-25) 스마트스토어 톡톡 구조 확인 — 한 번만 · 읽기만 ─────────
# 톡톡은 판매자센터(sell.smartstore.naver.com/#/talktalk/chat) 한 창 안에서 대화를 바꾸는 방식이라 대화창을 칸에 붙일 수 없음
# → 수집기가 그 화면이 주고받는 데이터를 읽어 상담톡 칸으로 넣으려면, 먼저 요청 주소·칸 이름을 알아야 함
# 여기서는 화면을 열어 15초 동안 오가는 요청의 '주소와 칸 이름(모양)'만 _talk_probe.json 에 남김
#   · 고객 이름·대화 글·전화번호 같은 값은 남기지 않음 (글자는 길이만, 숫자는 num, 영문 대문자 코드값(상태 등)만 그대로)
#   · 아무것도 누르지 않음 (대화를 열면 읽음 표시가 바뀔 수 있어서)
#   · 파일이 이미 있으면 다시 안 함 — 다시 하려면 파일을 지우면 됨
TALK_URL = "https://sell.smartstore.naver.com/#/talktalk/chat"
TALK_PROBE_FILE = "_talk_probe.json"
TALK_PROBE_STATE = {"next": 0.0}
TALK_PROBE_RETRY = 3600
TALK_PROBE_MAX = 150

TALK_CLASS_JS = r"""
() => {
  const cls = {}, tags = {}, data = {};
  for (const el of document.querySelectorAll('*')) {
    tags[el.tagName] = (tags[el.tagName] || 0) + 1;
    for (const c of el.classList || []) cls[c] = (cls[c] || 0) + 1;
    for (const a of el.getAttributeNames()) if (a.startsWith('data-') || a === 'role') data[a] = (data[a] || 0) + 1;
  }
  const top = (o, n) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, n);
  return { title: document.title.length, tags: top(tags, 30), classes: top(cls, 80), attrs: top(data, 40) };
}
"""

TALK_PATHS_JS = r"""
async () => {
  const out = new Set();
  const srcs = [...document.scripts].map(s => s.src).filter(Boolean).slice(0, 12);
  const re1 = /["'`](\/[A-Za-z0-9_\-]*(?:api|chat|talk|partner)[A-Za-z0-9_\-\/{}$.:]{2,120})["'`]/g;
  const re2 = /https:\/\/[A-Za-z0-9.\-]*(?:talk|chat)[A-Za-z0-9.\-]*\.[a-z]{2,6}(?:\/[^"'`\s<>]{0,120})?/g;
  for (const u of srcs) {
    try {
      const r = await fetch(u); if (!r.ok) continue;
      const t = await r.text(); if (t.length > 8e6) continue;
      for (const m of t.matchAll(re1)) { if (out.size < 400) out.add(m[1]); }
      for (const m of t.matchAll(re2)) { if (out.size < 400) out.add(m[0]); }
    } catch (e) {}
  }
  return { scripts: srcs.length, paths: [...out].sort() };
}
"""


def talk_shape(v, depth=0):
    """값은 빼고 모양만: 글자 → strN(길이) · 날짜꼴 → 숫자를 9로 · 영문 대문자 코드(상태값) → 그대로 · 숫자 → num"""
    if depth > 7:
        return "…"
    if isinstance(v, dict):
        return {str(k)[:60]: talk_shape(x, depth + 1) for k, x in list(v.items())[:80]}
    if isinstance(v, list):
        return [talk_shape(v[0], depth + 1), f"x{len(v)}"] if v else []
    if isinstance(v, bool):
        return "bool"
    if isinstance(v, (int, float)):
        return "num"
    if v is None:
        return None
    s = str(v)
    if re.fullmatch(r"[A-Z][A-Z0-9_]{1,30}", s):
        return s
    if re.fullmatch(r"[\d\-:T. +Z/]{8,32}", s):
        return re.sub(r"\d", "9", s)
    return f"str{len(s)}"


def talk_mask_url(u):
    """주소: 물음표 뒤는 이름만 · 긴 숫자/영숫자 아이디는 {n}/{id}"""
    u = str(u or "")
    u, _, frag = u.partition("#")
    frag = ("#" + re.sub(r"\d{4,}", "{n}", frag.split("?")[0])) if frag else ""
    base, _, q = u.partition("?")
    parts = base.split("/")
    for i, p in enumerate(parts):
        if i < 3:
            continue
        if re.fullmatch(r"\d{4,}", p):
            parts[i] = "{n}"
        elif re.fullmatch(r"[A-Za-z0-9_\-]{16,}", p) and re.search(r"\d", p):
            parts[i] = "{id}"
    names = [kv.split("=")[0] for kv in q.split("&") if kv] if q else []
    return "/".join(parts) + (("?" + "&".join(n + "=" for n in names[:20])) if names else "") + frag


def talk_probe_path():
    return os.path.join(HERE, TALK_PROBE_FILE)


def talk_probe(G, say=print, wait_ms=15000, chrome_cls=None):
    out = {"ver": LINK_VER, "at": datetime.datetime.now().isoformat(timespec="seconds"), "start": TALK_URL,
           "requests": [], "ws": [], "frames": [], "notes": []}
    Chrome = chrome_cls or NativeChrome
    with Chrome(G, offscreen=True) as nb:
        pg = nb.page()

        def on_resp(resp):
            try:
                rq = resp.request
                if rq.resource_type not in ("xhr", "fetch") or len(out["requests"]) >= TALK_PROBE_MAX:
                    return
                ct = str((resp.headers or {}).get("content-type", ""))[:60]
                rec = {"m": rq.method, "u": talk_mask_url(resp.url), "s": resp.status, "ct": ct,
                       "frame": talk_mask_url(rq.frame.url) if getattr(rq, "frame", None) else "",
                       "reqHeaders": sorted(k for k in (rq.headers or {}) if not k.startswith(":"))[:40]}
                pd = rq.post_data
                if pd:
                    try:
                        rec["body"] = talk_shape(json.loads(pd))
                    except Exception:
                        rec["body"] = f"str{len(pd)}"
                if "json" in ct:
                    try:
                        rec["resp"] = talk_shape(resp.json())
                    except Exception as e:
                        rec["resp"] = f"(읽기 실패 {str(e)[:60]})"
                out["requests"].append(rec)
            except Exception:
                pass
        pg.on("response", on_resp)
        try:
            pg.on("websocket", lambda ws: out["ws"].append(talk_mask_url(ws.url)))
        except Exception:
            pass
        pg.goto(TALK_URL, wait_until="domcontentloaded", timeout=60000)
        pg.wait_for_timeout(wait_ms)
        out["url"] = talk_mask_url(pg.url)
        out["login"] = "nid.naver.com" in (pg.url or "")
        for fr in list(pg.frames)[:8]:
            rec = {"url": talk_mask_url(fr.url)}
            try:
                rec["dom"] = fr.evaluate(TALK_CLASS_JS)
            except Exception as e:
                rec["dom"] = f"(읽기 실패 {str(e)[:60]})"
            try:
                rec["code"] = fr.evaluate(TALK_PATHS_JS)
            except Exception as e:
                rec["code"] = f"(읽기 실패 {str(e)[:60]})"
            out["frames"].append(rec)
    tmp = talk_probe_path() + ".tmp"
    json.dump(out, open(tmp, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    os.replace(tmp, talk_probe_path())
    note = "로그인 필요(네이버 로그인 화면으로 감)" if out["login"] else f"요청 {len(out['requests'])}개 · 화면 {len(out['frames'])}개"
    say(f"🔎 톡톡 구조 확인 끝 — {note} → {TALK_PROBE_FILE}")
    return out


def talk_probe_tick(G, say=print, now=None):
    """1.39 연결 루프에서: 파일이 없을 때 한 번 (실패하면 1시간 뒤 다시)"""
    now = time.time() if now is None else now
    if os.path.exists(talk_probe_path()) or now < TALK_PROBE_STATE["next"]:
        return False
    TALK_PROBE_STATE["next"] = now + TALK_PROBE_RETRY
    if not find_chrome():
        say("⚠ 톡톡 구조 확인: 이 PC에서 크롬을 찾지 못함")
        return False
    try:
        talk_probe(G, say)
        return True
    except Exception as e:
        say(f"⚠ 톡톡 구조 확인 실패 (1시간 뒤 다시): {e}"[:200])
        return False


# ───────── 1.42 (2026-11-26) 스마트스토어 톡톡 → 상담톡 (방 목록만 · 읽기만) ─────────
# 1.39 구조 확인 결과: 톡톡 화면(iframe talk.sell.smartstore.naver.com/chat/ct/<파트너>) 이
#   POST /chatapi/ct/partner/<파트너>/list 로 방 목록을 받음 → htReturnValue.chatList[{chatId, name, text, date, count, counselStatus, dialogCode …}]
# 그 응답만 읽음 (다시 보내지 않음 · 방을 열지 않음 → 읽음 처리 안 됨)
SMART_TALK_EVERY = 300
SMART_TALK_RETRY = 1800
SMART_TALK_WAIT_MS = 30000                  # 1.46: 15초 → 30초 (판매자센터가 늦게 뜨는 경우)
SMART_TALK_MAX = 60
SMART_TALK_STATE = {"next": 0.0, "note": "", "rooms": 0, "at": "", "diag": {}}
SMART_TALK_LIST_RE = re.compile(r"talk\.sell\.smartstore\.naver\.com/chatapi/ct/partner/[^/?#]+/list(\?|$)")
SMART_TALK_STATUS = {"WAIT": "대기", "PROGRESS": "진행", "END": "완료", "HOLDBACK": "보류", "BLOCK": "차단", "SPAM": "스팸"}
SMART_TALK_DIALOG = {"PAY": "결제/주문", "PRODUCT": "상품", "STORE": "스토어"}


def _smart_talk_time(ms):
    try:
        d = datetime.datetime.fromtimestamp(int(ms) / 1000, datetime.timezone(datetime.timedelta(hours=9)))
        return d.strftime("%Y-%m-%d %H:%M:%S")
    except Exception:
        return ""


SMART_TALK_ID_KEYS = ("no", "chatNo", "chatRoomNo", "chatRoomId", "roomId", "roomNo", "chatUrl", "chatId", "userId", "userNo", "partnerUserId", "customerId", "id")   # 12/11: chatId 는 모든 방이 같은 값 → 방마다 다른 칸을 먼저


def smart_talk_id(c, keys=None):
    """1.54: 톡톡 방 번호 — 칸 이름이 바뀌어도 찾게 여러 이름을 차례로"""
    c = c or {}
    for k in keys or SMART_TALK_ID_KEYS:
        v = c.get(k)
        if v not in (None, "", 0):
            return str(v).strip()
    return ""


def smart_talk_conv(c):
    """톡톡 방 목록 한 줄 → 상담톡 대화 (마지막 메시지만 · 안 읽은 게 있으면 고객 말로)"""
    c = c or {}
    cid = str(c.get("_v3id") or smart_talk_id(c)).strip()
    text = str(c.get("text") or "").strip()
    unread = max(0, int(c.get("count") or 0))
    status = SMART_TALK_STATUS.get(str(c.get("counselStatus") or "").upper(), str(c.get("counselStatus") or ""))
    dialog = SMART_TALK_DIALOG.get(str(c.get("dialogCode") or "").upper(), str(c.get("dialogCode") or ""))
    t = _smart_talk_time(c.get("date"))
    msgs = [{"who": "c", "text": text[:2000], "time": t}] if text and unread else []
    lines = [x for x in (status and f"상태: {status}", dialog and f"문의 경로: {dialog}", "마지막 메시지만 보입니다 — 대화 전체는 스마트스토어 톡톡에서") if x]
    return {"id": cid, "name": str(c.get("name") or "고객")[:60], "tag": status[:30], "time": t, "preview": text[:200],
            "unread": unread, "messages": msgs, "aux": {"title": f"스마트스토어 톡톡 · {status}" if status else "스마트스토어 톡톡", "lines": lines, "items": []}}


def smart_talk_rooms(lists):
    """list 응답 여러 개 → 방 (chatId 겹치면 앞 것) · 차단·스팸 제외"""
    seen, out = set(), []
    allc = [c for js in lists or [] for c in (((js or {}).get("htReturnValue") or {}).get("chatList") or []) if isinstance(c, dict)]
    best = max(SMART_TALK_ID_KEYS, key=lambda k: (len({str(c.get(k)) for c in allc if c.get(k) not in (None, "", 0)}), -SMART_TALK_ID_KEYS.index(k)))   # 1.54: 방마다 값이 가장 많이 다른 칸
    keys = (best,) + tuple(k for k in SMART_TALK_ID_KEYS if k != best)
    for js in lists or []:
        rv = (js or {}).get("htReturnValue") or {}
        for c in rv.get("chatList") or []:
            if not isinstance(c, dict) or c.get("spam") or c.get("block"):   # 1.53: display 는 거르지 않음 (화면에 보이는 방도 모두 display=false 로 옴)
                continue
            cid = smart_talk_id(c, keys)
            if not cid:                                   # 1.54: 번호 칸이 없으면 이름+시각으로
                cid = "n" + str(zlib.crc32(f"{c.get('name')}|{c.get('date')}".encode("utf-8")))   # 실행마다 같은 값
            if cid in seen:                               # 같은 방이 다음 쪽에 또 오면 앞 것만
                continue
            seen.add(cid)
            out.append({**c, "_v3id": cid})
    return out


def smart_talk_collect(G, chrome_cls=None, wait_ms=SMART_TALK_WAIT_MS):
    """네이버 전용 크롬(창 밖)으로 톡톡 화면을 열어 방 목록 응답만 받음 → (convs, login_needed)"""
    lists = []
    diag = {"talk": 0, "last": "", "keys": "", "url": ""}   # 1.46: 목록을 못 받았을 때 왜인지 (주소 모양만 · 값은 안 남김)
    Chrome = chrome_cls or NativeChrome
    with Chrome(G, offscreen=True) as nb:
        pg = nb.page()

        def on_resp(resp):
            try:
                u = resp.url or ""
                if "talk" in u and "talk" in u.split("/")[2]:
                    diag["talk"] += 1
                    diag["last"] = f"{talk_mask_url(u).split('://')[-1][:60]} {resp.status}"
            except Exception:
                pass
            try:
                if SMART_TALK_LIST_RE.search(resp.url or "") and resp.status == 200:
                    js = resp.json()
                    lists.append(js)
                    try:                                  # 1.52: 방 0개 원인 보기 — 요청 조건 이름 · 방 수 · 걸러진 수 (값·대화 내용은 안 남김)
                        body = resp.request.post_data or ""
                        rv = (js or {}).get("htReturnValue") or {}
                        cl = rv.get("chatList") or []
                        diag.setdefault("raw", []).append({
                            "body": re.sub(r"=([^&]{0,40})[^&]*", lambda m: "=" + (m.group(1) if len(m.group(1)) <= 12 else "…"), body)[:300],
                            "n": len(cl), "next": rv.get("hasNextPage"), "last": rv.get("lastChatList"),
                            "hidden": sum(1 for c in cl if (c or {}).get("display") is False),
                            "spam": sum(1 for c in cl if (c or {}).get("spam")), "block": sum(1 for c in cl if (c or {}).get("block")),
                            "status": ",".join(sorted({str((c or {}).get("counselStatus") or "") for c in cl}))[:80],
                            "users": len(rv.get("users") or []),
                            "keys": sorted({k for c in cl if isinstance(c, dict) for k in c.keys()})[:40],   # 1.54: 방 칸 이름 (값은 안 남김)
                            "ids": len({smart_talk_id(c) for c in cl if isinstance(c, dict)}),
                            "uniq": {k: len({str(c.get(k)) for c in cl if isinstance(c, dict) and c.get(k) not in (None, "", 0)}) for k in SMART_TALK_ID_KEYS + ("name", "messageId")}})
                    except Exception:
                        pass
                    if isinstance(js, dict):
                        rv = js.get("htReturnValue")
                        diag["keys"] = ",".join(list((rv if isinstance(rv, dict) else js).keys())[:6])
            except Exception:
                pass
        pg.on("response", on_resp)
        pg.goto(TALK_URL, wait_until="domcontentloaded", timeout=60000)
        waited = 0
        while waited < wait_ms and not lists:
            pg.wait_for_timeout(500)
            waited += 500
        if lists:
            pg.wait_for_timeout(1500)                 # 첫 목록 뒤 이어지는 쪽까지 잠깐
        url = pg.url or ""
    login = bool(re.search(r"nid\.naver\.com|accounts\.commerce\.naver\.com|/login", url)) and not lists
    diag["url"] = talk_mask_url(url).split("://")[-1][:50]
    diag["lists"] = len(lists)
    SMART_TALK_STATE["diag"] = diag
    try:                                                   # 1.52: 마지막 톡톡 읽기 진단 → %APPDATA%\G1CS\talk_diag.json
        with open(os.path.join(_G().BASE, "talk_diag.json"), "w", encoding="utf-8") as fh:
            json.dump({"at": f"{datetime.datetime.now():%Y-%m-%d %H:%M:%S}", **diag}, fh, ensure_ascii=False, indent=1)
    except Exception:
        pass
    rooms = smart_talk_rooms(lists)
    rooms.sort(key=lambda c: int(c.get("date") or 0), reverse=True)
    return [smart_talk_conv(c) for c in rooms[:SMART_TALK_MAX]], login


def push_smart_talk(G, link, say=print, now=None, chrome_cls=None):
    """1.42: 5분마다 톡톡 방 목록 → 시트 상담톡 (platform=smart)"""
    now = time.time() if now is None else now
    if now < SMART_TALK_STATE["next"]:
        return 0
    alive(link)                                  # 1.47
    if not chrome_cls and not find_chrome():
        SMART_TALK_STATE["next"] = now + SMART_TALK_RETRY
        return 0
    lock = getattr(G, "RUN_LOCK", None)
    if lock is None:
        SMART_TALK_STATE["next"] = now + SMART_TALK_RETRY
        return 0
    if not lock.acquire(blocking=False):
        SMART_TALK_STATE["next"] = now + 60
        return 0
    try:
        convs, login = smart_talk_collect(G, chrome_cls)
    except Exception as e:
        SMART_TALK_STATE["next"] = now + SMART_TALK_RETRY
        note = f"{e}"[:200]
        if SMART_TALK_STATE["note"] != note:
            SMART_TALK_STATE["note"] = note
            say(f"⚠ 스마트스토어 톡톡 읽기 실패 (30분 뒤 다시): {note}")
        return 0
    finally:
        lock.release()
    SMART_TALK_STATE["at"] = f"{datetime.datetime.now():%m-%d %H:%M}"
    if login:
        SMART_TALK_STATE["next"] = now + SMART_TALK_RETRY
        if SMART_TALK_STATE["note"] != "login":
            SMART_TALK_STATE["note"] = "login"
            say("스마트스토어 톡톡: 판매자센터 로그인이 필요합니다 (메인보드 › 로그인 현황 › 스마트스토어 ⭐ 리뷰 연결) — 30분 뒤 다시")
        return 0
    SMART_TALK_STATE["next"] = now + SMART_TALK_EVERY
    SMART_TALK_STATE["rooms"] = len(convs)
    dg = SMART_TALK_STATE.get("diag") or {}
    if not dg.get("lists") and "lists" in dg:        # 1.46: 방 목록 응답을 못 받음 → 'ok · 0개' 로 착각하지 않게
        note = (f"목록 응답 없음 · 톡톡 요청 {dg.get('talk', 0)}개 · 마지막 {dg.get('last') or '-'} · 화면 {dg.get('url') or '-'}")[:120]
        if SMART_TALK_STATE["note"] != note:
            SMART_TALK_STATE["note"] = note
            say(f"⚠ 스마트스토어 톡톡: {note}")
        return 0
    if not convs and dg.get("keys") and "chatList" not in dg.get("keys", ""):
        note = f"목록 모양 다름: {dg['keys']}"[:120]
        if SMART_TALK_STATE["note"] != note:
            SMART_TALK_STATE["note"] = note
            say(f"⚠ 스마트스토어 톡톡: {note}")
        return 0
    if SMART_TALK_STATE["note"] != "ok":
        SMART_TALK_STATE["note"] = "ok"
        say(f"💬 스마트스토어 톡톡 읽기 됨 — 방 {len(convs)}개 (목록만)")
    if not convs:
        return 0
    try:
        js = link.call("chatIngest", platform="smart", convs=convs)
        if js.get("added") or js.get("changed"):
            say(f"💬 톡톡 상담톡 {len(convs)}개 보냄 (새 {js.get('added', 0)} · 바뀜 {js.get('changed', 0)})")
        return len(convs)
    except Exception as e:
        SMART_TALK_STATE["next"] = now + 60
        say(f"⚠ 톡톡 상담톡 보내기 실패 (1분 뒤 다시): {e}"[:200])
        return 0


# ───────── 1.41 (2026-11-25) 지난 게시판·리뷰 답변 모으기 — 요청 파일이 있을 때 한 번 · 읽기만 ─────────
# AI 추천 문구를 실제 답변 말투에 맞추려고, 업체마다 지난 문의·리뷰와 '우리가 단 답변' 글을 모음
#   · 수집 폴더에 _이력요청.json ({"days": 90}) 이 있으면 실행 → 수집\_이력\이력_<날짜>.json → 요청 파일 이름을 _이력요청_완료_<날짜>.json 으로
#   · 아무것도 쓰거나 누르지 않음 (목록·글 조회만). 사진은 안 받음 (글자만)
#   · 수집 중이면(RUN_LOCK) 다음 차례에
HIST_REQ = "_이력요청.json"
HIST_REQ2 = "_이력요청_6개월.json"   # 1.43: 옛 버전이 120일로 잘라 먼저 처리하지 않게 따로
HIST_DIR = "_이력"
HIST_STATE = {"next": 0}
HIST_MAX_DAYS = 180
HIST_MS_MAX = 700          # 메이크샵 게시판 글 (원글+답변 2번 조회)
HIST_ZZ_ORDER_MAX = 400    # 지그재그 주문문의 상세 조회
HIST_ABLY_ROOMS = 400

HIST_ZZ_QNA_JS = r"""
async ({slug, days, orderMax}) => {
  const gq = async (op, query, variables) => {
    const r = await fetch(`/api/provider/${slug}/graphql/${op}`, {method:'POST', credentials:'include',
      headers:{'content-type':'application/json'}, body: JSON.stringify({operationName: op, query, variables})});
    const txt = await r.text(); let j = null; try { j = JSON.parse(txt) } catch(e) {}
    return {status: r.status, j, txt: txt.slice(0, 300)};
  };
  const now = Date.now(), from = now - days * 864e5, out = {login: true, qna: [], order: [], errors: []};
  for (let skip = 0; skip < 5000; skip += 500) {
    const a = await gq('GetCatalogQuestionList', `query GetCatalogQuestionList($input: CatalogQuestionListInput!) { catalog_question_list(input: $input) { total_count item_list { id question_status question_type contents date_created deleted catalog_product { id name } answer { contents date_created } } } }`,
      {input: {date_created_gte: from, date_created_lte: now, limit_count: 500, skip_count: skip}});
    if (a.status !== 200 || !a.j || !a.j.data) { if (!skip) { out.login = false; out.detail = a.txt; return out; } out.errors.push('상품문의 ' + a.txt); break; }
    const l = a.j.data.catalog_question_list.item_list || [];
    for (const x of l) if (!x.deleted && x.answer && x.answer.contents) out.qna.push({id: x.id, 날짜: x.date_created, 유형: x.question_type, 상품명: x.catalog_product ? x.catalog_product.name : '', 문의: x.contents, 답변: x.answer.contents});
    if (l.length < 500) break;
  }
  const b = await gq('GetOrderItemInquiryList', `query GetOrderItemInquiryList($date_from: CrTimestamp, $date_to: CrTimestamp, $has_reply: Boolean, $skip_count: Int!, $limit_count: Int!, $include_deleted: Boolean) { order_item_inquiry_list(date_from: $date_from, date_to: $date_to, has_reply: $has_reply, skip_count: $skip_count, limit_count: $limit_count, include_deleted: $include_deleted) { total_count item_list { id type date_created content order_item { product_info { name options } } } } }`,
    {date_from: from, date_to: now, has_reply: true, skip_count: 0, limit_count: orderMax, include_deleted: false});
  if (b.j && b.j.data) {
    for (const q of b.j.data.order_item_inquiry_list.item_list || []) {
      const d = await gq('GetOrderItemInquiry', `query GetOrderItemInquiry($id: ID!) { order_item_inquiry(id: $id, include_deleted: true) { id content reply_list { content } } }`, {id: q.id});
      let rep = '';
      try { rep = (d.j.data.order_item_inquiry.reply_list || []).map(r => r.content).join(' / '); } catch(e) {}
      const pi = q.order_item ? q.order_item.product_info : null;
      if (rep) out.order.push({id: q.id, 날짜: q.date_created, 유형: q.type, 상품명: pi ? pi.name : '', 옵션: pi ? (pi.options || '') : '', 문의: q.content, 답변: rep});
    }
  } else out.errors.push('주문문의 ' + b.txt);
  return out;
}
"""

HIST_MS_JS = r"""
async ({days, max, boards}) => {
  const dec = async u => { const b = await (await fetch(u, {credentials:'include'})).arrayBuffer(); try { return new TextDecoder('utf-8', {fatal: true}).decode(b); } catch (e) { return new TextDecoder('euc-kr').decode(b); } };
  const P = html => { const d = new DOMParser().parseFromString(html, 'text/html'); d.querySelectorAll('script,style').forEach(e => e.remove()); return d; };
  const ymd = x => x.toISOString().slice(0, 10);
  const body = d => { const t = d.body.innerText; const m = t.match(/bytes \(한글 \d+자\)\s*([\s\S]*?)\n\s*수정\s*\n/); return m ? m[1].trim() : ''; };
  const field = (d, k) => { const m = d.body.innerText.match(new RegExp(k + '\\s*\\n+\\s*(.+)')); return m ? m[1].trim() : ''; };
  const view = (code, n1, n2) => `/makeshop/newmanager/board_boardlist.html?code=${code}&num1=${n1}&num2=${n2}&mode=VIEW&lock_ok=Y&poptype=POPUP&flag=origin`;
  const rows = [], errors = [];
  for (const [code, name] of Object.entries(boards)) {
    const items = [];
    for (let page = 1; page <= 30 && items.length < max; page++) {
      const p = new URLSearchParams({date_start: ymd(new Date(Date.now() - days * 864e5)), hour_start:'00', date_end: ymd(new Date()), hour_end:'23',
                                     board_code: code, orderby:'num1', board_type:'100', page: String(page)});
      let ld;
      try { ld = P(await dec('/makeshop/newmanager/board_all_list.html?' + p)); } catch (e) { errors.push(name + ' 목록 ' + e); break; }
      const got = [...ld.querySelectorAll('tr')].filter(t => /boardpop\(/.test(t.innerHTML) && !/>\s*공지\s*</.test(t.innerHTML))
        .map(t => { const a = t.querySelector('a[onclick*=boardpop]'); const m = (a.getAttribute('onclick') || '').match(/boardpop\('([^']+)',\s*'(\d+)',\s*'(\d+)'/); return m ? {code: m[1], n1: m[2], n2: m[3], title: a.innerText.trim()} : null; })
        .filter(Boolean);
      let fresh = 0;
      for (const g of got) if (!items.some(x => x.n1 === g.n1 && x.n2 === g.n2)) { items.push(g); fresh++; }
      if (!fresh) break;
    }
    const replied = new Set(items.filter(x => x.n2 !== '00000').map(x => x.n1));
    for (const it of items.filter(x => x.n2 === '00000' && replied.has(x.n1)).slice(0, max)) {
      try {
        const q = P(await dec(view(it.code, it.n1, '00000')));
        const a = P(await dec(view(it.code, it.n1, '10000')));
        const ans = body(a);
        if (ans) rows.push({게시판: name, id: it.n1, 날짜: field(q, '작성일'), 제목: it.title, 상품명: (it.title.match(/^\[(.+?)\]/) || [,''])[1], 문의: body(q), 답변: ans});
      } catch (e) { errors.push(name + ' ' + it.n1 + ': ' + e); }
    }
  }
  return {rows, errors};
}
"""

# 파워리뷰 관리 화면의 GetRevewList 를 기간 전체로 쪽마다 → 댓글 있는 것만 (리뷰 글 + 댓글 목록)
HIST_MS_REVIEW_JS = r"""async (a) => {
  const $f = jQuery('#search_form');
  const set = (n, v) => { const el = $f.find('[name="' + n + '"]'); if (el.length) el.val(v); };
  const ymd = (t) => { const d = new Date(t); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const months = Number($f.find('[name="power_review_search_max_num"]').val()) || 3;
  const days = Math.min(a.days, months * 30 - 1);
  set('date_start', ymd(Date.now() - days * 86400000)); set('date_end', ymd(Date.now()));
  const lims = $f.find('[name="list_limit"] option').map((i, o) => Number(o.value) || 0).get();
  const lim = lims.length ? Math.max(...lims) : 30;
  if (lims.length) set('list_limit', String(lim));
  set('action_type', 'GetRevewList');
  const out = [], keys = {}; let pages = 0, seen = 0;
  const small = (it) => { const o = {}; for (const [k, v] of Object.entries(it || {})) { if (v === null || typeof v === 'number' || typeof v === 'boolean') o[k] = v; else if (typeof v === 'string') o[k] = v.slice(0, 3000); } o.comment_list = it.comment_list || []; return o; };
  for (let p = 1; p <= a.maxPages; p++) {
    set('page', String(p));
    const j = await jQuery.ajax({ url: 'power_review_list.action.html', type: 'POST', data: $f.serialize(), dataType: 'json' });
    if (!j || j.status === false) return { error: String((j && j.msg) || '목록 조회 실패'), out, pages, seen, days };
    const list = Array.isArray(j.data) ? j.data : [];
    pages = p; seen += list.length;
    for (const it of list) { Object.keys(it || {}).forEach(k => { keys[k] = 1; }); if ((Number(it.comment) || 0) > 0 || (it.comment_list || []).length) out.push(small(it)); }
    if (list.length < lim) break;
  }
  return { out, pages, seen, days, keys: Object.keys(keys) };
}"""


def hist_req_path(cfg):
    base = cfg.get("out_dir") or HERE
    two = os.path.join(base, HIST_REQ2)
    return two if os.path.exists(two) else os.path.join(base, HIST_REQ)


def hist_part(out, name, fn, say):
    """한 업체·게시판 묶음: 실패해도 다음으로"""
    say(f"  📚 {name}…")
    try:
        st, items, memo = fn()
    except Exception as e:
        st, items, memo = "오류", [], f"{e}"[:300]
    out["업체"][name] = {"상태": st, "건수": len(items or []), "메모": str(memo or "")[:300], "items": items or []}
    say(f"     → {st} · {len(items or [])}건 {str(memo or '')[:80]}")


def _hist_ss_api_get(G, cfg):
    if cfg.get("ss_client_id") and cfg.get("ss_secret_enc"):
        return G.SmartStore(cfg["ss_client_id"], G.dec_secret(cfg["ss_secret_enc"])).get
    g = G.legacy_getter() if hasattr(G, "legacy_getter") else None
    if g is None:
        raise RuntimeError("스마트스토어 API 키 없음")
    return g


def hist_ss_api(G, cfg, days):
    """스마트스토어 상품문의 · 고객문의 (커머스 API) — 답변된 것만, 30일씩 나눠 조회"""
    get = _hist_ss_api_get(G, cfg)
    today = datetime.date.today()
    qna, inq, errs = [], [], []
    for back in range(0, days, 30):
        end = today - datetime.timedelta(days=back)
        start = today - datetime.timedelta(days=min(days, back + 30) - 1)
        page = 1
        while page <= 30:
            try:
                js = get("/v1/contents/qnas", page=page, size=100, fromDate=start.strftime("%Y-%m-%dT00:00:00.000+09:00"), toDate=end.strftime("%Y-%m-%dT23:59:59.999+09:00"))
            except Exception as e:
                errs.append(f"상품문의 {start}: {e}"[:150]); break
            qna += [x for x in js.get("contents", []) if x.get("answered")]
            if js.get("last", True):
                break
            page += 1; time.sleep(0.4)
        page = 1
        while page <= 30:
            try:
                js = get("/v1/pay-user/inquiries", page=page, size=100, startSearchDate=start.isoformat(), endSearchDate=end.isoformat())
            except Exception as e:
                errs.append(f"고객문의 {start}: {e}"[:150]); break
            inq += [x for x in js.get("content", []) if x.get("answered")]
            if js.get("last", True):
                break
            page += 1; time.sleep(0.4)
    return qna, inq, errs


def _hist_strip(it, keep=3000):
    """원본에서 글자·숫자만 (사진 주소 묶음 등은 버림)"""
    if not isinstance(it, dict):
        return it
    o = {}
    for k, v in it.items():
        if isinstance(v, (int, float, bool)) or v is None:
            o[k] = v
        elif isinstance(v, str):
            if not re.match(r"^https?://", v):
                o[k] = v[:keep]
        elif isinstance(v, dict) and any(w in k.lower() for w in ("comment", "reply", "answer")):
            o[k] = _hist_strip(v, keep)
        elif isinstance(v, list) and any(w in k.lower() for w in ("comment", "reply", "answer")):
            o[k] = [_hist_strip(x, keep) for x in v[:10]]
    return o


def hist_ss_reply(it):
    for k in ("reviewComment", "commentContent", "replyContent", "sellerComment", "comment", "reply"):
        v = it.get(k)
        if isinstance(v, dict):
            v = v.get("commentContent") or v.get("content") or ""
        if isinstance(v, str) and v.strip():
            return v.strip()
    return ""


def history_collect(G, cfg, days, say, d=None, parts=None):
    days = max(1, min(int(days or 90), HIST_MAX_DAYS))
    want = lambda k: not parts or k in parts
    t0 = datetime.datetime.now()
    out = {"모으기시각": t0.strftime("%Y-%m-%d %H:%M"), "PC": socket.gethostname(), "기간(일)": days, "연결": LINK_VER, "업체": {}}
    say(f"📚 지난 답변 모으기 시작 — 최근 {days}일 (읽기만)")
    if want("스마트스토어 문의"):
        def ss_q():
            qna, inq, errs = hist_ss_api(G, cfg, days)
            items = [dict(게시판="상품문의", **_hist_strip(x)) for x in qna] + [dict(게시판="고객문의", **_hist_strip(x)) for x in inq]
            return "ok", items, "; ".join(errs[:3])
        hist_part(out, "스마트스토어 문의", ss_q, say)
    with G.Browser(bool(cfg.get("show_browser"))) as br:
        if want("지그재그 문의"):
            def zz_q():
                pg = br.page()
                try:
                    pg.goto(f"https://partners.kakaostyle.com/shop/{cfg['zz_slug']}/item_question", wait_until="domcontentloaded", timeout=60000)
                    pg.wait_for_timeout(2500)
                    res = pg.evaluate(HIST_ZZ_QNA_JS, {"slug": cfg["zz_slug"], "days": days, "orderMax": HIST_ZZ_ORDER_MAX})
                finally:
                    pg.close()
                if not res.get("login"):
                    return "로그인 필요", [], res.get("detail", "")
                items = [dict(게시판="상품문의", **x) for x in res.get("qna") or []] + [dict(게시판="주문문의", **x) for x in res.get("order") or []]
                for x in items:
                    x["날짜"] = G.kst(x.get("날짜"))
                return "ok", items, "; ".join(res.get("errors") or [])
            hist_part(out, "지그재그 문의", zz_q, say)
        if want("지그재그 리뷰"):
            def zz_r():
                c = dict(cfg, review_days=days, test=False, _raw=True)
                st, items, memo = run_offscreen(br, lambda b: zz_reviews_core(G, b, c))
                keep = []
                for v in items or []:
                    rep = " / ".join(x.get("contents", "") for x in (v.get("reply_list") or []) if x.get("contents"))
                    if not rep:
                        continue
                    pp = v.get("purchased_product") or {}
                    attrs = ", ".join(f"{a.get('name')}:{a.get('value')}" for a in ((pp.get("item") or {}).get("attributes") or []))
                    keep.append(dict(게시판="리뷰", id=str(v.get("id")), 날짜=G.kst(v.get("date_created")), 상품명=pp.get("name", ""), 옵션=attrs,
                                     별점=v.get("rating"), 문의=v.get("contents") or "", 답변=rep))
                return st, keep, f"{memo} · 답글 있는 {len(keep)}건"
            hist_part(out, "지그재그 리뷰", zz_r, say)
        if want("메이크샵 게시판") or want("메이크샵 리뷰"):
            adm = G.makeshop_admin_page(br) if hasattr(G, "makeshop_admin_page") else None
            if adm is None:
                for k in ("메이크샵 게시판", "메이크샵 리뷰"):
                    if want(k):
                        out["업체"][k] = {"상태": "로그인 필요", "건수": 0, "메모": "메이크샵 관리자 접속 안 됨", "items": []}
            else:
                if want("메이크샵 게시판"):
                    def ms_b():
                        boards = cfg.get("ms_boards") or {"curiouswiz": "Q&A", "mym2mboard": "1:1", "curiouswiz_board7": "도매문의"}
                        res = adm.evaluate(HIST_MS_JS, {"days": days, "max": HIST_MS_MAX, "boards": boards})
                        return "ok", res.get("rows") or [], "; ".join((res.get("errors") or [])[:3])
                    hist_part(out, "메이크샵 게시판", ms_b, say)
                if want("메이크샵 리뷰"):
                    def ms_r():
                        pg = br.page()
                        try:
                            host = ms_open_review_page(pg, cfg, say, d)
                            if not host:
                                return "오류", [], "파워리뷰 관리 화면을 못 엶"
                            r = pg.evaluate(HIST_MS_REVIEW_JS, {"days": days, "maxPages": 150}) or {}
                        finally:
                            pg.close()
                        return ("ok" if not r.get("error") else "일부"), r.get("out") or [], f"{r.get('error') or ''} 조회 {r.get('seen', 0)}건 · {r.get('pages', 0)}쪽 · {r.get('days')}일 · 칸 {','.join((r.get('keys') or [])[:40])}"
                    hist_part(out, "메이크샵 리뷰", ms_r, say)
                try:
                    adm.close()
                except Exception:
                    pass
        if want("에이블리 문의"):
            def ably_q():
                global ABLY_MAX_ROOMS
                old, before = ABLY_MAX_ROOMS, list(ABLY_CHAT)
                ABLY_MAX_ROOMS = HIST_ABLY_ROOMS
                try:
                    st, _rows, memo = ably_inquiry_core(G, br, dict(cfg, test=False))
                    convs = list(ABLY_CHAT)
                finally:
                    ABLY_MAX_ROOMS = old
                    ABLY_CHAT[:] = before            # 지난 방까지 상담톡으로 보내지 않게 그대로 되돌림
                items = [{"id": c["id"], "날짜": c.get("time", ""), "유형": c.get("tag", ""), "상품명": ((c.get("aux") or {}).get("items") or [{}])[0].get("name", ""),
                          "대화": [{"쪽": "고객" if m["who"] == "c" else "우리", "글": m["text"], "시각": m["time"]} for m in c.get("messages") or []]}
                         for c in convs if any(m["who"] == "s" for m in c.get("messages") or [])]
                return st, items, memo
            hist_part(out, "에이블리 문의", ably_q, say)
        if want("토스 Q&A"):
            def toss_q():
                r = toss_screen_core(G, br, dict(cfg, test=True, test_limit=TOSS_QNA_MAX), qna=True, reviews=False).get("qna") or ("오류", [], "")
                items = [dict(게시판="상품 Q&A", id=x.get("id"), 날짜=x.get("날짜"), 상품명=x.get("상품명"), 문의=x.get("문의"), 맥락=x.get("맥락")) for x in r[1] if x.get("답변여부")]
                return r[0], items, r[2]
            hist_part(out, "토스 Q&A", toss_q, say)
    if want("토스 문의"):
        def toss_c():
            keys = toss_find_keys(None, cfg)
            if not keys:
                return "키 없음", [], ""
            pairs, errs = toss_collect_pairs(keys, 150)
            items = [{"id": c["id"], "날짜": c.get("time", ""), "대화": [{"쪽": "고객" if m["who"] == "c" else "우리", "글": m["text"], "시각": m["time"]} for m in c.get("messages") or []]}
                     for _, c in pairs if any(m["who"] == "s" for m in c.get("messages") or [])]
            return "ok", items, "; ".join(errs[:3])
        hist_part(out, "토스 문의", toss_c, say)
    if want("스마트스토어 리뷰") and find_chrome():
        def ss_r():
            c = dict(cfg, review_days=days, test=False, _raw=True)
            with G.Browser(bool(cfg.get("show_browser"))) as br2:
                with NativeChrome(G, pw=br2.pw, offscreen=True) as nb:
                    st, items, memo = ss_reviews_core(G, nb, c)
            keep, has = [], 0
            for it in items or []:
                rep = hist_ss_reply(it)
                if it.get("hasComment") or rep:
                    has += 1
                if not rep:
                    continue
                keep.append(dict(게시판="리뷰", id=str(it.get("id") or it.get("reviewId") or ""), 날짜=G.kst(it.get("createDate") or it.get("reviewCreatedDate") or it.get("createdDate") or ""),
                                 상품명=it.get("productName") or "", 옵션=it.get("productOptionContent") or "", 별점=it.get("reviewScore") or "",
                                 문의=it.get("reviewContent") or it.get("content") or "", 답변=rep))
            sample = _hist_strip(next((x for x in items or [] if x.get("hasComment")), (items or [{}])[0]), 300)
            return st, keep, f"{memo} · 답글 표시 {has}건 · 글 있는 {len(keep)}건 · 칸 {','.join(list(sample.keys())[:50])}"
        hist_part(out, "스마트스토어 리뷰", ss_r, say)
    n = sum(v.get("건수", 0) for v in out["업체"].values())
    say(f"📚 지난 답변 모으기 끝 — {n}건 ({(datetime.datetime.now() - t0).seconds}초)")
    return out


def history_tick(G, cfg, say=print, d=None, now=None):
    """1.41 연결 루프에서: 수집 폴더에 _이력요청.json 이 있으면 한 번 (실패·수집 중이면 10분 뒤 다시)"""
    now = time.time() if now is None else now
    req = hist_req_path(cfg)
    if not os.path.exists(req) or now < HIST_STATE["next"]:
        return False
    HIST_STATE["next"] = now + 600
    try:
        ask = json.load(open(req, encoding="utf-8-sig"))
    except Exception:
        ask = {}
    if not G.RUN_LOCK.acquire(blocking=False):
        say("📚 지난 답변 모으기: 수집 중이라 10분 뒤에")
        return False
    try:
        out = history_collect(G, cfg, ask.get("days") or 90, say, d, ask.get("parts"))
        folder = os.path.join(cfg.get("out_dir") or HERE, HIST_DIR)
        os.makedirs(folder, exist_ok=True)
        stamp = datetime.datetime.now().strftime("%y%m%d_%H%M")
        fn = os.path.join(folder, f"이력_{stamp}.json")
        tmp = fn + ".tmp"
        json.dump(out, open(tmp, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
        os.replace(tmp, fn)
        os.replace(req, os.path.join(os.path.dirname(req), f"_이력요청_완료_{stamp}.json"))
        say(f"📚 저장: {fn}")
        return True
    except Exception as e:
        say(f"⚠ 지난 답변 모으기 실패 (10분 뒤 다시): {e}"[:300])
        return False
    finally:
        G.RUN_LOCK.release()


def link_path():
    return os.path.join(_G().BASE, "v3link.json")


def load_link():
    try:
        return json.load(open(link_path(), encoding="utf-8"))
    except Exception:
        return {}


def save_link(d):
    tmp = link_path() + ".tmp"
    json.dump(d, open(tmp, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    os.replace(tmp, link_path())


def setup():
    G = _G()
    d = load_link()
    print("=== System V3 CS 관리 연결 설정 ===")
    url = input("웹앱 주소 (https://script.google.com/macros/s/.../exec): ").strip()
    if not (url.startswith(URL_RE) and url.endswith("/exec")):
        print("주소 모양이 다릅니다. 다시 실행해 주세요."); return False
    # 숨김 입력(getpass)은 창에 따라 붙여넣기가 안 되는 경우가 있어 보이는 입력으로 받음 (이 PC에만 암호화 저장)
    print("수집기 비밀번호 COLLECTOR_TOKEN 을 붙여넣고 Enter (마우스 오른쪽 클릭 또는 Ctrl+V)")
    tok = clean_token(input("COLLECTOR_TOKEN: "))
    if len(tok) < 8:
        print(f"비밀번호가 너무 짧습니다 (받은 글자 {len(tok)}자). 실행 로그의 COLLECTOR_TOKEN = 뒤의 값을 다시 붙여넣어 주세요."); return False
    os.system("cls" if os.name == "nt" else "clear")   # 입력한 비밀번호가 화면에 남지 않게
    d.update(endpoint=url, token_enc=G.enc_secret(tok))
    save_link(d)
    print("저장했습니다 (이 PC에만 암호화 저장).")
    return True


def clean_token(raw):
    """붙여넣은 값 정리: 앞뒤 공백·따옴표, 'COLLECTOR_TOKEN = ' 같은 머리말까지 붙여넣은 경우도 값만"""
    t = str(raw or "").strip().strip('"').strip("'").strip()
    if "=" in t:
        t = t.split("=")[-1].strip().strip('"').strip("'").strip()
    return "".join(t.split())


class Link:
    def __init__(self, endpoint, token, say=print):
        self.endpoint, self.token, self.say = endpoint, token, say

    def call(self, action, **body):
        import requests
        body.update(action=action, token=self.token)
        r = requests.post(self.endpoint, data=json.dumps(body, ensure_ascii=False).encode("utf-8"),
                          headers={"Content-Type": "text/plain;charset=utf-8"}, timeout=120)
        if r.status_code != 200:
            raise RuntimeError(f"시트 응답 HTTP {r.status_code}")
        js = r.json()
        if not js.get("ok"):
            raise RuntimeError(js.get("error") or "시트가 거절했습니다")
        return js


# ───────── 수집 결과 → 시트 ─────────
def result_files(out_dir):
    fs = glob.glob(os.path.join(out_dir, "수집_*.json")) + glob.glob(os.path.join(out_dir, "리뷰_*.json"))
    return sorted([f for f in fs if "_테스트_" not in os.path.basename(f)], key=os.path.getmtime)


def snapshots(path):
    """결과 파일 1개 → [(종류, rows, snapshot)] (문의·리뷰 따로)"""
    d = json.load(open(path, encoding="utf-8"))
    test = "테스트" in str(d.get("모드", ""))
    base = dict(collectedAt=d.get("수집시각", ""), days=d.get("기간(일)", 0), test=test, file=os.path.basename(path))
    out = []
    is_review_file = d.get("종류") == "리뷰" or os.path.basename(path).startswith("리뷰_")
    if not is_review_file:
        out.append(("문의", d.get("rows") or [], dict(base, kind="문의", vendors=d.get("업체결과") or {})))
    if d.get("리뷰결과") or d.get("리뷰"):
        out.append(("리뷰", d.get("리뷰") or [], dict(base, kind="리뷰", vendors=d.get("리뷰결과") or {})))
    return out


ALIVE = {"at": 0.0, "args": None}          # 1.47 오래 걸리는 일 중에도 웹에 '바쁨' 신호


def alive(link, every=60, clock=time.time):
    """poll(busy=True) — 시트가 seenAt 만 새로 적고 요청은 넘기지 않음. 1분에 한 번만"""
    args = ALIVE.get("args")
    if not args or clock() - ALIVE["at"] < every:
        return False
    ALIVE["at"] = clock()
    try:
        link.call("poll", busy=True, **args)
        return True
    except Exception:
        return False


def push_new_files(link, out_dir, state, say=print):
    """아직 안 올린 결과 파일을 오래된 것부터 올림. 올린 파일은 state['pushed'] 에 기록"""
    first = "pushed" not in state
    pushed = state.setdefault("pushed", {})
    files = result_files(out_dir)
    if first:                               # 처음 켤 때는 최신 수집 1개·리뷰 1개만 올림 (예전 파일까지 AI 추천 돌리지 않게)
        keep = set()
        for prefix in ("수집_", "리뷰_"):
            same = [f for f in files if os.path.basename(f).startswith(prefix)]
            if same:
                keep.add(same[-1])
        for f in files:
            if f not in keep:
                pushed[os.path.basename(f)] = int(os.path.getmtime(f))
    n = 0
    newest = max(pushed.values()) if pushed else 0     # 1.49: 기록에 없는데 '가장 최근에 올린 파일'보다 오래된 파일 = 예전에 올리고 기록만 지워진 것 → 다시 안 올림
    for f in files:
        name = os.path.basename(f)
        mt = int(os.path.getmtime(f))
        if pushed.get(name) == mt:
            continue
        if name not in pushed and mt < newest:
            pushed[name] = mt
            continue
        if time.time() - mt < 5:            # 아직 쓰는 중일 수 있음
            continue
        try:
            for kind, rows, snap in snapshots(f):
                for i in range(0, max(1, len(rows)), CHUNK):
                    part = rows[i:i + CHUNK]
                    last = i + CHUNK >= len(rows)
                    alive(link)                                          # 1.47
                    js = link.call("ingest", rows=part, snapshot=(snap if last else None))
                    say(f"  ↑ {name} {kind} {len(part)}건 올림 (새 {js.get('added', 0)} · 갱신 {js.get('updated', 0)} · 종료 {js.get('closed', 0)} · AI {js.get('suggested', 0)})")
            pushed[name] = mt
            n += 1
        except Exception as e:
            say(f"  ⚠ {name} 올리기 실패: {e}")
            break
    # 오래된 기록 정리 (최근 200개만)
    # 1.48: 폴더에 남아 있는 파일의 기록은 지우지 않음 — 예전엔 200개만 남겨서, 결과 파일이 200개를 넘으면
    #       기록에서 빠진 옛 파일을 매번 처음부터 다시 올렸음 (한 바퀴 15~30분 · 그동안 웹 요청을 못 받음)
    names = {os.path.basename(f) for f in files}
    gone = [k for k in pushed if k not in names]
    if len(gone) > 200:
        for k in sorted(gone, key=pushed.get)[:-200]:
            pushed.pop(k, None)
    return n


# ───────── 요청 실행 ─────────
def run_collect_job(job, cfg, say):
    G = _G()
    kind = job.get("kind")
    body = job.get("body") or {}
    c = dict(cfg)
    vendors = body.get("vendors") or []
    review = kind in ("reviews", "testReviews")
    if review:
        base = {**cfg.get("vendors", {}), **cfg.get("review_vendors", {})}
        if vendors:
            base = {v: (v in vendors) for v in list(base) + ["토스"]}      # 1.34 토스 리뷰
        c["review_vendors"] = base
        if body.get("reviewDays"):
            c["review_days"] = int(body["reviewDays"])
        if kind == "testReviews":
            c["test"] = True; c["test_limit"] = 3
        fn = G.run_reviews(c, say)
    else:
        if vendors:
            c["vendors"] = {v: (v in vendors) for v in list(G.DEFAULT_CFG["vendors"]) + ["토스"]}   # 1.32 토스
        c["no_reviews"] = True              # 웹 [게시판 수집] = 게시판만 (수집기 게시판 탭과 같음)
        if kind == "test":
            c["test"] = True; c["test_limit"] = 3
        fn = G.run_collect(c, say)
    if not fn:
        return False, "수집기가 이미 수집 중이라 건너뜀", 0
    d = json.load(open(fn, encoding="utf-8"))
    rows = d.get("리뷰") if review else d.get("rows")
    res = d.get("리뷰결과") if review else d.get("업체결과")
    bad = [f"{v}: {x.get('상태')}" for v, x in (res or {}).items() if x.get("상태") not in ("ok", "미지원")]
    msg = f"{os.path.basename(fn)} · {len(rows or [])}건" + (f" · 확인 필요 {', '.join(bad)}" if bad else "")
    return True, msg, len(rows or [])


def ss_api(cfg, say):
    G = _G()
    try:
        if cfg.get("ss_client_id") and cfg.get("ss_secret_enc"):
            return G.SSApi(cfg["ss_client_id"], G.dec_secret(cfg["ss_secret_enc"]))
        if G.E1_DIR not in sys.path:
            sys.path.insert(0, G.E1_DIR)
        from api_common import Api
        return Api()
    except BaseException as e:
        say(f"⚠ 스마트스토어 API 연결 실패 — 등록하지 않습니다: {e!r}")
        return None


def run_register_job(job, cfg, say, d=None):
    items = (job.get("body") or {}).get("items") or []
    ms_rev = [x for x in items if x.get("vendor") == "메이크샵" and x.get("board") == "리뷰"]
    ms_board = [x for x in items if x.get("vendor") == "메이크샵" and x.get("board") != "리뷰"]   # 1.26 Q&A 등 게시판
    rest = [x for x in items if x.get("vendor") != "메이크샵"]
    parts = []
    if ms_rev:
        parts.append(("메이크샵 리뷰",) + tuple(run_ms_review_register(ms_rev, cfg, say, d)))
    if ms_board:
        parts.append(("메이크샵 게시판",) + tuple(run_ms_board_register(ms_board, cfg, say, d)))
    if rest or not parts:
        parts.append(("스마트스토어",) + tuple(run_ss_register(job, rest, cfg, say)))
    if len(parts) == 1:
        return parts[0][1], parts[0][2], parts[0][3]
    return all(x[1] for x in parts), " / ".join(f"{x[0]}: {x[2]}" for x in parts), [r for x in parts for r in x[3]]


def run_ss_register(job, items, cfg, say):
    import g1_register as RG
    ans = os.path.join(os.path.dirname(cfg["out_dir"].rstrip("\\/")), "답변안", "승인")
    os.makedirs(ans, exist_ok=True)
    approved = os.path.join(ans, f"V3_등록요청_{job['id']}.json")
    json.dump({"요청": job["id"], "항목": items}, open(approved, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    its = [dict(no=str(i + 1), 업체=x["vendor"], 게시판=x["board"], id=str(x["id"]), 날짜=str(x.get("date", "")), 문안=x["text"]) for i, x in enumerate(items)]
    api = ss_api(cfg, say)
    results = []
    if api is None:
        for x in items:
            results.append(dict(key=x["key"], state="확인 필요", note="스마트스토어 API 연결 실패 — 등록 안 함"))
        return False, "스마트스토어 API 연결 실패", results
    rows = RG.preview(its, RG.load_results(approved), api)
    say(f"📤 등록 점검 {len(rows)}건: " + ", ".join(f"{r['id']}={r['판정']}" for r in rows))
    n_ok, n_bad = RG.register(approved, rows, api, say)
    done = RG.load_results(approved)
    for r in rows:
        got = done.get(r["key"]) or {}
        if got.get("상태") == "등록완료":
            results.append(dict(key=r["key"], state="등록완료", note=got.get("시각", "")))
        elif got.get("상태") == "확인 필요":
            results.append(dict(key=r["key"], state="확인 필요", note=str(got.get("응답", ""))[:200]))
        else:
            results.append(dict(key=r["key"], state="건너뜀", note=r.get("판정", "")))
    return True, f"등록 {n_ok}건 · 확인 필요 {n_bad}건 · 건너뜀 {len(rows) - n_ok - n_bad}건", results


# ───────── 메이크샵 파워리뷰 답글 + 적립금 (1.14) ─────────
MS_REVIEW_PATH = "/makeshop/newmanager/power_review_list.html"
MS_REVIEW_HNAME = "핑크로켓"               # 답글 작성자 이름 (설정 ms_review_hname 로 바꿀 수 있음, 한글 5자)
MS_POINT_MAX_PCT = 30


def ms_point_amount(price, pct, unit=10):
    """실구매금액 × pct % → unit 원 미만 버림 (웹 csPointAmount 와 같은 정수 계산)"""
    won = int(re.sub(r"[^0-9]", "", str(price or "")) or 0)
    try:
        p10 = int(round(float(pct or 0) * 10))
    except (TypeError, ValueError):
        p10 = 0
    if won <= 0 or p10 <= 0 or p10 > MS_POINT_MAX_PCT * 10:
        return 0
    unit = max(1, int(unit or 1))
    return (won * p10 // 1000) // unit * unit


def ms_admin_hosts(pg, cfg, d=None):
    """메이크샵 관리자 주소 후보: 설정 ms_admin_host → 부운영자 상점 URL → 브라우저 쿠키의 *.makeshop.co.kr"""
    out = []
    def add(h):
        h = re.sub(r"^https?://", "", str(h or "").strip()).split("/")[0].strip()
        if h and h not in out:
            out.append(h)
    add(cfg.get("ms_admin_host"))
    try:
        c = load_cred(d, "메이크샵") if d is not None else None
        sub = parse_sub(c["id"]) if c else None
        if sub:
            add(sub[0])
    except Exception:
        pass
    try:
        for ck in pg.context.cookies():
            dom = str(ck.get("domain") or "").lstrip(".")
            if dom.endswith("makeshop.co.kr") and dom.split(".")[0] not in ("www", "help", "makeshop", "image", "img"):
                add(dom)
    except Exception:
        pass
    return out


MS_READY_JS = "() => !!document.querySelector('#search_form') && typeof window.jQuery === 'function'"

# 리뷰 목록(관리자 화면이 부르는 GetRevewList)을 날짜 범위만 넓혀 쪽마다 조회 → 찾는 num1 만
MS_FIND_JS = r"""async (a) => {
  const $f = jQuery('#search_form');
  const set = (n, v) => { const el = $f.find('[name="' + n + '"]'); if (el.length) el.val(v); };
  const ymd = (t) => { const d = new Date(t); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const months = Number($f.find('[name="power_review_search_max_num"]').val()) || 3;
  const days = Math.min(a.days, months * 30 - 1);
  set('date_start', ymd(Date.now() - days * 86400000)); set('date_end', ymd(Date.now()));
  const lims = $f.find('[name="list_limit"] option').map((i, o) => Number(o.value) || 0).get();
  const lim = lims.length ? Math.max(...lims) : 30;
  if (lims.length) set('list_limit', String(lim));
  set('action_type', 'GetRevewList');
  const want = new Set(a.nums.map(String)), out = {};
  let pages = 0, seen = 0;
  for (let p = 1; p <= a.maxPages && Object.keys(out).length < want.size; p++) {
    set('page', String(p));
    const j = await jQuery.ajax({ url: 'power_review_list.action.html', type: 'POST', data: $f.serialize(), dataType: 'json' });
    if (!j || j.status === false) return { error: String((j && j.msg) || '목록 조회 실패'), out };
    const list = Array.isArray(j.data) ? j.data : [];
    pages = p; seen += list.length;
    for (const it of list) {
      const k = String(it.num1);
      if (!want.has(k) || out[k]) continue;
      out[k] = { num1: k, num2: String(it.num2 || '00000'), code: String(it.code || ''), member: String(it.id || ''), brandname: String(it.brandname2 || ''),
                 branduid: String(it.brand_uid || ''), price: String(it.sell_price || '0'), reserved: String(it.reserve_check || '0'), reserveDate: String(it.reserve_date || ''),
                 comments: Number(it.comment) || 0, commentText: JSON.stringify(it.comment_list || []).slice(0, 6000) };
    }
    if (list.length < lim) break;
  }
  return { out, pages, seen, days };
}"""

MS_COMMENT_JS = r"""async (a) => {
  const r = await jQuery.ajax({ url: 'power_review_list.action.html', type: 'POST', dataType: 'json',
    data: { action_type: 'CommentProc', comment_type: 'INSERT', board_code: a.code, num1: a.num1, num2: '00000', uid: '', comment: a.text, hname: a.hname, power_review: '' } });
  return { ok: !!(r && r.status === true), msg: String((r && r.msg) || '') };
}"""

# 사람이 [적립금] 을 누를 때와 같은 순서: reserve 양식 → reserve_money.html(작은 창 대신 화면 밖 틀) → 지급(+)·금액·사유 → send()
MS_RESERVE_JS = r"""async (a) => {
  // 1.52: 틀을 처음 만들 때 나는 빈 화면(about:blank) 'load' 를 적립금 창으로 착각하던 것 → 빈 화면 load 는 건너뛰고 기다림
  const isBlank = (fr) => { try { return !fr.contentWindow || fr.contentWindow.location.href === 'about:blank'; } catch (e) { return false; } };
  const wait = (fr, ms) => new Promise((res) => {
    const t = setTimeout(() => { fr.removeEventListener('load', on); res(false); }, ms);
    const on = () => { if (isBlank(fr)) return; clearTimeout(t); fr.removeEventListener('load', on); res(true); };
    fr.addEventListener('load', on);
  });
  let fr = document.querySelector('iframe[name="v3reserve"]');
  if (!fr) {
    fr = document.createElement('iframe'); fr.name = 'v3reserve'; fr.style.cssText = 'position:absolute;left:-9999px;top:0;width:520px;height:320px';
    document.body.appendChild(fr);
    await new Promise((r) => setTimeout(r, 500));
  }
  const f = document.forms.namedItem('reserve');
  if (!f) return { ok: false, step: 'form', msg: '관리자 화면에 적립금 양식(reserve)이 없습니다' };
  const put = (form, n, v) => { const el = form.elements.namedItem(n); if (el) el.value = v; };
  put(f, 'id', a.member); put(f, 'type', 'board'); put(f, 'num1', a.num1); put(f, 'num2', a.num2); put(f, 'brandname', a.brandname); put(f, 'branduid', a.branduid); put(f, 'date', a.num1);
  if (a.code) put(f, 'code', a.code);
  const oldTarget = f.target, oldAction = f.getAttribute('action');
  f.target = 'v3reserve'; f.action = 'reserve_money.html';
  let w = wait(fr, 20000); f.submit();
  f.target = oldTarget || ''; if (oldAction !== null) f.setAttribute('action', oldAction);
  if (!(await w)) return { ok: false, step: 'open', msg: '적립금 창이 열리지 않음' };
  const doc = fr.contentDocument, g = doc && (doc.forms.namedItem('form1') || [...doc.forms].find((x) => x.elements.namedItem('reserve')));
  const text = () => ((fr.contentDocument && fr.contentDocument.body && fr.contentDocument.body.textContent) || '').replace(/\s+/g, ' ').trim().slice(0, 200);
  if (!g) {   // 1.52: 왜 못 읽었는지 — 다른 주소로 넘어감(읽을 수 없음) · 빈 화면 · 글자
    let where = '';
    try { where = fr.contentDocument ? (fr.contentWindow.location.host + fr.contentWindow.location.pathname).slice(0, 60) : '다른 주소로 넘어감(메이크샵 접속 확인)'; } catch (e) { where = '다른 주소로 넘어감(메이크샵 접속 확인)'; }
    return { ok: false, step: 'open', msg: '적립금 창을 읽지 못함: ' + (text() || '빈 화면') + ' · ' + where };
  }
  const gb = g.elements.namedItem('gubun');
  if (gb) gb.value = '+';
  put(g, 'reserve', String(a.amount)); put(g, 'content', a.msg);
  if (typeof fr.contentWindow.send !== 'function') return { ok: false, step: 'open', msg: '적립금 창의 [지급] 기능을 찾지 못함' };
  w = wait(fr, 20000); fr.contentWindow.send();
  const done = await w;
  return { ok: done, step: 'send', msg: text() };
}"""


def ms_open_review_page(pg, cfg, say, d=None):
    tried = []
    for host in ms_admin_hosts(pg, cfg, d):
        try:
            pg.goto(f"https://{host}{MS_REVIEW_PATH}", wait_until="domcontentloaded", timeout=60000)
            pg.wait_for_timeout(2500)
            if pg.evaluate(MS_READY_JS):
                return host
        except Exception as e:
            say(f"  메이크샵 {host}: {str(e)[:120]}")
        tried.append(host)
    say(f"⚠ 메이크샵 파워리뷰 관리 화면을 열지 못함 (시도: {', '.join(tried) or '주소 후보 없음'}) — 로그인 확인")
    return None


def ms_find(pg, nums, cfg):
    days = max(30, int(cfg.get("review_days") or 30) + 30)
    r = pg.evaluate(MS_FIND_JS, {"nums": [str(n) for n in nums], "days": days, "maxPages": 40}) or {}
    if r.get("error"):
        raise RuntimeError(r["error"])
    return r.get("out") or {}


def ms_review_one(pg, x, it, point, cfg, say, dialogs):
    """한 건: 답글 → (조건 맞으면) 적립금. 돌려주는 값 = (state, note)"""
    num = str(x.get("id") or "")
    if not it:
        return "확인 필요", "파워리뷰 목록에서 이 리뷰를 찾지 못함 (기간 밖·삭제?) — 등록 안 함"
    if it.get("comments", 0) > 0:
        return "건너뜀", "이미 답글 있음 — 덮어쓰지 않음 (적립금도 안 줌)"
    hname = str(cfg.get("ms_review_hname") or MS_REVIEW_HNAME)[:5]
    text = str(x.get("text") or "").strip()
    if not text:
        return "건너뜀", "답글 문안 없음"
    dialogs.clear()
    r = pg.evaluate(MS_COMMENT_JS, {"code": it["code"], "num1": num, "text": text, "hname": hname}) or {}
    if not r.get("ok"):
        return "확인 필요", f"답글 등록 실패: {r.get('msg') or '응답 없음'}"
    after = (ms_find(pg, [num], cfg) or {}).get(num) or {}
    if after.get("comments", 0) <= 0:
        return "확인 필요", f"답글 등록 응답은 성공({r.get('msg', '')}) — 다시 조회에서 안 보임"
    note = "답글 ✓"
    pct = float((point or {}).get("pct") or 0)
    unit = int((point or {}).get("unit") or 10)
    amount = ms_point_amount(it.get("price"), pct, unit)
    if pct <= 0:
        return "등록완료", note
    if not it.get("member"):
        return "등록완료", note + " · 적립금 없음(쇼핑몰 회원 아님 — 네이버페이 등)"
    if str(it.get("reserved")) == "1":
        return "등록완료", note + " · 적립금 이미 지급됨"
    if amount <= 0:
        return "등록완료", note + f" · 적립금 0원 (실구매 {it.get('price')}원 × {pct}%)"
    msg = str((point or {}).get("msg") or "[PRODUCT_NAME] 리뷰 적립금")
    dialogs.clear()
    args = {"member": it["member"], "num1": num, "num2": it["num2"], "brandname": it["brandname"], "branduid": it["branduid"],
            "code": it["code"], "amount": amount, "msg": msg}
    rr = pg.evaluate(MS_RESERVE_JS, args) or {}
    if not rr.get("ok") and rr.get("step") == "open":          # 1.52: 창을 못 읽었으면(아직 지급 전) 2초 뒤 한 번 더
        pg.wait_for_timeout(2000)
        dialogs.clear()
        rr = pg.evaluate(MS_RESERVE_JS, args) or {}
    said = " / ".join(dialogs)[:150]
    chk = (ms_find(pg, [num], cfg) or {}).get(num) or {}
    if str(chk.get("reserved")) == "1":
        kind = ("사진 리뷰 · " if point.get("photo") else "글 리뷰 · ") if "photo" in (point or {}) else ""
        return "등록완료", note + f" · 적립금 {amount:,}원 ✓ ({kind}실구매 {it.get('price')}원 × {pct}%)"
    return "확인 필요", note + f" · 적립금 {amount:,}원 확인 안 됨 — 관리자 화면에서 확인 ({rr.get('step', '')}: {rr.get('msg', '')[:80]}{' · ' + said if said else ''})"


def run_ms_review_register(items, cfg, say, d=None):
    G = _G()
    point = (items[0].get("point") if items else None) or {"pct": 0}
    if not G.RUN_LOCK.acquire(blocking=False):
        return False, "수집 중이라 지금 못 함 — 끝난 뒤 다시", [dict(key=x["key"], state="건너뜀", note="수집 중이라 못 함 — 다시 요청") for x in items]
    results = []
    try:
        with G.Browser(bool(cfg.get("show_browser"))) as br:
            pg = br.page()
            dialogs = []
            def on_dialog(dg):
                try:
                    dialogs.append(str(dg.message or "")[:120])
                    dg.accept()
                except Exception:
                    pass
            try:
                pg.on("dialog", on_dialog)
            except Exception:
                pass
            host = ms_open_review_page(pg, cfg, say, d)
            if not host:
                return False, "메이크샵 관리자 화면 접근 안 됨 (로그인 필요)", [dict(key=x["key"], state="확인 필요", note="메이크샵 관리자 화면 접근 안 됨 — 로그인 후 다시") for x in items]
            say(f"📤 메이크샵 리뷰 {len(items)}건 · 적립금 {point.get('pct', 0)}% ({host})")
            found = ms_find(pg, [x.get("id") for x in items], cfg)
            for x in items:
                try:
                    state, note = ms_review_one(pg, x, found.get(str(x.get("id"))), x.get("point") or point, cfg, say, dialogs)   # 1.45 리뷰마다
                except Exception as e:
                    state, note = "확인 필요", f"오류: {str(e)[:150]}"
                say(f"  {x.get('id')}: {state} — {note}")
                results.append(dict(key=x["key"], state=state, note=note))
    finally:
        G.RUN_LOCK.release()
    n = {k: sum(1 for r in results if r["state"] == k) for k in ("등록완료", "확인 필요", "건너뜀")}
    return True, f"등록 {n['등록완료']}건 · 확인 필요 {n['확인 필요']}건 · 건너뜀 {n['건너뜀']}건", results


# ───────── 메이크샵 게시판(Q&A 등) 답변 (1.26, 2026-11-11) ─────────
# 사람이 [게시글 통합 관리] → [간편답변] 을 누를 때와 같은 길: board_simple_reply.html 창 → 답변 칸에 문안 → [입력]
#  · 게시판 이름(Q&A 등) → 게시판 코드는 통합 관리 화면의 게시판 목록에서 찾음
#  · 그 글 묶음(num1)에 이미 답변(num2 가 00000 아닌 글)이 있으면 덮어쓰지 않고 건너뜀
#  · [입력] 뒤에 다시 열어 답변이 생겼는지 확인 — 안 보이면 '확인 필요'
#  · 고객 알림(알림톡) 등 다른 칸은 화면 기본값 그대로 (사람이 간편답변으로 쓸 때와 같음)
MS_BOARD_LIST_PATH = "/makeshop/newmanager/board_all_list.html"
MS_SIMPLE_REPLY_PATH = "/makeshop/newmanager/board_simple_reply.html"
MS_BOARD_CODES_JS = "() => [...document.querySelectorAll('select[name=board_code] option')].map(o => [String(o.value || ''), String(o.textContent || '').trim()]).filter(x => x[0])"
MS_THREAD_JS = r"""(num1) => {
  const f = document.forms.namedItem('form1');
  const hrefs = [...document.querySelectorAll('a[href*="board_simple_reply.html"]')].map(a => a.getAttribute('href') || '');
  const mine = hrefs.filter(h => new RegExp('[?&]num1=' + num1 + '(&|$)').test(h));
  const replies = mine.filter(h => !/[?&]num2=00000(&|$)/.test(h));
  return { form: !!f, num1: f && f.num1 ? String(f.num1.value) : '', thread: mine.length, replies: replies.length,
           button: !!document.querySelector('#reply_insert'), box: !!(f && f.content) };
}"""
MS_FILL_JS = r"""(text) => {
  const f = document.forms.namedItem('form1');
  if (!f || !f.content) return false;
  f.content.value = text;
  f.content.dispatchEvent(new Event('input', { bubbles: true }));
  f.content.dispatchEvent(new Event('change', { bubbles: true }));
  return f.content.value === text;
}"""


def ms_board_code(codes, board):
    """게시판 이름(Q&A) → 코드. 같은 이름 → 이름 포함 순"""
    b = str(board or "").strip()
    for code, name in codes:
        if name == b:
            return code
    for code, name in codes:
        if b and (b in name or name in b):
            return code
    return ""


def ms_open_board_list(pg, cfg, say, d=None):
    tried = []
    for host in ms_admin_hosts(pg, cfg, d):
        try:
            pg.goto(f"https://{host}{MS_BOARD_LIST_PATH}", wait_until="domcontentloaded", timeout=60000)
            pg.wait_for_timeout(2000)
            codes = pg.evaluate(MS_BOARD_CODES_JS) or []
            if codes:
                return host, codes
        except Exception as e:
            say(f"  메이크샵 {host}: {str(e)[:120]}")
        tried.append(host)
    say(f"⚠ 메이크샵 게시글 통합 관리 화면을 열지 못함 (시도: {', '.join(tried) or '주소 후보 없음'}) — 로그인 확인")
    return None, []


def ms_reply_url(host, code, num1):
    return f"https://{host}{MS_SIMPLE_REPLY_PATH}?code={code}&type=&num1={num1}&num2=00000&brandname="


def ms_board_one(pg, host, code, x, dialogs):
    num1 = re.sub(r"[^0-9]", "", str(x.get("id") or ""))
    text = str(x.get("text") or "").strip()
    if not num1:
        return "확인 필요", "글 번호가 없음 — 등록 안 함"
    if not text:
        return "건너뜀", "답변 문안 없음"
    pg.goto(ms_reply_url(host, code, num1), wait_until="domcontentloaded", timeout=60000)
    pg.wait_for_timeout(1500)
    st = pg.evaluate(MS_THREAD_JS, num1) or {}
    if not st.get("form") or st.get("num1") != num1:
        return "확인 필요", "간편답변 창에서 이 글을 찾지 못함 (삭제·다른 게시판?) — 등록 안 함"
    if st.get("replies", 0) > 0:
        return "건너뜀", "이미 답변 있음 — 덮어쓰지 않음"
    if not st.get("button") or not st.get("box"):
        return "확인 필요", "간편답변 창 모양이 다름 ([입력] 버튼·답변 칸 없음) — 등록 안 함"
    if not pg.evaluate(MS_FILL_JS, text):
        return "확인 필요", "답변 칸에 문안을 넣지 못함 — 등록 안 함"
    dialogs.clear()
    pg.click("#reply_insert")
    pg.wait_for_timeout(2500)
    said = " / ".join(dialogs)[:150]
    pg.goto(ms_reply_url(host, code, num1), wait_until="domcontentloaded", timeout=60000)
    pg.wait_for_timeout(1500)
    after = pg.evaluate(MS_THREAD_JS, num1) or {}
    if after.get("replies", 0) > 0:
        return "등록완료", "답변 ✓" + (f" ({said})" if said else "")
    return "확인 필요", "[입력] 뒤 다시 열어 봤는데 답변이 안 보임" + (f" — {said}" if said else "")


def run_ms_board_register(items, cfg, say, d=None):
    G = _G()
    if not G.RUN_LOCK.acquire(blocking=False):
        return False, "수집 중이라 지금 못 함 — 끝난 뒤 다시", [dict(key=x["key"], state="건너뜀", note="수집 중이라 못 함 — 다시 요청") for x in items]
    results = []
    try:
        with G.Browser(bool(cfg.get("show_browser"))) as br:
            pg = br.page()
            dialogs = []
            def on_dialog(dg):
                try:
                    dialogs.append(str(dg.message or "")[:120])
                    dg.accept()
                except Exception:
                    pass
            try:
                pg.on("dialog", on_dialog)
            except Exception:
                pass
            host, codes = ms_open_board_list(pg, cfg, say, d)
            if not host:
                return False, "메이크샵 관리자 화면 접근 안 됨 (로그인 필요)", [dict(key=x["key"], state="확인 필요", note="메이크샵 관리자 화면 접근 안 됨 — 로그인 후 다시") for x in items]
            say(f"📤 메이크샵 게시판 답변 {len(items)}건 ({host})")
            for x in items:
                code = ms_board_code(codes, x.get("board"))
                try:
                    if not code:
                        state, note = "확인 필요", f"'{x.get('board')}' 게시판 코드를 찾지 못함 — 등록 안 함"
                    else:
                        state, note = ms_board_one(pg, host, code, x, dialogs)
                except Exception as e:
                    state, note = "확인 필요", f"오류: {str(e)[:150]}"
                say(f"  {x.get('board')} {x.get('id')}: {state} — {note}")
                results.append(dict(key=x["key"], state=state, note=note))
    finally:
        G.RUN_LOCK.release()
    n = {k: sum(1 for r in results if r["state"] == k) for k in ("등록완료", "확인 필요", "건너뜀")}
    return True, f"등록 {n['등록완료']}건 · 확인 필요 {n['확인 필요']}건 · 건너뜀 {n['건너뜀']}건", results


# ───────── 잠금(RSA-OAEP) — 웹에서 비밀번호·API 키를 잠가 보내고 이 PC만 풂 ─────────
def _b64u(b):
    return base64.urlsafe_b64encode(b).rstrip(b"=").decode()


def _unb64u(t):
    t = str(t or "")
    return base64.urlsafe_b64decode(t + "=" * (-len(t) % 4))


def _is_prime(n, rounds=40):
    if n < 2:
        return False
    for p in (2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37):
        if n % p == 0:
            return n == p
    d, r = n - 1, 0
    while d % 2 == 0:
        d //= 2; r += 1
    for _ in range(rounds):
        x = pow(secrets.randbelow(n - 3) + 2, d, n)
        if x in (1, n - 1):
            continue
        for _ in range(r - 1):
            x = pow(x, 2, n)
            if x == n - 1:
                break
        else:
            return False
    return True


def _prime(bits, e):
    while True:
        c = secrets.randbits(bits) | (1 << (bits - 1)) | (1 << (bits - 2)) | 1
        if c % e != 1 and _is_prime(c):
            return c


def rsa_new(bits=2048, e=65537):
    while True:
        p, q = _prime(bits // 2, e), _prime(bits // 2, e)
        if p == q:
            continue
        n = p * q
        if n.bit_length() != bits:
            continue
        d = pow(e, -1, (p - 1) * (q - 1))
        return dict(n=n, e=e, d=d, p=p, q=q)


def _mgf1(seed, length):
    out = b""
    for i in range((length + 31) // 32):
        out += hashlib.sha256(seed + i.to_bytes(4, "big")).digest()
    return out[:length]


def rsa_decrypt(key, token):
    """RSA-OAEP(SHA-256, 라벨 없음) — 웹 브라우저 crypto.subtle 의 RSA-OAEP 와 같은 방식"""
    n, d, p, q = key["n"], key["d"], key["p"], key["q"]
    k = (n.bit_length() + 7) // 8
    c = int.from_bytes(_unb64u(token), "big")
    if len(_unb64u(token)) != k or c >= n:
        raise ValueError("잠긴 값 모양이 다릅니다")
    m1, m2 = pow(c, d % (p - 1), p), pow(c, d % (q - 1), q)      # CRT 로 빠르게
    m = m2 + q * ((pow(q, -1, p) * (m1 - m2)) % p)
    em = m.to_bytes(k, "big")
    h = 32
    if em[0] != 0:
        raise ValueError("풀기 실패")
    seed = bytes(a ^ b for a, b in zip(em[1:1 + h], _mgf1(em[1 + h:], h)))
    db = bytes(a ^ b for a, b in zip(em[1 + h:], _mgf1(seed, k - h - 1)))
    if db[:h] != hashlib.sha256(b"").digest():
        raise ValueError("풀기 실패")
    i = h
    while i < len(db) and db[i] == 0:
        i += 1
    if i >= len(db) or db[i] != 1:
        raise ValueError("풀기 실패")
    return db[i + 1:].decode("utf-8")


_RSA = {}


def rsa_key(d):
    """이 PC 의 잠금 키 (처음이면 만들어서 v3link.json 에 DPAPI 로 저장). d = load_link() 결과"""
    if _RSA.get("key"):
        return _RSA["key"]
    G = _G()
    if d.get("rsa_enc"):
        try:
            raw = json.loads(G.dec_secret(d["rsa_enc"]))
            _RSA["key"] = {k: int(v) for k, v in raw.items()}
            return _RSA["key"]
        except Exception:
            pass
    key = rsa_new()
    d["rsa_enc"] = G.enc_secret(json.dumps({k: str(v) for k, v in key.items()}))
    save_link(d)
    _RSA["key"] = key
    return key


def rsa_public(key):
    return _b64u(key["n"].to_bytes((key["n"].bit_length() + 7) // 8, "big"))


# ───────── 판매자센터 로그인 (수집기 [🔑 로그인] 과 같은 주소·판정) ─────────
LOGIN_URL = {
    "스마트스토어": "https://sell.smartstore.naver.com/#/review/search",
    "지그재그": "https://partners.kakaostyle.com/",
    "메이크샵": "https://www.makeshop.co.kr/newmakeshop/home/admin_link.html",
    "에이블리": "https://my.a-bly.com/inquiry",
    "토스": "https://shopping-seller.toss.im/product-qna",     # 1.34 상품 Q&A · 리뷰는 판매자센터 화면으로
}
LOGIN_WAIT_SEC = 300                     # 1.8: 3분 → 5분 (자동이 막히면 사람이 이어서 로그인할 시간)
LOGIN_MANUAL_SEC = 300                  # 직접 로그인: 사람이 수집기 PC 앞에서 아이디·비밀번호·퀴즈·2단계 인증까지 (1.6)
MANUAL_LOGIN = ("스마트스토어", "토스")         # 네이버는 자동 입력하면 퀴즈(자동입력 방지)·2단계 인증에서 막힘 → 항상 직접 로그인
NATIVE_LOGIN = ("스마트스토어",)         # 1.7: 자동화 창이 아니라 일반 크롬 창으로 (네이버가 자동화 창을 막음)
NATIVE_AUTO_SEC = 40                     # 1.8: 자동 로그인을 이만큼 기다려 보고 안 되면 사람에게 넘김 (창은 그대로)
HUMAN_HINT_SEC = 30                      # 자동화 창 업체도 이만큼 안 되면 "사람이 직접" 안내


def find_chrome():
    """PC에 설치된 크롬 실행 파일 (없으면 None)"""
    cands = []
    for env in ("PROGRAMFILES", "PROGRAMFILES(X86)", "LOCALAPPDATA"):
        base = os.environ.get(env)
        if base:
            cands.append(os.path.join(base, "Google", "Chrome", "Application", "chrome.exe"))
    for c in cands:
        if os.path.isfile(c):
            return c
    return shutil.which("chrome") or shutil.which("google-chrome")


def free_port():
    s = socket.socket()
    s.bind(("127.0.0.1", 0))
    port = s.getsockname()[1]
    s.close()
    return port


def native_profile(G):
    return os.path.join(G.BASE, "native_profile")          # 네이버 전용 일반 크롬 프로필 (수집기 자동화 프로필과 따로)


def native_cookie_path(G):
    return os.path.join(G.BASE, "native_cookies.enc")      # 창을 닫으면 사라지는 네이버 세션 쿠키 보관 (DPAPI)


def load_native_cookies(G):
    try:
        return json.loads(G.dec_secret(open(native_cookie_path(G), encoding="utf-8").read()))
    except Exception:
        return []


def save_native_cookies(G, cookies):
    ck = [c for c in (cookies or []) if "naver.com" in str(c.get("domain") or "")]
    if not ck:
        return 0
    try:
        os.makedirs(G.BASE, exist_ok=True)
        open(native_cookie_path(G), "w", encoding="utf-8").write(G.enc_secret(json.dumps(ck, ensure_ascii=False)))
    except Exception:
        return 0
    return len(ck)


class NativeChrome:
    """자동화 표시 없는 일반 크롬(네이버 전용 프로필)을 띄우고 원격 연결(CDP)로 읽음 (1.8)
       .page() · .ctx · .show 는 수집기 Browser 와 같은 모양. 끝나면 쿠키 보관 + 창 닫기"""
    def __init__(self, G, pw=None, offscreen=False, chrome=None, popen=None, connect_wait=15, start_url=None):
        self.G, self.pw, self.offscreen, self.show, self.start_url = G, pw, offscreen, True, start_url
        self.chrome, self.popen, self.connect_wait = chrome or find_chrome(), popen, connect_wait
        self.proc = self.browser = self.ctx = self._spw = None

    def __enter__(self):
        import subprocess
        if not self.chrome:
            raise RuntimeError("이 PC에서 크롬을 찾지 못했습니다")
        port = free_port()
        args = [self.chrome, f"--user-data-dir={native_profile(self.G)}", f"--remote-debugging-port={port}",
                "--no-first-run", "--no-default-browser-check"] + (OFFSCREEN_ARGS if self.offscreen else login_window_args(screen_size())) + [self.start_url or "about:blank"]
        self.proc = (self.popen or subprocess.Popen)(args)
        if self.pw is None:
            from playwright.sync_api import sync_playwright
            self._spw = sync_playwright().start()
            self.pw = self._spw
        t0, err = time.time(), None
        while time.time() - t0 < self.connect_wait:
            try:
                self.browser = self.pw.chromium.connect_over_cdp(f"http://127.0.0.1:{port}")
                break
            except Exception as e:
                err = e
                time.sleep(0.5)
        if self.browser is None:
            self._close()
            raise RuntimeError(f"크롬 창에 연결하지 못함 — 네이버용 크롬 창이 이미 열려 있으면 닫고 다시 ({str(err)[:80]})")
        self.ctx = self.browser.contexts[0] if self.browser.contexts else self.browser.new_context()
        ck = load_native_cookies(self.G)
        if ck:
            try:
                self.ctx.add_cookies(ck)
            except Exception:
                for c in ck:
                    try:
                        self.ctx.add_cookies([c])
                    except Exception:
                        pass
        return self

    def page(self):
        return self.ctx.new_page()

    def keep_cookies(self):
        try:
            return save_native_cookies(self.G, self.ctx.cookies())
        except Exception:
            return 0

    def _close(self):
        try:
            if self.browser is not None:
                try:
                    self.browser.new_browser_cdp_session().send("Browser.close")    # 일반 크롬 창 닫기
                except Exception:
                    pass
                self.browser.close()
        except Exception:
            pass
        try:
            if self.proc is not None:
                self.proc.wait(timeout=5)
        except Exception:
            try:
                self.proc.terminate()
            except Exception:
                pass
        try:
            if self._spw is not None:
                self._spw.stop()
        except Exception:
            pass

    def __exit__(self, *a):
        if self.ctx is not None:
            self.keep_cookies()
        self._close()
        return False


def logged_in_somewhere(nb, v):
    """그 창의 탭 중 하나라도 판매자센터에 로그인된 화면이면 True"""
    host = LOGIN_URL[v].split("/")[2]
    try:
        pages = list(nb.ctx.pages)
    except Exception:
        return False
    for p in pages:
        try:
            if host in (p.url or "") and page_logged_in(p):
                return True
        except Exception:
            continue
    return False


def pump_wait(br, sec):
    """기다리는 동안 Playwright 가 창 소식(주소 바뀜 등)을 받도록 — time.sleep 은 소식을 안 받아 주소가 옛날 그대로 보임 (1.8.1)"""
    try:
        pages = [p for p in br.ctx.pages if not p.is_closed()]
    except Exception:
        pages = []
    for p in pages:
        try:
            p.wait_for_timeout(int(sec * 1000))
            return
        except Exception:
            continue
    time.sleep(sec)


def native_login(G, v, progress, say, creds=None, d=None, wait_sec=None, auto_sec=None, nb=None, sleep=None):
    """스마트스토어 로그인 (1.8): 일반 크롬 창 → 자동으로 한 번 시도(저장된 아이디·비번 또는 크롬 자동완성 + Enter)
       → 막히면 창을 그대로 두고 사람이 로그인 → 로그인되는 순간 쿠키 보관하고 창을 자동으로 닫음.
       돌려줌: 결과 dict, 또는 None(크롬이 없어 이 방식을 못 씀)"""
    if nb is None and not find_chrome():
        return None
    wait_sec = LOGIN_MANUAL_SEC if wait_sec is None else wait_sec
    auto_sec = NATIVE_AUTO_SEC if auto_sec is None else auto_sec
    mins = max(1, round(wait_sec / 60))
    given = (creds or {}).get(v)
    with (nb or NativeChrome(G, start_url=LOGIN_URL[v])) as br:
        if sleep is None:
            sleep = lambda sec: pump_wait(br, sec)
        opened = [p for p in br.ctx.pages if LOGIN_URL[v].split("#")[0] in (p.url or "")]
        if opened:                                     # 처음부터 로그인 주소로 연 탭 하나만 씀 — 빈 탭이 하나 더 뜨지 않게 (1.8.1)
            pg = opened[0]
        else:
            pg = br.page()
            pg.goto(LOGIN_URL[v], wait_until="domcontentloaded", timeout=60000)
        pg.wait_for_timeout(1500)
        place_window(pg, screen_size())                # 1.18: V3 왼쪽 메뉴 보드를 가리지 않게 살짝 오른쪽
        if logged_in_somewhere(br, v):
            br.keep_cookies()
            return dict(state="ok", note="이미 로그인됨")
        progress(f"{v}: 자동 로그인 한 번 시도 중… (막히면 그 창에서 직접 로그인하시면 됩니다)")
        use = given or (lambda c: (c["id"], c["pw"]) if c else None)(load_cred(d, v) if d is not None else None)
        picked = v == "스마트스토어" and pick_current_naver_account(pg)   # 1.51: '현재 로그인 중인 네이버 아이디' 화면이면 그 아이디를 누름
        if picked:
            say(f"🔑 {v}: '현재 로그인 중인 네이버 아이디' 상자를 누름")
            sleep(2)
        try:
            if picked and logged_in_somewhere(br, v):
                how = "현재 로그인 중인 네이버 아이디로 들어감"
            else:
                how = (fill_login(pg, use[0], use[1]) or "아이디·비밀번호 입력 후 로그인") if use else autologin_saved(pg)
        except Exception as e:
            how = f"자동 입력 못 함 ({str(e)[:60]})"
        say(f"🔑 {v}: {how}")
        t0, auto = time.time(), True
        while time.time() - t0 < auto_sec and not logged_in_somewhere(br, v):
            sleep(2)
        if not logged_in_somewhere(br, v):
            auto = False
            try:
                pg.bring_to_front()
            except Exception:
                pass
            progress(f"{v}: 자동 로그인이 막혔습니다 — 수집기 PC에 열린 크롬 창에서 직접 로그인해 주세요 (퀴즈·2단계 인증 포함, 최대 {mins}분). 로그인되면 창은 자동으로 닫힙니다")
            say(f"🔑 {v}: 사람 로그인 기다림 (최대 {mins}분)")
            remote = RemoteLogin(getattr(progress, "relay", None), v, use, progress)   # 1.19: 웹(V3)에서 화면 보고 정답 넣기
            if remote.relay:
                progress(f"{v}: 자동 로그인이 막혔습니다 — V3 CS 관리에 뜬 [🧩 원격 로그인] 창에서 퀴즈 정답을 넣거나, 수집기 PC 크롬 창에서 직접 로그인 (최대 {mins}분)")
            t1 = time.time()
            try:
                n_pick = 0
                while time.time() - t1 < wait_sec and not logged_in_somewhere(br, v):
                    if v == "스마트스토어" and n_pick < 3 and pick_current_naver_account(pg):   # 1.51: 기다리는 동안 그 화면이 다시 나오면 또 누름 (최대 3번)
                        n_pick += 1
                        say(f"🔑 {v}: '현재 로그인 중인 네이버 아이디' 상자를 누름 ({n_pick})")
                    if use:                            # 1.18: 칸이 비어 있으면 저장된 아이디·비밀번호를 다시 얹어 둠 (로그인은 사람이)
                        prefill_login(pg, use[0], use[1])
                    remote.step(pg)
                    sleep(2)
            finally:
                remote.done()
        if logged_in_somewhere(br, v):
            sleep(2)                                   # 로그인 직후 쿠키가 자리 잡게
            n = br.keep_cookies()
            if given and d is not None:
                save_cred(d, v, given[0], given[1])
            return dict(state="ok", note=("로그인됨 (자동)" if auto else "로그인됨 (직접)") + (" · 비밀번호를 이 PC에 저장" if given else "") + ("" if n else " · 쿠키 보관 실패"))
        return dict(state="manual_fail", note=f"{mins}분 안에 로그인되지 않음 — 수집기 PC 앞에서 다시 [🔑 로그인]")




# ───────── 1.38 (2026-11-20) 에이블리 로그인 판정 — 에이블리 세션 운영가이드(261120) 반영 ─────────
#  · 세션이 풀려도 화면(my.a-bly.com 껍데기 · localStorage)은 로그인된 것처럼 보임 → 판매자 API(api.a-bly.com/seller) 응답으로 판정
#  · 자동 로그인은 1번만 (재시도 반복 = 계정 잠김 위험), 안 되면 사람이 이어서 — 에이블리는 15분 기다림
LOGIN_WAIT_SEC_BY = {"에이블리": 900}
ABLY_CHECK_URL = "https://seller-admin.a-bly.com/inquiry?iframe=true"


def ably_api_ok(pg, wait_ms=10000):
    """에이블리 판매자 화면을 열어 판매자 API 응답을 봄 → True(2xx) · False(401·403 · 로그인 화면) · None(모름)"""
    st = []

    def on_resp(r):
        try:
            if "api.a-bly.com/seller" in r.url:
                st.append(r.status)
        except Exception:
            pass
    pg.on("response", on_resp)
    try:
        pg.goto(ABLY_CHECK_URL, wait_until="domcontentloaded", timeout=60000)
        for _ in range(max(1, wait_ms // 500)):
            if any(200 <= x < 300 for x in st):
                return True
            if any(x in (401, 403) for x in st) or "login" in (pg.url or "").lower():
                return False
            pg.wait_for_timeout(500)
        return None
    except Exception:
        return None
    finally:
        try:
            pg.remove_listener("response", on_resp)
        except Exception:
            pass


def vendor_logged_in(pg, v):
    """1.38 업체별 로그인 판정: 에이블리는 판매자 API 응답까지 확인, 나머지는 예전처럼 화면으로"""
    if not page_logged_in(pg):
        return False
    if v != "에이블리":
        return True
    ok = ably_api_ok(pg)
    if ok is False:
        try:
            pg.goto(LOGIN_URL[v], wait_until="domcontentloaded", timeout=60000)   # 다시 로그인 화면으로 (사람이 이어서)
        except Exception:
            pass
    return ok is not False


def page_logged_in(pg):
    """로그인 화면이 아니면 True — 주소에 login/nid.naver 등이 없고 비밀번호 칸이 안 보일 때 (수집기와 같은 판정)"""
    try:
        if pg.is_closed():
            return True
        u = (pg.url or "").lower()
        if any(k in u for k in ("login", "nid.naver", "accounts.", "signin", "sign-in")) or u.startswith("about:"):
            return False
        if "toss.im" in u and "shopping-seller.toss.im" not in u:        # 1.34 토스: 판매자센터 밖(토스 인증 화면)이면 아직
            return False
        if "shopping-seller.toss.im" in u and pg.locator("text=로그인").count() > 0 and pg.locator("text=상품 Q&A").count() == 0:
            return False
        pw = pg.locator("input[type=password]")
        return not any(pw.nth(i).is_visible() for i in range(min(pw.count(), 3)))
    except Exception:
        return False


def page_captcha(pg):
    try:
        txt = pg.locator("body").inner_text(timeout=2000)
        return ("자동입력 방지" in txt) or ("보안문자" in txt) or pg.locator("#captcha, img[alt*='캡차'], iframe[src*='captcha']").count() > 0
    except Exception:
        return False


SUB_PREFIX = "부운영자|"


def parse_sub(uid):
    """'부운영자|상점URL|아이디' → (상점URL, 아이디). 부운영자가 아니면 None"""
    uid = str(uid or "")
    if not uid.startswith(SUB_PREFIX):
        return None
    parts = uid.split("|", 2)
    if len(parts) != 3 or not parts[1].strip() or not parts[2].strip():
        raise RuntimeError("부운영자 상점 URL·아이디가 비어 있습니다")
    return parts[1].strip(), parts[2].strip()


def _typed(el, text):
    el.click(); el.fill("")
    try:
        el.press_sequentially(text, delay=60)
    except AttributeError:                      # 예전 playwright
        el.type(text, delay=60)


def fill_makeshop_sub(pg, shop, sid, pw):
    """메이크샵 로그인 화면 [부운영자] 탭 → 상점 URL · 부운영자 아이디 · 비밀번호 → [로그인] (1.5)"""
    tab = pg.locator("#register-login-sub-tab, button:has-text('부운영자')").first
    tab.wait_for(state="visible", timeout=15000)
    tab.click()
    pg.wait_for_timeout(400)
    url = pg.locator("#register-login-url, input[name=shopurl]").first
    url.wait_for(state="visible", timeout=10000)
    _typed(url, shop)
    _typed(pg.locator("#register-login-id, input[name=subid]").first, sid)
    _typed(pg.locator("input[type=password]").first, pw)
    pg.wait_for_timeout(300)
    btn = pg.locator("button.register-login__submit, form:has(#register-login-url) button[type=submit]").first
    try:
        if btn.count() and btn.is_visible():
            btn.click(timeout=3000)
            return "[로그인] 누름"
    except Exception:
        pass
    return submit_login(pg)


def fill_login(pg, uid, pw):
    """아이디·비밀번호 칸에 사람처럼 한 글자씩 입력하고 [로그인] (메이크샵 부운영자는 3칸)"""
    sub = parse_sub(uid)
    if sub:
        fill_makeshop_sub(pg, sub[0], sub[1], pw)
        return
    pg.wait_for_selector("input[type=password]", timeout=15000)
    ids = pg.locator("input#id, input[name=id], input[type=email], input[type=text]:not([readonly]), input:not([type])")
    box = None
    for i in range(min(ids.count(), 6)):
        if ids.nth(i).is_visible():
            box = ids.nth(i); break
    if box is None:
        raise RuntimeError("아이디 칸을 찾지 못했습니다")
    _typed(box, uid)
    _typed(pg.locator("input[type=password]").first, pw)
    pg.wait_for_timeout(300)
    submit_login(pg)


SUBMIT_SEL = ("button:has-text('로그인'), button[type=submit], input[type=submit], input[type=image], input[type=button][value*='로그인'], "
              "a:has-text('로그인'), [onclick*='login' i]")
NOT_SUBMIT = ("로그아웃", "찾기", "회원가입", "입점", "간편", "카카오", "네이버로", "QR", "운영자")


def submit_login(pg):
    """[로그인] 누르기 — 버튼 모양이 업체마다 달라서(메이크샵은 일반 버튼·링크형) 비밀번호 칸이 있는 양식 안에서 먼저 찾고,
    못 찾으면 비밀번호 칸에서 Enter (1.3.1)"""
    for scope in (pg.locator("form:has(input[type=password])").first, pg):
        try:
            cands = scope.locator(SUBMIT_SEL)
            for i in range(min(cands.count(), 10)):
                el = cands.nth(i)
                if not el.is_visible():
                    continue
                tag = el.evaluate("e => e.tagName")
                label = ((el.get_attribute("value") or el.get_attribute("alt") or "") if tag == "INPUT" else el.inner_text(timeout=500)).strip()
                if any(w in label for w in NOT_SUBMIT):
                    continue
                el.click(timeout=3000)
                return f"[{label or '로그인'}] 누름"
        except Exception:
            continue
    try:                                        # 글자 없는 그림 버튼 (양식 안에서만)
        img = pg.locator("form:has(input[type=password]) a:has(img), form:has(input[type=password]) img[onclick]")
        for i in range(min(img.count(), 4)):
            if img.nth(i).is_visible():
                img.nth(i).click(timeout=3000)
                return "[로그인 그림] 누름"
    except Exception:
        pass
    pg.locator("input[type=password]").first.press("Enter")
    return "Enter 로 로그인"


NAVER_CUR_ACCOUNT_JS = r"""() => {
  // 1.51: 커머스ID 로그인의 '현재 로그인 중인 네이버 아이디' 상자 — 그 제목 아래의 누를 수 있는 칸(계정 카드) 가운데 좌표
  const vis = (el) => { const r = el.getBoundingClientRect(); return r.width > 40 && r.height > 20 && getComputedStyle(el).visibility !== 'hidden'; };
  const heads = [...document.querySelectorAll('body *')].filter((el) => el.children.length <= 3 && /현재 로그인 중인 네이버 아이디/.test(el.textContent || '') && (el.textContent || '').length < 60);
  for (const h of heads) {
    let box = h.parentElement;
    for (let up = 0; box && up < 4; up++, box = box.parentElement) {
      const hb = h.getBoundingClientRect();
      const cands = [...box.querySelectorAll('a, button, [role=button], li, [onclick]')]
        .filter((el) => vis(el) && !el.contains(h) && el.getBoundingClientRect().top >= hb.bottom - 2 && /네이버|@|\*/.test(el.textContent || ''));
      if (cands.length) {
        const el = cands.sort((a, b) => b.getBoundingClientRect().width * b.getBoundingClientRect().height - a.getBoundingClientRect().width * a.getBoundingClientRect().height)[0];
        const r = el.getBoundingClientRect();
        return { x: r.left + r.width / 2, y: r.top + r.height / 2, text: (el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 30) };
      }
    }
  }
  return null;
}"""


def pick_current_naver_account(pg):
    """1.51 스마트스토어(커머스ID) 로그인에 '현재 로그인 중인 네이버 아이디' 상자가 있으면 눌러서 그 아이디로 들어감 (아이디·비번 입력 없음). 누르면 True"""
    try:
        hit = pg.evaluate(NAVER_CUR_ACCOUNT_JS)
    except Exception:
        return False
    if not hit:
        return False
    try:
        pg.mouse.click(hit["x"], hit["y"])
        pg.wait_for_timeout(3000)
        return True
    except Exception:
        return False


def autologin_saved(pg):
    """브라우저(수집기 프로필)가 아이디·비밀번호를 채워 둔 경우에만 [로그인] (값은 입력하지 않음) — 수집기 ably_autologin 과 같은 방식, 버튼 찾기만 넓힘"""
    try:
        pg.wait_for_selector("input[type=password]", timeout=6000)
    except Exception:
        return "로그인 화면 아님"
    pw = pg.locator("input[type=password]").first
    try:
        if not pw.input_value():
            ids = pg.locator("input[type=text], input[type=email], input:not([type])")
            if ids.count():
                ids.first.click()
            pw.click()
        for _ in range(20):
            if pw.input_value():
                break
            pg.wait_for_timeout(100)
        if not pw.input_value():
            return "아이디/비번이 채워져 있지 않음"
        return "저장된 비밀번호로 " + submit_login(pg)
    except Exception as e:
        return f"자동 로그인 실패: {str(e)[:120]}"


def saved_logins(d):
    return sorted((d.get("logins") or {}).keys())


def load_cred(d, vendor):
    try:
        return json.loads(_G().dec_secret(d["logins"][vendor]))
    except Exception:
        return None


def save_cred(d, vendor, uid, pw):
    d.setdefault("logins", {})[vendor] = _G().enc_secret(json.dumps({"id": uid, "pw": pw}, ensure_ascii=False))
    save_link(d)


class _NoBrowser:
    def __enter__(self):
        return None

    def __exit__(self, *a):
        return False


def manual_login(pg, v, progress, say, wait_sec=None, step_ms=3000):
    """직접 로그인 (1.6): 아무것도 채우지 않고 창을 앞으로 띄운 뒤, 사람이 로그인을 마칠 때까지 기다림 (퀴즈에서 멈추지 않음)"""
    wait_sec = LOGIN_MANUAL_SEC if wait_sec is None else wait_sec
    try:
        pg.bring_to_front()
    except Exception:
        pass
    mins = max(1, round(wait_sec / 60))
    progress(f"{v}: 수집기 PC 화면에 뜬 창에서 직접 로그인해 주세요 (아이디·비밀번호·퀴즈·2단계 인증까지, 최대 {mins}분)")
    say(f"🔑 {v}: 직접 로그인 기다리는 중 (최대 {mins}분)")
    t0 = time.time()
    remote = RemoteLogin(getattr(progress, "relay", None), v, None, progress)   # 1.19
    try:
        while time.time() - t0 < wait_sec:
            pg.wait_for_timeout(step_ms)
            if page_logged_in(pg):
                pg.wait_for_timeout(2000)          # 로그인 직후 이동이 끝나 쿠키가 자리 잡게
                return dict(state="ok", note="직접 로그인됨")
            remote.step(pg)
    finally:
        remote.done()
    return dict(state="manual_fail", note=f"{mins}분 안에 로그인이 끝나지 않음 — 수집기 PC 앞에서 다시 [🔑 로그인]")


def toss_login(pg, progress, say, wait_sec=None):
    """1.34 토스 로그인: 토스 앱 인증이라 사람이 직접. 판매자센터 Q&A 화면이 목록을 받아 오면(200) 로그인된 것으로 봄"""
    wait_sec = LOGIN_MANUAL_SEC if wait_sec is None else wait_sec
    ok = [False]

    def on_resp(r):
        try:
            if TOSS_QNA_RE.search(r.url) and r.status == 200:
                ok[0] = True
        except Exception:
            pass
    pg.on("response", on_resp)
    pg.goto(f"{TOSS_SELLER}/product-qna", wait_until="domcontentloaded", timeout=60000)
    for _ in range(16):
        if ok[0]:
            return dict(state="ok", note="이미 로그인됨")
        pg.wait_for_timeout(500)
    try:
        pg.bring_to_front()
    except Exception:
        pass
    mins = max(1, round(wait_sec / 60))
    progress(f"토스: 수집기 PC 화면에 뜬 창에서 직접 로그인해 주세요 (토스 앱 인증, 최대 {mins}분). 로그인되면 창은 자동으로 닫힙니다")
    say(f"🔑 토스: 직접 로그인 기다리는 중 (최대 {mins}분)")
    t0, last_try = time.time(), time.time()
    while time.time() - t0 < wait_sec:
        pg.wait_for_timeout(3000)
        if ok[0]:
            pg.wait_for_timeout(2000)
            return dict(state="ok", note="직접 로그인됨")
        u = (pg.url or "").lower()
        try:
            typing = pg.locator("input:visible").count() > 0
        except Exception:
            typing = True
        # 로그인 칸이 없는 판매자센터 화면(로그인 뒤 첫 화면 등)이면 Q&A 화면을 다시 열어 확인 — 입력 중일 땐 건드리지 않음
        if "shopping-seller.toss.im" in u and not any(k in u for k in ("login", "signin", "sign-in", "auth")) and not typing and time.time() - last_try > 12:
            last_try = time.time()
            try:
                pg.goto(f"{TOSS_SELLER}/product-qna", wait_until="domcontentloaded", timeout=60000)
            except Exception:
                pass
    return dict(state="manual_fail", note=f"{mins}분 안에 로그인이 끝나지 않음 — 수집기 PC 앞에서 다시 토스 [연결]")


def run_login_job(job, cfg, say, progress, d):
    G = _G()
    body = job.get("body") or {}
    vendors = [v for v in (body.get("vendors") or []) if v in LOGIN_URL]
    creds = {}
    for v, c in (body.get("creds") or {}).items():
        if isinstance(c, dict) and v in vendors:
            try:
                key = rsa_key(d)
                creds[v] = (rsa_decrypt(key, c["id"]), rsa_decrypt(key, c["pw"]))
            except Exception as e:
                say(f"⚠ {v} 잠긴 비밀번호를 풀지 못했습니다: {e}")
    if not vendors:
        return False, "로그인할 업체가 없습니다", {}
    manual = {v for v in vendors if v in MANUAL_LOGIN or v in (body.get("manual") or [])}
    if not G.RUN_LOCK.acquire(blocking=False):
        return False, "수집 중이라 로그인 창을 열 수 없습니다 — 끝난 뒤 다시", {}
    out = {}
    try:
        for v in [x for x in vendors if x in NATIVE_LOGIN]:    # 1.8: 일반 크롬 창(네이버 전용 프로필) — 자동 한 번 → 막히면 사람 → 되면 자동으로 닫음
            try:
                r = native_login(G, v, progress, say, creds=creds, d=d)
            except Exception as e:
                r = dict(state="fail", note=f"오류: {str(e)[:150]}")
            if r is not None:
                out[v] = r
                say(f"🔑 {v}: {r.get('note', '')}")
        rest = [v for v in vendors if v not in out]
        with (G.Browser(show=True) if rest else _NoBrowser()) as br:
            for v in rest:
                progress(f"{v} 로그인 창 여는 중…")
                pg = br.page()
                try:
                    pg.goto(LOGIN_URL[v], wait_until="domcontentloaded", timeout=60000)
                    pg.wait_for_timeout(2500)
                    if v == "토스":                               # 1.34 토스 앱 인증 — 직접 로그인 (판정은 Q&A 목록 응답)
                        out[v] = toss_login(pg, progress, say)
                        continue
                    if vendor_logged_in(pg, v):           # 1.38 에이블리는 판매자 API 응답까지
                        out[v] = dict(state="ok", note="이미 로그인됨"); say(f"🔑 {v}: 이미 로그인됨"); continue
                    if v in manual:
                        out[v] = manual_login(pg, v, progress, say)
                        continue
                    given = creds.get(v)
                    use = given or (lambda c: (c["id"], c["pw"]) if c else None)(load_cred(d, v))
                    if use:
                        fill_login(pg, use[0], use[1]); how = ("웹에서 받은 비밀번호" if given else "이 PC에 저장된 비밀번호") + (" (부운영자)" if parse_sub(use[0]) else "")
                    else:
                        how = autologin_saved(pg)             # 브라우저가 채워 둔 경우 [로그인]만 누름
                    say(f"🔑 {v}: {how}")
                    if not use and ("채워져 있지 않음" in str(how) or "자동 로그인 실패" in str(how)):
                        out[v] = dict(state="need_password", note="저장된 비밀번호 없음 — 웹에서 아이디·비밀번호를 한 번 넣어 주세요"); continue
                    t0, told, human = time.time(), False, False
                    wait_sec = LOGIN_WAIT_SEC_BY.get(v, LOGIN_WAIT_SEC)   # 1.38 에이블리 15분
                    logged, checked = False, -1e9
                    remote = RemoteLogin(getattr(progress, "relay", None), v, use, progress)   # 1.19: 사람에게 넘긴 뒤엔 웹에서도
                    while time.time() - t0 < wait_sec:
                        pg.wait_for_timeout(2000)
                        if page_logged_in(pg) and time.time() - checked > 45:
                            checked = time.time()            # 1.38 API 확인은 45초에 한 번 (사람이 입력하는 중에 화면을 자꾸 옮기지 않게)
                            if vendor_logged_in(pg, v):      # 자동 로그인은 위에서 1번만 — 여기선 확인만 (다시 누르지 않음)
                                logged = True
                                break
                            human = True                    # 화면만 넘어가고 API 는 거절 → 사람이 이어서
                        if human:
                            remote.step(pg)
                        if not told and time.time() - t0 > 6:
                            progress(f"{v}: 휴대폰 2단계 인증이면 휴대폰에서 [확인]을 눌러 주세요 (최대 {max(1, round(wait_sec / 60))}분 기다림)"); told = True
                        if not human and (time.time() - t0 > HUMAN_HINT_SEC or page_captcha(pg)):
                            # 1.8: 자동으로 안 되면 창을 그대로 두고 사람에게 넘김 (퀴즈·자동입력 방지 문자도 사람이)
                            try:
                                pg.bring_to_front()
                            except Exception:
                                pass
                            progress(f"{v}: 자동 로그인이 막혔습니다 — 수집기 PC에 열린 창에서 직접 로그인해 주세요. 로그인되면 창은 자동으로 닫힙니다"); human = True
                    remote.done()
                    if logged:
                        out[v] = dict(state="ok", note="로그인됨")
                        if given:
                            save_cred(d, v, given[0], given[1]); out[v]["note"] = "로그인됨 · 비밀번호를 이 PC에 저장"
                    else:
                        out[v] = dict(state="fail", note=f"{max(1, round(wait_sec / 60))}분 안에 로그인되지 않음 — 아이디·비밀번호 또는 2단계 인증 확인")
                except Exception as e:
                    out[v] = dict(state="fail", note=f"오류: {str(e)[:150]}")
                finally:
                    say(f"🔑 {v}: {out.get(v, {}).get('note', '')}")
                    try:
                        pg.close()
                    except Exception:
                        pass
    finally:
        G.RUN_LOCK.release()
    ok_all = all(x["state"] == "ok" for x in out.values())
    if (out.get("토스") or {}).get("state") == "ok":         # 1.34 이 뒤 수집에 토스 Q&A · 리뷰 화면 읽기
        c = G.load_cfg(); c["toss_login_ok"] = True; G.save_cfg(c)
    if ok_all:
        c = G.load_cfg(); c["login_ok"] = True; G.save_cfg(c)
    label = {"ok": "✓", "captcha": "PC 앞 입력 필요", "need_password": "비밀번호 필요", "fail": "실패", "manual_fail": "직접 로그인 안 됨"}
    msg = " · ".join(f"{v} {label.get(x['state'], x['state'])}" for v, x in out.items())
    return ok_all, msg, {"login": out}


# ───────── 설정·자동 수집·API·IP·파일 ─────────
SETTING_KEYS = ("days", "review_days", "zz_slug", "show_browser", "auto_on", "auto_start", "interval")


def run_settings_job(job, say):
    G = _G()
    new = (job.get("body") or {}).get("settings") or {}
    c = G.load_cfg()
    changed = []
    for k in SETTING_KEYS:
        if k in new and c.get(k) != new[k]:
            c[k] = new[k]; changed.append(k)
    for k in ("vendors", "review_vendors"):
        if isinstance(new.get(k), dict):
            merged = {**(c.get(k) or {}), **{v: bool(on) for v, on in new[k].items() if v in (c.get(k) or {})}}
            if merged != c.get(k):
                c[k] = merged; changed.append(k)
    if changed:
        G.save_cfg(c)
    _SETUP_CACHE["info"] = None
    names = {"days": "수집 기간", "review_days": "리뷰 기간", "zz_slug": "지그재그 주소명", "show_browser": "브라우저 보이기", "auto_on": "자동 수집",
             "auto_start": "자동 시작 시각", "interval": "간격", "vendors": "게시판 업체", "review_vendors": "리뷰 업체"}
    return True, ("저장: " + ", ".join(names.get(k, k) for k in changed)) if changed else "바뀐 설정 없음", {"settings": {k: c.get(k) for k in SETTING_KEYS}}


# 1.40 (2026-11-25) 자동 수집 기본 켜기 — 직원분 요청: 문의·리뷰가 미리 들어와 있게
AUTO_DEFAULT = {"start": "08:30", "interval": 20}
AUTO_DEFAULT_FLAG = "auto_default_261125"


def apply_auto_default(G, d, say=print):
    """이 연결 프로그램에서 한 번만: 자동 수집이 꺼져 있으면 켜고 간격을 20분 이하로. 바꿨으면 True"""
    if d.get(AUTO_DEFAULT_FLAG):
        return False
    c = G.load_cfg()
    changed = []
    if not c.get("auto_on"):
        c["auto_on"] = True
        changed.append("켜짐")
        if not c.get("auto_start") or str(c.get("auto_start")) > AUTO_DEFAULT["start"]:
            c["auto_start"] = AUTO_DEFAULT["start"]
    try:
        iv = int(c.get("interval") or 60)
    except Exception:
        iv = 60
    if iv > AUTO_DEFAULT["interval"]:
        c["interval"] = AUTO_DEFAULT["interval"]
        changed.append(f"{AUTO_DEFAULT['interval']}분마다")
    if c.get("no_reviews"):
        c.pop("no_reviews", None)
        changed.append("리뷰도 같이")
    if changed:
        G.save_cfg(c)
        _SETUP_CACHE["info"] = None
        say(f"⏰ 자동 수집 기본값 적용 — {' · '.join(changed)} ({c.get('auto_start')}부터)")
    d[AUTO_DEFAULT_FLAG] = datetime.datetime.now().isoformat(timespec="seconds")
    return bool(changed)


def next_auto(cfg, now=None):
    if not cfg.get("auto_on"):
        return None
    try:
        return _G().next_run(now or datetime.datetime.now(), cfg.get("auto_start") or "09:30", int(cfg.get("interval") or 60))
    except Exception:
        return None


def smartstore_check(cfg):
    G = _G()
    d = datetime.date.today()
    params = dict(page=1, size=1, fromDate=d.strftime("%Y-%m-%dT00:00:00.000+09:00"), toDate=d.strftime("%Y-%m-%dT23:59:59.999+09:00"))
    if cfg.get("ss_client_id") and cfg.get("ss_secret_enc"):
        s = G.SmartStore(cfg["ss_client_id"], G.dec_secret(cfg["ss_secret_enc"])); s.token()
        s.get("/v1/contents/qnas", **params)
        return "수집기 API 키"
    g = G.legacy_getter()
    if not g:
        raise RuntimeError(G.LEGACY_ERR.get("msg") or "API 키 없음")
    g("/v1/contents/qnas", **params)
    return "E_1 API 설정"


def public_ip():
    import requests
    return requests.get("https://api.ipify.org", timeout=10).text.strip()


def run_api_test(cfg):
    try:
        src = smartstore_check(cfg)
        return True, f"✅ 연결 성공 ({src}) — 이 PC에서 스마트스토어 문의 조회가 됩니다", {"api": {"ok": True, "source": src}}
    except Exception as e:
        hint = " — 이 PC 공인 IP가 커머스API센터에 등록됐는지 확인" if "403" in str(e) or "IP" in str(e).upper() else ""
        return False, f"❌ 실패: {str(e)[:200]}{hint}", {"api": {"ok": False}}


def run_api_key_job(job, cfg, say, d):
    G = _G()
    body = job.get("body") or {}
    key = rsa_key(d)
    cid, sec = rsa_decrypt(key, body["clientId"]).strip(), rsa_decrypt(key, body["secret"]).strip()
    if not cid or not sec:
        return False, "Client ID·Secret 이 비어 있습니다", {}
    c = G.load_cfg(); c["ss_client_id"] = cid; c["ss_secret_enc"] = G.enc_secret(sec); G.save_cfg(c)
    _SETUP_CACHE["info"] = None
    ok, msg, data = run_api_test(c)
    return ok, "API 키 저장 · " + msg, data


def run_files_job(cfg):
    out_dir = cfg.get("out_dir") or ""
    fs = []
    for pat in ("수집_*.json", "리뷰_*.json", "*.xlsx", "*.csv"):
        fs += glob.glob(os.path.join(out_dir, pat))
    fs = sorted(set(fs), key=os.path.getmtime, reverse=True)[:40]
    files = [dict(name=os.path.basename(f), size=os.path.getsize(f), at=f"{datetime.datetime.fromtimestamp(os.path.getmtime(f)):%Y-%m-%d %H:%M}") for f in fs]
    return True, f"{out_dir} · 최근 {len(files)}개", {"files": files, "dir": out_dir}


# ───────── 웹연결 업데이트 ─────────
UPDATE_URL_RE = re.compile(r"^https://raw\.githubusercontent\.com/w-works-official/Picking_System/[0-9a-f]{40}/docs/g1_v3_link\.py$")
UPDATE_BACKUP_DIR = "_patch"            # 수집기 폴더 안 (이미 있는 폴더)


def fetch_bytes(url):
    import requests
    r = requests.get(url, timeout=60)
    if r.status_code != 200:
        raise RuntimeError(f"받기 실패 HTTP {r.status_code}")
    return r.content


def run_update_job(job, say, fetch=None):
    body = job.get("body") or {}
    url, want = str(body.get("url") or ""), str(body.get("sha256") or "").lower()
    if not UPDATE_URL_RE.match(url) or not re.fullmatch(r"[0-9a-f]{64}", want):
        return False, "업데이트 주소·확인값이 맞지 않아 받지 않았습니다", {}
    data = (fetch or fetch_bytes)(url)
    got = hashlib.sha256(data).hexdigest()
    if got != want:
        return False, "받은 파일 확인값이 다릅니다 — 바꾸지 않았습니다 (다시 시도)", {}
    src = data.decode("utf-8")
    compile(src, "g1_v3_link.py", "exec")                 # 문법 오류면 여기서 멈춤 (바꾸지 않음)
    m = re.search(r'LINK_VER = "([^"]+)"', src)
    if not m:
        return False, "웹연결 파일이 아닙니다 — 바꾸지 않았습니다", {}
    new_ver = m.group(1)
    me = os.path.abspath(__file__)
    old = open(me, "rb").read()
    if hashlib.sha256(old).hexdigest() == got:
        return True, f"이미 최신입니다 ({LINK_VER})", {"update": {"same": True}}
    bdir = os.path.join(HERE, UPDATE_BACKUP_DIR)
    if not os.path.isdir(bdir):
        bdir = HERE
    stamp = f"{datetime.datetime.now():%y%m%d_%H%M%S}"
    backup = os.path.join(bdir, f"g1_v3_link_{LINK_VER.split()[0]}_{stamp}.py.bak")
    shutil.copy2(me, backup)
    tmp = me + ".new"
    with open(tmp, "wb") as f:
        f.write(data)
    os.replace(tmp, me)                                    # 같은 파일을 바꿔 씀 (드라이브에 새 파일이 생기지 않음)
    say(f"⬆ 웹연결 {LINK_VER} → {new_ver} (백업: {os.path.basename(backup)})")
    return True, f"{LINK_VER.split()[0]} → {new_ver.split()[0]} 바꿈 · 30초 안에 새 버전으로 다시 켜짐", {"update": {"from": LINK_VER, "to": new_ver, "backup": os.path.basename(backup)}}


def handle(link, job, cfg, say, d=None):
    say(f"▶ 요청 {job['id']} ({job['kind']}) 시작")
    results, count, data = [], 0, {}
    d = d if d is not None else load_link()

    def progress(msg):
        say(f"  … {msg}")
        try:
            link.call("progress", id=job["id"], message=msg)
        except Exception:
            pass
    progress.relay = lambda **kw: link.call("loginShot", id=job["id"], **kw)   # 1.19 원격 로그인 (시트 v11)
    try:
        kind = job["kind"]
        if kind == "register":
            ok, msg, results = run_register_job(job, cfg, say, d)
        elif kind == "login":
            ok, msg, data = run_login_job(job, cfg, say, progress, d)
            if ok and (job.get("body") or {}).get("collectAfter"):
                vs = (job.get("body") or {}).get("vendors") or []
                progress("로그인 완료 — 게시판 수집 중")
                ok2, msg2, count = run_collect_job({"kind": "collect", "body": {"vendors": vs}}, _G().load_cfg(), say)
                msg += f" · 게시판: {msg2}"
                progress("게시판 수집 끝 — 리뷰 수집 중")      # 1.9: [로그인되면 바로 게시판 + 리뷰 수집]
                ok3, msg3, count3 = run_collect_job({"kind": "reviews", "body": {"vendors": vs}}, _G().load_cfg(), say)
                msg += f" · 리뷰: {msg3}"
                count += count3
        elif kind == "settings":
            ok, msg, data = run_settings_job(job, say)
        elif kind == "apiTest":
            ok, msg, data = run_api_test(cfg)
        elif kind == "apiKey":
            ok, msg, data = run_api_key_job(job, cfg, say, d)
        elif kind == "tossKey":                                       # 1.33
            ok, msg, data = run_toss_key_job(job, cfg, say, d)
        elif kind == "ip":
            ip = public_ip(); ok, msg, data = True, f"이 PC 공인 IP: {ip} — 커머스API센터 > 애플리케이션 > API 호출 IP 에 추가", {"ip": ip}
        elif kind == "files":
            ok, msg, data = run_files_job(cfg)
        elif kind == "update":
            ok, msg, data = run_update_job(job, say)
        else:
            ok, msg, count = run_collect_job(job, cfg, say)
    except Exception as e:
        ok, msg = False, f"오류: {e}"
        say(traceback.format_exc())
    link.call("finish", id=job["id"], ok=ok, message=msg, results=results, count=count, data=data)
    say(f"■ 요청 {job['id']} {'완료' if ok else '실패'} — {msg}")
    return bool(ok and (data.get("update") or {}).get("to"))   # True = 새 버전으로 바꿨으니 다시 켜야 함


def run_auto(link, cfg, say, pc):
    """자동 수집 (수집기 창의 [자동 수집 켜기] 대신 — 이 프로그램이 시각에 맞춰 직접)"""
    vendors = [v for v, on in (cfg.get("vendors") or {}).items() if on]
    js = link.call("selfJob", kind="auto", vendors=vendors, pc=pc)
    job = js.get("job") or {}
    say(f"⏰ 자동 수집 시작 ({job.get('id', '')})")
    count = 0
    try:
        fn = _G().run_collect(dict(cfg), say)
        if not fn:
            ok, msg = False, "이미 수집 중이라 건너뜀"
        else:
            dd = json.load(open(fn, encoding="utf-8"))
            count = len(dd.get("rows") or []) + len(dd.get("리뷰") or [])
            bad = [f"{v}: {x.get('상태')}" for v, x in {**(dd.get('업체결과') or {}), **(dd.get('리뷰결과') or {})}.items() if x.get("상태") not in ("ok", "미지원")]
            ok, msg = True, f"{os.path.basename(fn)} · {count}건" + (f" · 확인 필요 {', '.join(bad)}" if bad else "")
    except Exception as e:
        ok, msg = False, f"오류: {e}"
        say(traceback.format_exc())
    link.call("finish", id=job.get("id", ""), ok=ok, message=msg, count=count)
    say(f"■ 자동 수집 {'완료' if ok else '실패'} — {msg}")


# ───────── 처음 설정 상태 (웹 [설정] 탭 안내창의 ✅/⬜ 용) ─────────
STARTUP_VBS = os.path.join(os.environ.get("APPDATA") or "", "Microsoft", "Windows", "Start Menu", "Programs", "Startup", "G1웹연결_백그라운드.vbs")
_SETUP_CACHE = {"at": 0, "info": None, "lnk": None}


def setup_info(cfg, bg=False, d=None, nxt=None):
    """수집기 PC 준비 상태 요약 (비밀값은 보내지 않음 — 있다/없다만). 1분에 한 번만 다시 계산"""
    extra = dict(bg=bool(bg), auto_on=bool(cfg.get("auto_on")), next_auto=(f"{nxt:%m-%d %H:%M}" if nxt else ""),
                 saved_logins=saved_logins(d or {}), pub_key=(rsa_public(_RSA["key"]) if _RSA.get("key") else ""),
                 toss=toss_source(cfg=cfg), toss_note=("" if TOSS_STATE["note"] in ("", "ok", "nokey") else TOSS_STATE["note"])[:200],
                 toss_ok=TOSS_STATE["note"] == "ok",
                 smart_talk=str(SMART_TALK_STATE.get("note") or "")[:120], smart_rooms=int(SMART_TALK_STATE.get("rooms") or 0),
                 smart_at=str(SMART_TALK_STATE.get("at") or ""))
    if _SETUP_CACHE["info"] is not None and time.time() - _SETUP_CACHE["at"] < 60:
        return dict(_SETUP_CACHE["info"], **extra)
    G = _G()
    parts, icon = None, None
    try:
        import g1_setup as SU
        parts = not SU.missing_parts() and SU.has_pw_browser()
        if _SETUP_CACHE["lnk"] is None:
            _SETUP_CACHE["lnk"] = SU.desktop_lnk()
        icon = os.path.exists(_SETUP_CACHE["lnk"])
    except Exception:
        pass
    api = "own" if (cfg.get("ss_client_id") and cfg.get("ss_secret_enc")) else (
        "e1" if os.path.exists(os.path.join(getattr(G, "E1_DIR", ""), "api_common.py")) else "")
    info = dict(
        dir=HERE, out_dir=str(cfg.get("out_dir") or "")[:160], days=int(cfg.get("days") or 0),
        review_days=int(cfg.get("review_days") or 0), zz_slug=str(cfg.get("zz_slug") or "")[:40],
        show_browser=bool(cfg.get("show_browser")), auto_start=str(cfg.get("auto_start") or ""), interval=int(cfg.get("interval") or 0),
        vendors=[v for v, on in (cfg.get("vendors") or {}).items() if on],
        review_vendors=[v for v, on in (cfg.get("review_vendors") or {}).items() if on],
        login_ok=bool(cfg.get("login_ok")), api=api, claude=bool(cfg.get("claude_key")),
        parts=parts, icon=icon, autostart=os.path.exists(STARTUP_VBS), collector=str(G.VER), link=LINK_VER,
    )
    _SETUP_CACHE.update(at=time.time(), info=info)
    return dict(info, **extra)


# ───────── 상태 신호 (트레이 아이콘용) ─────────
def beat_path():
    return os.path.join(_G().BASE, "v3link_beat.json")


def pid_path():
    return os.path.join(_G().BASE, "v3link.pid")


def log_file():
    # 1.24: 메신저 전용 PC(C:\SystemV3)엔 수집기 파일이 없음 → 이 파일 폴더에 기록 (예전엔 여기서 죽어 창 도우미가 안 켜졌음)
    try:
        base = _G().BASE
    except Exception:
        base = HERE
    return os.path.join(base, "v3link_log.txt")


# ───────── 메신저 창 도우미 (1.10, 2026-11-05) ─────────
# 웹 CS 관리 💬 메신저 탭의 슬롯(빈 틀)에 카톡 대화창을 붙여 쓰기 쉽게:
#  · 대화창을 끌어 슬롯 가까이 놓으면 → 슬롯 크기·위치에 딱 맞춰 붙임 (네 모서리 맞추기 필요 없음)
#  · 붙은 창은 '항상 위' — 브라우저를 눌러도 뒤로 숨지 않음 (슬롯 밖으로 끌어내면 풀림)
#  · 웹 [📐 일괄 정렬] → 열린 대화창을 슬롯 1·2·3… 에 같은 크기로 한 번에
# 이 PC 안(127.0.0.1)에서만 받고, System V3 화면(w-works-official.github.io)에서 온 요청만 따름. 카톡 창 위치·크기만 바꿈(내용은 안 봄)
MSN_PORT = 47811
MSN_ORIGINS = ("https://w-works-official.github.io",)
MSN_PROCS = ("kakaotalk",)                                   # 프로그램 이름 앞부분 (1.28: 네이트온은 정리 대상에서 뺌)
MSN_SKIP_TITLES = ("카카오톡", "kakaotalk", "네이트온", "nateon")   # 친구 목록(본 창)은 붙이지 않음
MSN_SNAP_PX = 90          # 창 왼쪽 위 모서리가 슬롯 왼쪽 위에서 이만큼(px) 안이면 붙임 (창 가운데가 슬롯 안이어도 붙임)
MSN_TICK = 0.15


def msn_origin_ok(origin):
    o = str(origin or "")
    return o in MSN_ORIGINS or re.match(r"^http://(127\.0\.0\.1|localhost)(:\d+)?$", o) is not None


def msn_is_messenger(exe, title):
    """메신저 대화창인가 (카톡·네이트온, 본 창·제목 없는 창 제외)"""
    t = str(title or "").strip()
    e = str(exe or "").lower()
    return e.endswith(".exe") and e.startswith(MSN_PROCS) and bool(t) and t.lower() not in MSN_SKIP_TITLES


def msn_is_chat(classes):
    """1.28: 카톡 대화창인가 — 메시지 입력칸(RICHEDIT…)이 있는 창만. 사진 보기 창·이미지 전송 창 등은 입력칸이 없어 빠짐"""
    return any(str(c or "").lower().startswith("richedit") for c in (classes or ()))


MSN_SLOTS_MAX = 30
MSN_GROUPS = ("reply", "vendor")


def msn_clean_slots(raw):
    """웹이 보낸 슬롯 화면 좌표(물리 px) → [(x, y, w, h)] (이상한 값은 버림, 최대 30칸)"""
    out = []
    for s in (raw if isinstance(raw, list) else [])[:MSN_SLOTS_MAX]:
        try:
            x, y, w, h = (int(round(float(s[k]))) for k in ("x", "y", "w", "h"))
        except Exception:
            continue
        if 120 <= w <= 5000 and 120 <= h <= 5000 and -30000 < x < 30000 and -30000 < y < 30000:
            out.append((x, y, w, h))
    return out


def msn_clean_names(raw):
    return [str(x or "").strip()[:40] for x in (raw if isinstance(raw, list) else [])[:MSN_SLOTS_MAX]]


def msn_clean_texts(raw):
    """1.30 리포트 글: 문자열 5개까지 · 하나에 4000자까지 · 빈 글 뺌"""
    out = []
    for t in raw if isinstance(raw, list) else []:
        t = str(t or "").replace("\r\n", "\n").strip()
        if t:
            out.append(t[:4000])
    return out[:5]


def msn_norm_name(s):
    """메모·업체 이름 비교용: 앞 '0-' · 끝 '[ 1 ]' · 띄어쓰기 빼고 소문자"""
    s = re.sub(r"\[\s*\d+\s*\]\s*$", "", str(s or "").strip())
    s = re.sub(r"^\d+\s*-\s*", "", s)
    return re.sub(r"\s+", "", s).lower()


def msn_karat(s):
    """1.36 '14K · 18K · 10K' 표시 — 아트피어스 ↔ 아트피어스14K 를 서로 다른 업체로 봄"""
    m = re.search(r"(?:10|14|18)k", str(s or "").lower())
    return m.group(0) if m else ""


def msn_name_slot(title, names, skip=()):
    """창 제목에 메모 이름이 들어 있는 슬롯 번호 (긴 이름 먼저 — '아트'보다 '아트피어스'). 없으면 None
    1.36: 14K 가 붙은 창은 14K 메모 칸에만, 14K 없는 창은 14K 메모 칸에 안 붙임"""
    t = re.sub(r"\s+", "", str(title or "")).lower()
    tk = msn_karat(t)
    best = None
    for i, n in enumerate(names or []):
        k = msn_norm_name(n)
        if len(k) >= 2 and i not in skip and k in t and msn_karat(k) == tk and (best is None or len(k) > best[1]):
            best = (i, len(k))
    return best[0] if best else None


def msn_snap_target(rect, slots, snap=MSN_SNAP_PX):
    """창(보이는 테두리 l,t,r,b)이 가까이 온 슬롯 번호 — 왼쪽 위 모서리가 snap px 안이거나 창 가운데가 슬롯 안. 없으면 None"""
    l, t, r, b = rect
    cx, cy = (l + r) / 2, (t + b) / 2
    best, bd = None, None
    for i, (x, y, w, h) in enumerate(slots):
        d = max(abs(l - x), abs(t - y))
        if d <= snap or (x <= cx <= x + w and y <= cy <= y + h):
            if bd is None or d < bd:
                best, bd = i, d
    return best


def msn_follow(before, after, popup):
    """1.22: 대화창이 before → after 로 움직였을 때 딸린 창(popup)의 새 왼쪽 위 (같은 만큼) — 안 움직였으면 None"""
    dx, dy = after[0] - before[0], after[1] - before[1]
    if not dx and not dy:
        return None
    return popup[0] + dx, popup[1] + dy


def msn_outer_rect(slot, margins):
    """보이는 테두리가 슬롯에 딱 맞도록 창 바깥 크기 계산 (margins = 보이지 않는 테두리 왼·위·오·아래)"""
    x, y, w, h = slot
    ml, mt, mr, mb = margins
    return (x - ml, y - mt, w + ml + mr, h + mt + mb)


def msn_png(w, h, bgra, stride=None):
    """BGRA(위→아래) 픽셀 → PNG (추가 설치 없이, zlib 만)"""
    import zlib, struct
    stride = stride or w * 4
    raw = bytearray()
    for y in range(h):
        row = bgra[y * stride:y * stride + w * 4]
        rgb = bytearray(w * 3)
        rgb[0::3], rgb[1::3], rgb[2::3] = row[2::4], row[1::4], row[0::4]
        raw.append(0)
        raw += rgb

    def chunk(t, d):
        return struct.pack(">I", len(d)) + t + d + struct.pack(">I", zlib.crc32(t + d) & 0xFFFFFFFF)
    return (b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", w, h, 8, 2, 0, 0, 0))
            + chunk(b"IDAT", zlib.compress(bytes(raw), 6)) + chunk(b"IEND", b""))


class MsnHelper:
    """창 붙이기 판단 (Windows 호출은 api 가 함 — 시험에서는 가짜 api)"""

    def __init__(self, api, say=print):
        self.api, self.say = api, say
        self.slots, self.managed, self.last, self.moving = [], {}, {}, set()
        self.lock = threading.Lock()
        self.seen = 0.0
        self.group, self.names, self.parked = "reply", [], {}   # 1.15: 슬롯 묶음(메신저 답변·거래처) · 메모 이름 · 내려둔 창

    def _switch(self, group):
        """다른 탭(슬롯 묶음)으로: 지금 붙은 창은 내려두고(최소화) 기억 → 그 탭에 붙어 있던 창은 다시 띄움"""
        parked = {}
        for h, i in list(self.managed.items()):
            self._release(h)
            try:
                self.api.hide(h)
            except Exception:
                pass
            parked[h] = i
        self.parked[self.group] = parked
        self.managed, self.last, self.moving = {}, {}, set()
        self.group = group
        back = {}
        for h, i in (self.parked.pop(group, {}) or {}).items():
            try:
                if self.api.alive(h):
                    self.api.show(h)
                    back[h] = i
            except Exception:
                pass
        return back

    def status(self):
        with self.lock:
            try:
                wins = len(self.api.windows())
            except Exception:
                wins = -1
            return {"ok": True, "ver": LINK_VER, "slots": len(self.slots), "windows": wins, "managed": len(self.managed), "used": sorted(set(self.managed.values())), "group": self.group}

    def _place(self, h, i):
        for other, j in list(self.managed.items()):
            if j == i and other != h:              # 같은 슬롯에 있던 창은 '항상 위'만 풀고 그대로 둠
                self._release(other)
        self.api.place(h, self.slots[i])
        self.managed[h] = i
        for kept in self.parked.values():          # 1.15: 한 창은 한 탭(슬롯 묶음)에만
            kept.pop(h, None)
        self.last.pop(h, None)                     # 실제 자리는 다음 확인 때 다시 기억 (창 최소 크기 때문에 슬롯과 조금 달라도 계속 다시 붙이지 않게)
        self.moving.discard(h)

    def _release(self, h):
        try:
            self.api.topmost(h, False)
        except Exception:
            pass
        self.managed.pop(h, None)

    def tick(self):
        with self.lock:
            wins = self.api.windows()
            alive = {h for h, _, _ in wins}
            for h in list(self.managed):
                if h not in alive:
                    self._release(h)                # 1.28: 대화창이 아닌 창(사진 보기 등)은 '항상 위'를 풀고 놓아 줌
            for h in list(self.last):
                if h not in alive:
                    self.last.pop(h, None)
                    self.moving.discard(h)
            down = self.api.mouse_down()
            for h, title, rect in wins:
                prev = self.last.get(h)
                self.last[h] = rect
                if prev is not None and prev != rect:
                    self.moving.add(h)
                if down or h not in self.moving:
                    continue
                self.moving.discard(h)              # 끌기가 끝남 (마우스 뗌)
                if not self.slots:
                    continue
                i = msn_snap_target(rect, self.slots)
                if i is None:
                    if h in self.managed:
                        self._release(h)
                        self.say(f"💬 '{title}' 슬롯에서 뗌 (항상 위 풀림)")
                    continue
                self._place(h, i)
                self.say(f"💬 '{title}' → 슬롯 {i + 1} 에 붙임")

    def set_slots(self, slots, group="reply", names=None):
        with self.lock:
            self.seen = time.time()
            group = group if group in MSN_GROUPS else "reply"
            if names is not None:
                self.names = list(names)
            if group != self.group:
                back = self._switch(group)
                self.slots = slots
                for h, i in back.items():
                    if i < len(slots):
                        self.api.place(h, slots[i])
                        self.managed[h] = i
                    else:
                        self._release(h)
            elif slots != self.slots:
                self.slots = slots
                for h, i in list(self.managed.items()):  # 브라우저를 옮기거나 크기를 바꾸면 붙은 창도 따라감
                    if i < len(slots):
                        self.api.place(h, slots[i])
                        self.last.pop(h, None)
                        self.moving.discard(h)
                    else:
                        self._release(h)
            return {"ok": True, "slots": len(self.slots), "managed": len(self.managed), "used": sorted(set(self.managed.values())), "group": self.group}

    def arrange(self):
        """열린 대화창을 슬롯에 차례로 (이미 붙은 창은 그 자리, 나머지는 위에 있는 창부터 빈 슬롯에)"""
        with self.lock:
            if not self.slots:
                return {"ok": False, "error": "슬롯 위치를 아직 못 받음 — 메신저 탭을 연 채로 몇 초 뒤 다시"}
            wins = self.api.windows()
            n = len(self.slots)
            names = (self.names + [""] * n)[:n]
            used = set(self.managed.values())
            placed, named, rest = 0, 0, []
            for h, title, rect in wins:
                if h in self.managed:
                    self._place(h, self.managed[h])
                    placed += 1
                    continue
                i = msn_name_slot(title, names, skip=used)   # 1.15: 창 제목 ↔ 슬롯 메모 이름
                if i is not None:
                    self._place(h, i); used.add(i)
                    placed += 1; named += 1
                else:
                    rest.append(h)
            if self.group == "vendor":                  # 1.16: 거래처는 메모 이름이 맞는 창만
                rest = []
            free = [i for i in range(n) if i not in used and (not msn_norm_name(names[i]) or self.group == "reply")]
            free.sort(key=lambda i: bool(msn_norm_name(names[i])))   # 메모 없는 슬롯 먼저
            for h in rest:
                if not free:
                    break
                self._place(h, free.pop(0))
                placed += 1
            return {"ok": True, "placed": placed, "named": named, "windows": len(wins), "slots": n, "group": self.group}

    def _slot_hits(self, i, names):
        """슬롯 i 메모 이름에 맞는 열린 대화창 [(hwnd, 제목)] (더 긴 메모가 맞는 창은 그 슬롯 몫)"""
        return [(h, t) for h, t, _ in self.api.windows() if msn_name_slot(t, names) == i]

    def open_named(self, search=True, wait=1.2, sleep=time.sleep):
        """1.20 거래처: 슬롯 메모(업체명)마다 대화창 찾기 → 없으면 카톡 검색으로 열기. 업체별 결과 {슬롯: {state, title|titles}}
           state = ok(이름 같음) · similar(이름에 업체명이 들어간 다른 이름) · dup(여러 개) · missing(못 찾음) · nokakao(카톡 본 창 없음)"""
        with self.lock:
            n = len(self.slots)
            names = (self.names + [""] * n)[:n]
        out, nokakao = {}, False
        for i, name in enumerate(names):
            k = msn_norm_name(name)
            if len(k) < 2:
                continue
            hits = self._slot_hits(i, names)
            if not hits and search and not nokakao:
                opened = self.api.open_chat(name) if hasattr(self.api, "open_chat") else None
                if opened is None:
                    nokakao = True
                else:
                    sleep(wait)
                    hits = self._slot_hits(i, names)
            if hits and len(hits) > 1:
                out[i] = {"state": "dup", "titles": [t for _, t in hits][:4]}
            elif hits:
                t = hits[0][1]
                out[i] = {"state": "ok" if msn_norm_name(t) == k else "similar", "title": t}
            else:
                out[i] = {"state": "nokakao" if nokakao else "missing"}
        return out

    def reset(self):
        """1.21 일괄 비우기: 이 탭 슬롯에 붙은 대화창(+ 딸린 이미지 전송 창)을 닫고 잊음"""
        with self.lock:
            hs = list(self.managed)
            self.managed.clear()
        closed = 0
        for h in hs:
            try:
                self.api.close(h)
                closed += 1
            except Exception:
                pass
        return {"ok": True, "closed": closed}

    def confirm(self, i):
        """슬롯 i 대화창에 떠 있는 [사진 보내기] 미리보기 창에서 Enter (= 전송)"""
        with self.lock:
            h = next((h for h, j in self.managed.items() if j == i), None)
        if h is None:
            return {"ok": False, "error": f"슬롯 {i + 1} 에 붙은 대화창이 없음"}
        popup = self.api.confirm(h)
        return {"ok": True, "slot": i, "popup": bool(popup)}

    def send(self, i, enter=True):
        """슬롯 i 에 붙은 창에 붙여넣기 + Enter"""
        with self.lock:
            h = next((h for h, j in self.managed.items() if j == i), None)
        if h is None:
            return {"ok": False, "error": f"슬롯 {i + 1} 에 붙은 대화창이 없음 — 창을 슬롯에 끌어다 놓거나 [📐 일괄 정렬]"}
        self.api.send(h, enter)
        return {"ok": True, "slot": i}

    def send_texts(self, room, texts, sleep=time.sleep):
        """1.30 오늘 CS 리포트: 이름이 똑같은 카톡 대화창에 글을 하나씩 붙여넣기 + Enter (없으면 카톡 검색으로 열기)"""
        k = msn_norm_name(room)
        texts = msn_clean_texts(texts)
        if len(k) < 2:
            return {"ok": False, "error": "받는 카톡방 이름을 ⚙ 설정에 적어 주세요 (2글자 이상)"}
        if not texts:
            return {"ok": False, "error": "보낼 글이 없습니다"}
        hits = lambda: [(h, t) for h, t, _ in self.api.windows() if msn_norm_name(t) == k]
        found, opened = hits(), False
        if not found:
            if not hasattr(self.api, "open_chat") or self.api.open_chat(room) is None:
                return {"ok": False, "error": "카톡 PC 본 창(친구·채팅 목록)이 안 보입니다 — 카톡을 켜 두고 다시 눌러 주세요"}
            opened = True
            for _ in range(10):
                sleep(0.4)
                found = hits()
                if found:
                    break
        if not found:
            return {"ok": False, "error": f"'{room}' 대화방을 못 찾았습니다 — 카톡 대화방 이름이 설정과 똑같은지 확인해 주세요"}
        if len(found) > 1:
            return {"ok": False, "error": f"'{room}' 이름의 대화창이 {len(found)}개 열려 있어 보내지 않았습니다 — 하나만 남기고 닫아 주세요"}
        h, title = found[0]
        sent = 0
        for t in texts:
            self.api.set_clip_text(t)
            sleep(0.15)
            try:                                       # 1.35 입력칸에 남아 있던 글(예: 'ㄱ로')을 지우고 붙여넣기 — 리포트 앞에 엉뚱한 글자가 붙던 것
                self.api.send(h, True, clear=True)
            except TypeError:
                self.api.send(h, True)
            sent += 1
            sleep(0.9)
        self.say(f"📊 오늘 CS 리포트 {sent}건 → 카톡 '{title}'")
        return {"ok": True, "sent": sent, "title": title, "opened": opened}

    def capture(self, i):
        """슬롯 i 에 붙은 대화창 그림 (PNG base64) — 웹이 AI 추천에 씀. 이 PC 안에서만 주고받음"""
        with self.lock:
            h = next((h for h, j in self.managed.items() if j == i), None)
        if h is None:
            return {"ok": False, "error": f"슬롯 {i + 1} 에 붙은 대화창이 없음"}
        w, hh, png = self.api.capture(h)
        return {"ok": True, "mime": "image/png", "data": base64.b64encode(png).decode("ascii"), "w": w, "h": hh}

    def scan(self):
        try:
            return {"ok": True, "windows": self.api.scan()}
        except Exception as e:
            return {"ok": False, "error": f"{e}"[:200]}

    def release_all(self):
        with self.lock:
            n = len(self.managed)
            for h in list(self.managed):
                self._release(h)
            return {"ok": True, "released": n}


class MsnWin:
    """Windows 창 다루기 (ctypes, 추가 설치 없음)"""

    def __init__(self):
        import ctypes
        from ctypes import wintypes as W
        self.c, self.W = ctypes, W
        self.u = ctypes.WinDLL("user32", use_last_error=True)
        self.k = ctypes.WinDLL("kernel32", use_last_error=True)
        try:
            self.dwm = ctypes.WinDLL("dwmapi")
        except Exception:
            self.dwm = None
        try:                                        # 화면 배율(125%·150%)에서도 실제 픽셀로
            self.u.SetProcessDpiAwarenessContext(ctypes.c_void_p(-4))
        except Exception:
            try:
                self.u.SetProcessDPIAware()
            except Exception:
                pass
        H = W.HWND
        self.u.EnumWindows.argtypes = [ctypes.WINFUNCTYPE(W.BOOL, H, W.LPARAM), W.LPARAM]
        for name, args, res in (("IsWindowVisible", [H], W.BOOL), ("IsIconic", [H], W.BOOL), ("IsZoomed", [H], W.BOOL),
                                ("GetWindowTextLengthW", [H], ctypes.c_int), ("GetWindowTextW", [H, W.LPWSTR, ctypes.c_int], ctypes.c_int),
                                ("GetWindowRect", [H, ctypes.POINTER(W.RECT)], W.BOOL), ("GetWindowThreadProcessId", [H, ctypes.POINTER(W.DWORD)], W.DWORD),
                                ("GetWindowLongW", [H, ctypes.c_int], ctypes.c_long), ("ShowWindow", [H, ctypes.c_int], W.BOOL),
                                ("SetWindowPos", [H, H, ctypes.c_int, ctypes.c_int, ctypes.c_int, ctypes.c_int, W.UINT], W.BOOL),
                                ("GetAsyncKeyState", [ctypes.c_int], ctypes.c_short), ("GetForegroundWindow", [], H),
                                ("SetForegroundWindow", [H], W.BOOL), ("keybd_event", [ctypes.c_ubyte, ctypes.c_ubyte, W.DWORD, ctypes.c_void_p], None),
                                ("IsWindow", [H], W.BOOL)):
            f = getattr(self.u, name)
            f.argtypes, f.restype = args, res
        self.k.OpenProcess.argtypes, self.k.OpenProcess.restype = [W.DWORD, W.BOOL, W.DWORD], W.HANDLE
        self.k.QueryFullProcessImageNameW.argtypes = [W.HANDLE, W.DWORD, W.LPWSTR, ctypes.POINTER(W.DWORD)]
        self.k.CloseHandle.argtypes = [W.HANDLE]
        self._exe = {}

    def _exe_of(self, hwnd):
        pid = self.W.DWORD()
        self.u.GetWindowThreadProcessId(hwnd, self.c.byref(pid))
        p = pid.value
        if p in self._exe:
            return self._exe[p]
        name = ""
        h = self.k.OpenProcess(0x1000, False, p)       # PROCESS_QUERY_LIMITED_INFORMATION
        if h:
            try:
                buf = self.c.create_unicode_buffer(600)
                n = self.W.DWORD(600)
                if self.k.QueryFullProcessImageNameW(h, 0, buf, self.c.byref(n)):
                    name = os.path.basename(buf.value).lower()
            finally:
                self.k.CloseHandle(h)
        if len(self._exe) > 300:
            self._exe.clear()
        self._exe[p] = name
        return name

    def _rect(self, hwnd):
        r = self.W.RECT()
        self.u.GetWindowRect(hwnd, self.c.byref(r))
        return (r.left, r.top, r.right, r.bottom)

    def _visible(self, hwnd):
        """보이는 테두리 (Windows 10·11 창은 바깥에 보이지 않는 테두리가 있음)"""
        if self.dwm:
            r = self.W.RECT()
            if self.dwm.DwmGetWindowAttribute(hwnd, 9, self.c.byref(r), self.c.sizeof(r)) == 0:   # DWMWA_EXTENDED_FRAME_BOUNDS
                return (r.left, r.top, r.right, r.bottom)
        return self._rect(hwnd)

    def windows(self):
        """보이는 메신저 대화창 [(hwnd, 제목, 보이는 테두리)] — 위에 있는 창부터"""
        out = []

        def cb(hwnd, _):
            try:
                if not self.u.IsWindowVisible(hwnd) or self.u.IsIconic(hwnd):
                    return True
                n = self.u.GetWindowTextLengthW(hwnd)
                buf = self.c.create_unicode_buffer(n + 1)
                self.u.GetWindowTextW(hwnd, buf, n + 1)
                title = buf.value.strip()
                if not title or title.lower() in MSN_SKIP_TITLES:
                    return True
                exe = self._exe_of(hwnd)
                if not msn_is_messenger(exe, title):
                    return True
                if exe.startswith("kakaotalk") and self.u.GetWindowLongW(hwnd, -20) & 0x80:   # 카톡 도구 창(WS_EX_TOOLWINDOW) 제외
                    return True
                l, t, r, b = self._visible(hwnd)
                if r - l < 200 or b - t < 200:      # 알림 팝업 같은 작은 창 제외
                    return True
                if not self._is_chat(hwnd):         # 1.28: 사진 보기 창 등 입력칸 없는 창 제외
                    return True
                out.append((int(hwnd), title, (l, t, r, b)))
            except Exception:
                pass
            return True
        self.u.EnumWindows(self.c.WINFUNCTYPE(self.W.BOOL, self.W.HWND, self.W.LPARAM)(cb), 0)
        return out

    def mouse_down(self):
        return bool(self.u.GetAsyncKeyState(0x01) & 0x8000)

    def _child_classes(self, hwnd, limit=400):
        """창 안 모든 하위 창의 클래스 이름"""
        c, W = self.c, self.W
        if not hasattr(self, "_ecw"):
            self.u.EnumChildWindows.argtypes = [W.HWND, c.WINFUNCTYPE(W.BOOL, W.HWND, W.LPARAM), W.LPARAM]
            self.u.GetClassNameW.argtypes, self.u.GetClassNameW.restype = [W.HWND, W.LPWSTR, c.c_int], c.c_int
            self._ecw = True
        out = []

        def cb(h, _):
            buf = c.create_unicode_buffer(128)
            self.u.GetClassNameW(h, buf, 128)
            out.append(buf.value)
            return len(out) < limit
        self.u.EnumChildWindows(hwnd, c.WINFUNCTYPE(W.BOOL, W.HWND, W.LPARAM)(cb), 0)
        return out

    def _is_chat(self, hwnd):
        """1.28: 메시지 입력칸이 있는 대화창인가 (창마다 한 번 보고 기억)"""
        if not hasattr(self, "_chat"):
            self._chat = {}
        k = int(hwnd)
        if k not in self._chat:
            if len(self._chat) > 500:
                self._chat.clear()
            try:
                self._chat[k] = msn_is_chat(self._child_classes(hwnd))
            except Exception:
                self._chat[k] = False
        return self._chat[k]

    def scan(self):
        """진단: 보이는 창 중 카톡·네이트온 프로그램 창 목록 (이 PC 화면에만 보여 줌)"""
        out = []

        def cb(hwnd, _):
            try:
                if not self.u.IsWindowVisible(hwnd):
                    return True
                exe = self._exe_of(hwnd)
                if "kakao" not in exe and "nate" not in exe:
                    return True
                n = self.u.GetWindowTextLengthW(hwnd)
                buf = self.c.create_unicode_buffer(n + 1)
                self.u.GetWindowTextW(hwnd, buf, n + 1)
                l, t, r, b = self._visible(hwnd)
                out.append({"exe": exe, "title": buf.value.strip()[:40], "w": r - l, "h": b - t,
                            "tool": bool(self.u.GetWindowLongW(hwnd, -20) & 0x80), "min": bool(self.u.IsIconic(hwnd)),
                            "ok": msn_is_messenger(exe, buf.value) and r - l >= 200 and b - t >= 200 and self._is_chat(hwnd)})
            except Exception:
                pass
            return len(out) < 30
        self.u.EnumWindows(self.c.WINFUNCTYPE(self.W.BOOL, self.W.HWND, self.W.LPARAM)(cb), 0)
        return out

    def _key(self, vk, up=False):
        self.u.keybd_event(vk, 0, 2 if up else 0, 0)

    def _activate(self, hwnd):
        """다른 창을 앞으로 (Windows 가 막는 경우를 피하려고 Alt 를 한 번 눌렀다 뗌)"""
        if not hwnd:
            return False
        if self.u.IsIconic(hwnd):
            self.u.ShowWindow(hwnd, 9)
        self._key(0x12); self._key(0x12, True)
        return bool(self.u.SetForegroundWindow(hwnd))

    def capture(self, hwnd):
        """대화창이 보이는 자리를 화면에서 그대로 복사 (붙은 창은 항상 위라 가려지지 않음) → (가로, 세로, PNG)"""
        c, W = self.c, self.W
        g = c.WinDLL("gdi32")
        P = c.c_void_p
        for name, args, res in (("CreateCompatibleDC", [P], P), ("CreateCompatibleBitmap", [P, c.c_int, c.c_int], P), ("SelectObject", [P, P], P),
                                ("BitBlt", [P, c.c_int, c.c_int, c.c_int, c.c_int, P, c.c_int, c.c_int, W.DWORD], W.BOOL),
                                ("GetDIBits", [P, P, W.UINT, W.UINT, P, P, W.UINT], c.c_int), ("DeleteObject", [P], W.BOOL), ("DeleteDC", [P], W.BOOL)):
            f = getattr(g, name)
            f.argtypes, f.restype = args, res
        self.u.GetDC.argtypes, self.u.GetDC.restype = [P], P
        self.u.ReleaseDC.argtypes, self.u.ReleaseDC.restype = [P, P], c.c_int
        l, t, r, b = self._visible(hwnd)
        w, h = max(1, min(r - l, 2400)), max(1, min(b - t, 2400))
        sdc = self.u.GetDC(None)
        mdc = g.CreateCompatibleDC(sdc)
        bmp = g.CreateCompatibleBitmap(sdc, w, h)
        old = g.SelectObject(mdc, bmp)
        try:
            g.BitBlt(mdc, 0, 0, w, h, sdc, l, t, 0x00CC0020)   # SRCCOPY

            class BIH(c.Structure):
                _fields_ = [("biSize", W.DWORD), ("biWidth", c.c_long), ("biHeight", c.c_long), ("biPlanes", W.WORD), ("biBitCount", W.WORD),
                            ("biCompression", W.DWORD), ("biSizeImage", W.DWORD), ("biXPelsPerMeter", c.c_long), ("biYPelsPerMeter", c.c_long),
                            ("biClrUsed", W.DWORD), ("biClrImportant", W.DWORD)]
            bi = BIH(c.sizeof(BIH), w, -h, 1, 32, 0, 0, 0, 0, 0, 0)
            buf = c.create_string_buffer(w * h * 4)
            g.SelectObject(mdc, old)
            g.GetDIBits(mdc, bmp, 0, h, buf, c.byref(bi), 0)
        finally:
            g.DeleteObject(bmp)
            g.DeleteDC(mdc)
            self.u.ReleaseDC(None, sdc)
        return w, h, msn_png(w, h, buf.raw)

    def _pid(self, hwnd):
        pid = self.W.DWORD()
        self.u.GetWindowThreadProcessId(hwnd, self.c.byref(pid))
        return pid.value

    def _proc_windows(self, pid):
        """그 프로그램(pid)의 보이는 창들"""
        out = []

        def cb(h, _):
            try:
                if self.u.IsWindowVisible(h) and self._pid(h) == pid:
                    out.append(int(h))
            except Exception:
                pass
            return True
        self.u.EnumWindows(self.c.WINFUNCTYPE(self.W.BOOL, self.W.HWND, self.W.LPARAM)(cb), 0)
        return out

    def popups(self, hwnd):
        """1.23: 대화창의 전송·미리보기 창 — 딸린 창(GW_ENABLEDPOPUP·GW_OWNER) + 붙여넣기 직후 새로 뜬 것으로 기억한 창"""
        if not hasattr(self, "_fw"):
            self._kakao_search_edit()
        found = []
        try:
            p = self.u.GetWindow(hwnd, 6)
            if p and int(p) != int(hwnd) and self.u.IsWindowVisible(p):
                found.append(int(p))
        except Exception:
            pass
        for h in getattr(self, "_paste_popups", {}).get(int(hwnd), []):
            try:
                if h not in found and self.u.IsWindow(h) and self.u.IsWindowVisible(h):
                    found.append(h)
            except Exception:
                pass
        return found

    def send(self, hwnd, enter=True, clear=False):
        """메신저 창에 붙여넣기(Ctrl+V) + Enter → 원래 앞에 있던 창(System V3)으로 커서 되돌림. 클립보드는 웹이 미리 넣어 둠
           1.23: Enter 없이 붙여넣기(그림)면 새로 뜬 카톡 창(클립보드 이미지 전송)을 이 대화창 것으로 기억"""
        prev = self.u.GetForegroundWindow()
        pid = self._pid(hwnd) if not enter else 0
        before = set(self._proc_windows(pid)) if pid else set()
        self._activate(hwnd)
        time.sleep(0.18)
        if clear:                                        # 1.35 리포트: 입력칸 비우기 (전체 선택 → 지움 · Esc 는 카톡 창이 닫혀서 쓰지 않음)
            self._key(0x11); self._key(0x41); self._key(0x41, True); self._key(0x11, True)   # Ctrl+A
            self._key(0x2E); self._key(0x2E, True)       # Delete
            time.sleep(0.08)
        self._key(0x11); self._key(0x56); self._key(0x56, True); self._key(0x11, True)   # Ctrl+V
        time.sleep(0.12)
        if enter:
            self._key(0x0D); self._key(0x0D, True)
            time.sleep(0.15)
        else:
            new = []
            for _ in range(10):                          # 전송 창이 뜰 때까지 최대 1.5초
                time.sleep(0.15)
                new = [h for h in self._proc_windows(pid) if h not in before and h != int(hwnd)]
                if new:
                    break
            if new:
                if not hasattr(self, "_paste_popups"):
                    self._paste_popups = {}
                self._paste_popups[int(hwnd)] = new[:2]
        if prev and prev != hwnd:
            self._activate(prev)
        return True

    def set_clip_text(self, text):
        """1.30 클립보드에 글 넣기 (CF_UNICODETEXT) — 리포트 보내기용"""
        c, W, u, k = self.c, self.W, self.u, self.k
        if not hasattr(self, "_clip"):
            u.OpenClipboard.argtypes, u.OpenClipboard.restype = [W.HWND], W.BOOL
            u.EmptyClipboard.argtypes, u.EmptyClipboard.restype = [], W.BOOL
            u.CloseClipboard.argtypes, u.CloseClipboard.restype = [], W.BOOL
            u.SetClipboardData.argtypes, u.SetClipboardData.restype = [W.UINT, W.HANDLE], W.HANDLE
            k.GlobalAlloc.argtypes, k.GlobalAlloc.restype = [W.UINT, c.c_size_t], W.HGLOBAL
            k.GlobalLock.argtypes, k.GlobalLock.restype = [W.HGLOBAL], c.c_void_p
            k.GlobalUnlock.argtypes, k.GlobalUnlock.restype = [W.HGLOBAL], W.BOOL
            k.GlobalFree.argtypes, k.GlobalFree.restype = [W.HGLOBAL], W.HGLOBAL
            self._clip = True
        data = (str(text).replace("\r\n", "\n").replace("\n", "\r\n") + "\0").encode("utf-16-le")
        for _ in range(20):
            if u.OpenClipboard(None):
                break
            time.sleep(0.05)
        else:
            raise RuntimeError("클립보드를 열지 못했습니다 (다른 프로그램이 쓰는 중)")
        try:
            u.EmptyClipboard()
            mem = k.GlobalAlloc(0x0002, len(data))
            ptr = k.GlobalLock(mem)
            c.memmove(ptr, data, len(data))
            k.GlobalUnlock(mem)
            if not u.SetClipboardData(13, mem):
                k.GlobalFree(mem)
                raise RuntimeError("클립보드에 글을 넣지 못했습니다")
        finally:
            u.CloseClipboard()
        return True

    def _kakao_search_edit(self):
        """카톡 PC 본 창(친구·채팅 목록)의 검색칸 — 채팅 목록 쪽 먼저. 없으면 None"""
        c, W = self.c, self.W
        if not hasattr(self, "_fw"):
            self.u.FindWindowW.argtypes, self.u.FindWindowW.restype = [W.LPCWSTR, W.LPCWSTR], W.HWND
            self.u.FindWindowExW.argtypes, self.u.FindWindowExW.restype = [W.HWND, W.HWND, W.LPCWSTR, W.LPCWSTR], W.HWND
            self.u.SendMessageW.argtypes, self.u.SendMessageW.restype = [W.HWND, W.UINT, W.WPARAM, c.c_void_p], c.c_ssize_t
            self.u.PostMessageW.argtypes, self.u.PostMessageW.restype = [W.HWND, W.UINT, W.WPARAM, W.LPARAM], W.BOOL
            self.u.GetWindow.argtypes, self.u.GetWindow.restype = [W.HWND, W.UINT], W.HWND
            self._fw = True
        main = self.u.FindWindowW(None, "카카오톡")
        if not main:
            return None
        child = self.u.FindWindowExW(main, None, "EVA_ChildWindow", None)
        if not child:
            return None
        first = self.u.FindWindowExW(child, None, "EVA_Window", None)
        second = self.u.FindWindowExW(child, first, "EVA_Window", None) if first else None
        for w in (second, first):
            if w:
                e = self.u.FindWindowExW(w, None, "Edit", None)
                if e:
                    return e
        return None

    def open_chat(self, name):
        """카톡 검색칸에 이름을 넣고 Enter → 맨 위 대화방이 열림. 카톡 본 창이 없으면 None"""
        e = self._kakao_search_edit()
        if not e:
            return None
        buf = self.c.create_unicode_buffer(str(name))
        self.u.SendMessageW(e, 0x000C, 0, self.c.cast(buf, self.c.c_void_p))       # WM_SETTEXT
        time.sleep(0.7)
        self.u.PostMessageW(e, 0x0100, 0x0D, 0)                                      # WM_KEYDOWN Enter
        self.u.PostMessageW(e, 0x0101, 0x0D, 0)
        time.sleep(0.5)
        empty = self.c.create_unicode_buffer("")
        self.u.SendMessageW(e, 0x000C, 0, self.c.cast(empty, self.c.c_void_p))     # 검색칸 비우기 (목록 원래대로)
        return True

    def close(self, hwnd):
        """대화창 닫기 (딸린 이미지 전송 창 먼저) — 창만 닫음, 카톡방은 그대로"""
        if not hasattr(self, "_fw"):
            self._kakao_search_edit()
        for popup in self.popups(hwnd):
            self.u.PostMessageW(popup, 0x0010, 0, 0)                                 # WM_CLOSE
            time.sleep(0.2)
        getattr(self, "_paste_popups", {}).pop(int(hwnd), None)
        self.topmost(hwnd, False)
        self.u.PostMessageW(hwnd, 0x0010, 0, 0)
        return True

    def confirm(self, hwnd):
        """대화창에 딸린 미리보기 창(사진 보내기)을 앞으로 → Enter → 원래 창으로. 미리보기 창이 없으면 False(아무것도 안 누름)"""
        if not hasattr(self, "_fw"):
            self._kakao_search_edit()
        pops = self.popups(hwnd)
        if not pops:
            return False
        popup = pops[0]
        prev = self.u.GetForegroundWindow()
        self._activate(popup)
        time.sleep(0.2)
        self._key(0x0D); self._key(0x0D, True)
        time.sleep(0.3)
        getattr(self, "_paste_popups", {}).pop(int(hwnd), None)
        if prev and prev != popup:
            self._activate(prev)
        return True

    def place(self, hwnd, slot):
        if self.u.IsZoomed(hwnd) or self.u.IsIconic(hwnd):
            self.u.ShowWindow(hwnd, 9)                  # SW_RESTORE
        o, v = self._rect(hwnd), self._visible(hwnd)
        margins = (v[0] - o[0], v[1] - o[1], o[2] - v[2], o[3] - v[3])
        x, y, w, h = msn_outer_rect(slot, margins)
        try:                                            # 1.22·1.23: 딸린 [이미지 전송] 창들
            pops = self.popups(hwnd)
        except Exception:
            pops = []
        self.u.SetWindowPos(hwnd, -1, x, y, w, h, 0x0010 | 0x0040)   # HWND_TOPMOST, SWP_NOACTIVATE | SWP_SHOWWINDOW
        for popup in pops:
            try:
                to = msn_follow(o, self._rect(hwnd), self._rect(popup))
                if to:
                    self.u.SetWindowPos(popup, -1, to[0], to[1], 0, 0, 0x0001 | 0x0010 | 0x0040)   # SWP_NOSIZE | SWP_NOACTIVATE | SWP_SHOWWINDOW
            except Exception:
                pass

    def topmost(self, hwnd, on):
        self.u.SetWindowPos(hwnd, -1 if on else -2, 0, 0, 0, 0, 0x0001 | 0x0002 | 0x0010)

    def hide(self, hwnd):
        self.u.ShowWindow(hwnd, 6)                      # SW_MINIMIZE — 다른 탭 슬롯 창은 내려둠

    def show(self, hwnd):
        self.u.ShowWindow(hwnd, 9)                      # SW_RESTORE

    def alive(self, hwnd):
        return bool(self.u.IsWindow(hwnd))


def msn_server(helper, port=MSN_PORT):
    """127.0.0.1 전용 작은 HTTP — GET /msn/ping · POST /msn/slots · /msn/arrange · /msn/release"""
    from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

    class H(BaseHTTPRequestHandler):
        def log_message(self, *a):
            pass

        def _head(self, code):
            o = self.headers.get("Origin", "")
            self.send_response(code)
            if msn_origin_ok(o):
                self.send_header("Access-Control-Allow-Origin", o)
                self.send_header("Vary", "Origin")
                self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
                self.send_header("Access-Control-Allow-Headers", "content-type")
                self.send_header("Access-Control-Allow-Private-Network", "true")

        def _json(self, obj, code=200):
            b = json.dumps(obj, ensure_ascii=False).encode("utf-8")
            self._head(code)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(b)))
            self.end_headers()
            self.wfile.write(b)

        def do_OPTIONS(self):
            self._head(204)
            self.send_header("Content-Length", "0")
            self.end_headers()

        def do_GET(self):
            o = self.headers.get("Origin")
            if o and not msn_origin_ok(o):
                return self._json({"ok": False, "error": "origin"}, 403)
            if self.path.split("?")[0] == "/msn/ping":
                return self._json(helper.status())
            if self.path.split("?")[0] == "/msn/windows" and msn_origin_ok(o or ""):
                return self._json(helper.scan())
            return self._json({"ok": False, "error": "not found"}, 404)

        def do_POST(self):
            if not msn_origin_ok(self.headers.get("Origin", "")):   # 다른 사이트가 이 PC 창을 건드리지 못하게
                return self._json({"ok": False, "error": "origin"}, 403)
            n = min(int(self.headers.get("Content-Length") or 0), 60000)   # 1.30 리포트 글 3개
            try:
                body = json.loads(self.rfile.read(n) or b"{}")
            except Exception:
                body = {}
            p = self.path.split("?")[0]
            try:
                if p == "/msn/slots":
                    return self._json(helper.set_slots(msn_clean_slots(body.get("slots")), str(body.get("group") or "reply"),
                                                       msn_clean_names(body.get("names")) if "names" in body else None))
                if p == "/msn/arrange":
                    notes = helper.open_named(search=body.get("search") is True) if helper.group == "vendor" else {}   # 1.20
                    r = helper.arrange()
                    if notes:
                        r["notes"] = {str(i): v for i, v in notes.items()}
                    return self._json(r)
                if p == "/msn/update":                                   # 1.25 메신저 전용 PC 스스로 업데이트
                    return self._json(msn_self_update(getattr(helper, "say", print)))
                if p == "/msn/reset":
                    return self._json(helper.reset())
                if p == "/msn/confirm":
                    return self._json(helper.confirm(int(body.get("slot", -1))))
                if p == "/msn/release":
                    return self._json(helper.release_all())
                if p == "/msn/capture":
                    return self._json(helper.capture(int(body.get("slot", -1))))
                if p == "/msn/text":                                     # 1.30 오늘 CS 리포트
                    return self._json(helper.send_texts(str(body.get("room") or ""), body.get("texts")))
                if p == "/msn/send":
                    return self._json(helper.send(int(body.get("slot", -1)), body.get("enter", True) is not False))
            except Exception as e:
                return self._json({"ok": False, "error": f"{e}"[:200]}, 500)
            return self._json({"ok": False, "error": "not found"}, 404)

    return ThreadingHTTPServer(("127.0.0.1", port), H)


def msn_helper_start(say, api=None, port=MSN_PORT):
    """Windows 에서만 · 실패해도 연결 프로그램은 그대로 (메신저 도우미만 꺼짐)"""
    if api is None and os.name != "nt":
        return None
    try:
        api = api or MsnWin()
        helper = MsnHelper(api, say)
        srv = msn_server(helper, port)
    except Exception as e:
        say(f"⚠ 메신저 창 도우미를 켜지 못함 (연결 프로그램은 그대로): {e!r}")
        return None
    threading.Thread(target=srv.serve_forever, daemon=True).start()

    def loop():
        errs = 0
        while True:
            try:
                helper.tick()
                errs = 0
            except Exception as e:
                errs += 1
                if errs in (1, 50):
                    say(f"⚠ 메신저 창 도우미: {e!r}")
            time.sleep(MSN_TICK)
    threading.Thread(target=loop, daemon=True).start()
    say(f"💬 메신저 창 도우미 켜짐 (127.0.0.1:{port})")
    return helper, srv


class Beat:
    """상태(idle 대기 · busy 요청 실행 중 · error 시트 연결 안 됨/설정 필요 · off 꺼짐)를 파일로 남김.
    요청 실행이 몇 분 걸려도 신호가 끊기지 않게 별도 스레드가 10초마다 다시 적음"""

    def __init__(self, path=None):
        self.path = path or beat_path()
        self.info = dict(state="idle", note="", job="", ver=LINK_VER, pc=socket.gethostname(), dir=HERE, pid=os.getpid())
        self.lock = threading.Lock()
        self._stop = threading.Event()

    def set(self, state, note="", job=""):
        with self.lock:
            self.info.update(state=state, note=str(note)[:120], job=job)
        self.write()

    def write(self):
        with self.lock:
            d = dict(self.info, ts=time.time(), time=f"{datetime.datetime.now():%H:%M:%S}")
        try:
            tmp = self.path + ".tmp"
            with open(tmp, "w", encoding="utf-8") as f:
                json.dump(d, f, ensure_ascii=False)
            os.replace(tmp, self.path)
        except Exception:
            pass

    def start(self):
        def run():
            while not self._stop.wait(BEAT_SEC):
                self.write()
        threading.Thread(target=run, daemon=True).start()
        return self

    def stop(self, note="종료"):
        self._stop.set()
        self.set("off", note)


def stop_requested():
    return os.path.exists(STOP_FLAG)


def wait_or_stop(sec):
    """sec 초 기다림. 중지 표시(G1_weblink_stop.flag)가 생기면 바로 True"""
    end = time.time() + sec
    while time.time() < end:
        if stop_requested():
            return True
        time.sleep(1)
    return stop_requested()


def to_log_file():
    """창 없이 돌 때 print 를 기록 파일로 (1MB 넘으면 _old 로 넘김)"""
    p = log_file()
    try:
        if os.path.exists(p) and os.path.getsize(p) > LOG_MAX:
            os.replace(p, p.replace(".txt", "_old.txt"))
    except Exception:
        pass
    f = open(p, "a", encoding="utf-8", buffering=1)
    sys.stdout = sys.stderr = f
    return f


def single_instance():
    """한 PC에서 연결 프로그램은 하나만 (두 개면 수집이 겹침)"""
    s = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    try:
        s.bind(("127.0.0.1", 47851))
        return s
    except OSError:
        return None


def main_loop(once=False, bg=False):
    G = _G()
    guard = single_instance()
    if guard is None:
        if bg:                                  # 감시 루프가 30초마다 다시 띄우므로 기록을 남기지 않고 조용히 끝냄
            return
        print("이미 이 PC에서 연결 프로그램이 실행 중입니다 (창 없이 도는 중일 수 있음 — 시계 옆 트레이 아이콘 확인). 이 창은 닫아도 됩니다."); return
    say = lambda m: print(f"{datetime.datetime.now():%m-%d %H:%M:%S} {m}", flush=True)
    beat = Beat().start()
    msn_helper_start(say)                      # 1.10: 메신저 창 도우미 (Windows 에서만, 실패해도 연결은 그대로)
    try:
        with open(pid_path(), "w") as f:
            f.write(str(os.getpid()))
    except Exception:
        pass
    try:
        _loop(G, say, beat, once, bg)
    except BaseException as e:
        say(f"⚠ 연결 프로그램 종료: {e!r}")
        if not isinstance(e, (KeyboardInterrupt, SystemExit)):
            say(traceback.format_exc())
        raise
    finally:
        beat.stop("중지됨" if stop_requested() else "종료")
        try:
            os.remove(pid_path())
        except Exception:
            pass


def _loop(G, say, beat, once, bg):
    d = load_link()
    while not d.get("endpoint") or not d.get("token_enc"):
        if not bg:
            if not setup():
                return
        else:                                   # 창이 없으니 입력을 받을 수 없음 → 상태만 알리고 기다림
            beat.set("error", "처음 설정 필요 — ▶G1수집기_5_웹연결.bat 을 한 번 실행하세요")
            say("처음 설정이 없습니다 — ▶G1수집기_5_웹연결.bat 을 한 번 실행하세요. 60초마다 다시 확인합니다.")
            if wait_or_stop(60):
                return
        d = load_link()
    link = Link(d["endpoint"], G.dec_secret(d["token_enc"]))
    pc = socket.gethostname()
    try:
        rsa_key(d)                              # 처음이면 잠금 키 만들기 (몇 초)
    except Exception as e:
        say(f"⚠ 잠금 키를 만들지 못했습니다 (웹 비밀번호 입력만 안 됨): {e}")
    say(f"System V3 연결 시작 — {pc} · 연결 {LINK_VER} · 수집기 {G.VER}" + (" · 창 없이(백그라운드)" if bg else ""))
    if not bg:
        say("이 창을 켜 두면 웹(System V3 > CS 관리)의 수집·등록 요청을 이 PC에서 실행합니다. 끄려면 창을 닫으세요.")
    if stop_requested() and not bg:
        try:
            os.remove(STOP_FLAG)                # 창으로 직접 켠 경우: 예전 중지 표시는 지우고 시작
        except Exception:
            pass
    hot, fails = False, 0
    nxt = None
    try:
        apply_auto_default(G, d, say)              # 1.40 자동 수집 기본 켜기 (한 번만)
        save_link(d)
    except Exception as e:
        say(f"⚠ 자동 수집 기본값 적용 실패: {e}"[:200])
    while True:
        if stop_requested():
            say("중지 요청(G1_weblink_stop.flag) — 끝냅니다")
            return
        cfg = G.load_cfg()
        try:
            want = next_auto(cfg)
            if not want:
                nxt = None
            elif nxt is None or want < nxt or not cfg.get("auto_on"):
                nxt = want
            if nxt and datetime.datetime.now() >= nxt:
                nxt = next_auto(cfg, datetime.datetime.now() + datetime.timedelta(seconds=61))
                beat.set("busy", "자동", "자동 수집")
                try:
                    run_auto(link, cfg, say, pc)
                finally:
                    beat.set("idle", "웹 요청 기다리는 중")
            ALIVE["args"] = {"pc": pc, "version": f"{G.VER} / 연결 {LINK_VER}{' · 창 없이' if bg else ''}"}   # 1.47
            alive(link)
            push_new_files(link, cfg["out_dir"], d, say)
            push_ably_chat(link, say)               # 1.29
            push_toss_chat(link, say)               # 1.31 토스 문의 (3분마다 · 읽기만)
            push_smart_talk(G, link, say)           # 1.42 스마트스토어 톡톡 방 목록 (5분마다 · 읽기만)
            if talk_probe_tick(G, say):             # 1.39 톡톡 구조 확인 (한 번만)
                beat.set("idle", "웹 요청 기다리는 중")
            if os.path.exists(hist_req_path(cfg)):  # 1.41 지난 답변 모으기 (요청 파일이 있을 때만)
                beat.set("busy", "이력", "지난 답변 모으기")
                try:
                    history_tick(G, cfg, say, d)
                finally:
                    beat.set("idle", "웹 요청 기다리는 중")
            save_link(d)
            js = link.call("poll", pc=pc, version=f"{G.VER} / 연결 {LINK_VER}{' · 창 없이' if bg else ''}", busy=False,
                           setup=setup_info(cfg, bg, d, nxt))
            if fails:
                say("✓ 시트 연결 다시 됨")
            fails = 0
            beat.set("idle", "웹 요청 기다리는 중")
            hot = bool(js.get("hot"))
            job = js.get("job")
            if job:
                beat.set("busy", job.get("id", ""), JOB_LABEL.get(job.get("kind"), job.get("kind", "")))
                restart = False
                try:
                    restart = handle(link, job, cfg, say, d)
                    if job.get("kind") in ("settings", "apiKey"):
                        nxt = None                      # 자동 수집 시각 다시 계산
                finally:
                    beat.set("idle", "웹 요청 기다리는 중")
                if restart:
                    save_link(d)
                    beat.set("busy", "업데이트", "다시 켜는 중")
                    say("새 버전으로 다시 켜려고 끝냅니다" + (" — 감시 루프가 30초 안에 다시 켭니다" if bg else " — 이 창을 닫고 다시 실행해 주세요"))
                    return
                push_new_files(link, cfg["out_dir"], d, say)
                save_link(d)
        except Exception as e:
            fails += 1
            beat.set("error", f"시트 연결 안 됨: {e}")
            if fails == 1 or fails % 20 == 0:   # 같은 오류로 기록이 넘치지 않게
                say(f"⚠ {e}")
        if once:
            return
        if wait_or_stop(HOT_POLL_SEC if hot else POLL_SEC):
            say("중지 요청(G1_weblink_stop.flag) — 끝냅니다")
            return


JOB_LABEL = {"collect": "게시판 수집", "test": "테스트 수집", "reviews": "리뷰 수집", "testReviews": "리뷰 테스트", "register": "📤 등록",
             "login": "🔑 로그인", "settings": "설정 저장", "apiTest": "API 테스트", "apiKey": "API 키 저장", "tossKey": "토스 API 키", "ip": "공인 IP", "files": "파일 목록",
             "update": "웹연결 업데이트"}


# ───────── 1.25 메신저 전용 PC 스스로 업데이트 ─────────
MSN_ONLY = False                 # msn_only() 로 켜졌을 때만 True (수집기 PC 는 기존 업데이트 방식)
MSN_UPDATE_URL = "https://raw.githubusercontent.com/w-works-official/Picking_System/main/docs/g1_v3_link.py"


def ver_tuple(v):
    return tuple(int(x) for x in re.findall(r"\d+", str(v or "").split(" ")[0])[:3])


def _url_bytes(url):
    import urllib.request
    with urllib.request.urlopen(url, timeout=30) as r:
        return r.read()


def msn_restart(delay=0.8):
    """같은 파이썬 · 같은 인자로 새로 켜고 이 프로그램은 끝냄 (창 없이)"""
    def go():
        time.sleep(delay)
        import subprocess
        flags = 0x08000000 if os.name == "nt" else 0          # CREATE_NO_WINDOW
        subprocess.Popen([sys.executable] + sys.argv, cwd=HERE, close_fds=True, creationflags=flags)
        os._exit(0)
    threading.Thread(target=go, daemon=True).start()


def msn_self_update(say=print, fetch=None, restart=None, me=None):
    if not MSN_ONLY:
        return {"ok": False, "error": "수집기(마스터) PC 는 ⚙ 설정 → [업데이트]로 바꿉니다", "ver": LINK_VER}
    data = (fetch or _url_bytes)(MSN_UPDATE_URL)
    src = data.decode("utf-8")
    compile(src, "g1_v3_link.py", "exec")                       # 문법 오류면 여기서 멈춤 (바꾸지 않음)
    m = re.search(r'LINK_VER = "([^"]+)"', src)
    if not m:
        return {"ok": False, "error": "받은 파일이 웹연결 파일이 아닙니다 — 바꾸지 않았습니다", "ver": LINK_VER}
    new = m.group(1)
    if ver_tuple(new) <= ver_tuple(LINK_VER):
        return {"ok": True, "same": True, "ver": LINK_VER}
    me = me or os.path.abspath(__file__)
    shutil.copy2(me, f"{me}.{LINK_VER.split(' ')[0]}.bak")
    tmp = me + ".new"
    with open(tmp, "wb") as f:
        f.write(data)
    os.replace(tmp, me)
    say(f"⬆ 창 도우미 {LINK_VER} → {new} — 다시 켭니다")
    (restart or msn_restart)()
    return {"ok": True, "from": LINK_VER, "to": new, "restarting": True}


def msn_only(say=print, stop=None):
    """1.17: 메신저 창 도우미만 (시트 요청은 안 가져감) — 수집기 PC가 아닌 PC용"""
    global MSN_ONLY
    MSN_ONLY = True
    started = msn_helper_start(say)
    if not started:
        say("메신저 창 도우미를 켜지 못했습니다 — Windows 에서만 됩니다 (이미 켜져 있으면 그 창을 쓰세요).")
        return False
    say(f"웹연결 {LINK_VER} · 메신저 전용 모드 — 시트 요청은 가져가지 않습니다 (수집·등록은 수집기 PC 한 대만)")
    say("System V3 CS 관리 → 💬 메신저 / 📦 거래처 탭을 여세요. 이 창을 닫으면 창 도우미도 꺼집니다.")
    try:
        while not (stop and stop()):
            time.sleep(1)
    except KeyboardInterrupt:
        pass
    return True


if __name__ == "__main__":
    BG = "--bg" in sys.argv or sys.stdout is None      # pythonw 로 켜지면 창이 없음
    if BG:
        try:
            to_log_file()
        except Exception:
            pass                                       # 기록 파일을 못 열어도 창 도우미는 켬
    if "--msn" in sys.argv:
        msn_only()
    elif "--setup" in sys.argv:
        setup()
    else:
        main_loop(once="--once" in sys.argv, bg=BG)
