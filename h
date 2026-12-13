warning: in the working copy of 'css/artbook.css', LF will be replaced by CRLF the next time Git touches it
[1mdiff --git a/css/artbook.css b/css/artbook.css[m
[1mindex 00500e5..6f4ccd2 100644[m
[1m--- a/css/artbook.css[m
[1m+++ b/css/artbook.css[m
[36m@@ -3,16 +3,15 @@[m
    다른 페이지의 detail.css는 변경하지 않음[m
 ================================= */[m
 .artbook-body {[m
[31m-    --art-gold: #b69a70;[m
[31m-    --art-ivory: #eee5d5;[m
[31m-    --art-panel: rgba(9, 14, 21, 0.79);[m
[32m+[m[32m    --art-gold: var(--color-gold);[m
[32m+[m[32m    --art-ivory: var(--color-text);[m
[32m+[m[32m    --art-panel: var(--color-panel);[m
     overflow-x: clip;[m
 }[m
 [m
 /* 기존 메인 이미지 대신 글씨 없는 산수화 사용 */[m
 .artbook-body.detail-page::before {[m
[31m-    background-image: linear-gradient(120deg, rgba(9, 16, 26, .26), rgba(9, 16, 26, .42)),[m
[31m-        url('../assets/images/decor/gold-landscape.webp');[m
[32m+[m[32m    background-image: var(--background-image);[m
     background-position: center;[m
     background-size: cover;[m
 }[m
[1mdiff --git a/css/common.css b/css/common.css[m
[1mindex b0a3e04..e1c7a88 100644[m
[1m--- a/css/common.css[m
[1m+++ b/css/common.css[m
[36m@@ -24,20 +24,34 @@[m
 ================================= */[m
 [m
 :root {[m
[31m-    --color-background: #111c2c;[m
[32m+[m
[32m+[m[32m    /* 공통 색상 */[m
[32m+[m[32m    --color-background: #0d1118;[m
     --color-primary: #29394d;[m
[31m-    --color-secondary: #788797;[m
[31m-    --color-text: #f3f0e9;[m
[32m+[m[32m    --color-secondary: #b5ac9e;[m
[32m+[m[32m    --color-text: #eee5d5;[m
     --color-paper: #e4dfd4;[m
 [m
[31m-    /* 공통 ui 전용 폰트 */[m
[31m-    --font-ui: "Noto Sans KR", sans-serif;[m
[32m+[m[32m    /* 금빛 장식 */[m
[32m+[m[32m    --color-gold: #b69a70;[m
[32m+[m[32m    --color-gold-light: #dfc49b;[m
[32m+[m[32m    --color-gold-line: rgba(182, 154, 112, 0.28);[m
 [m
[31m-    /* 본문 전용 폰트 */[m
[31m-    --font-body: "Pretendard", sans-serif;[m
[32m+[m[32m    /* 본문 패널 */[m
[32m+[m[32m    --color-panel: rgba(13, 17, 24, 0.87);[m
 [m
[31m-    /* 한글 메뉴 전용 폰트 */[m
[31m-     --font-menu: "GabiaCheongyeon", serif;[m
[32m+[m[32m    /* 공통 배경 이미지 */[m
[32m+[m[32m    --background-image:[m
[32m+[m[32m        linear-gradient([m
[32m+[m[32m            rgba(9, 15, 23, 0.25),[m
[32m+[m[32m            rgba(9, 15, 23, 0.60)[m
[32m+[m[32m        ),[m
[32m+[m[32m        url("../assets/images/decor/gold-landscape.webp");[m
[32m+[m
[32m+[m[32m    /* 공통 폰트 */[m
[32m+[m[32m    --font-ui: "Noto Sans KR", sans-serif;[m
[32m+[m[32m    --font-body: "Pretendard", sans-serif;[m
[32m+[m[32m    --font-menu: "GabiaCheongyeon", serif;[m
 }[m
 [m
 [m
[1mdiff --git a/css/detail.css b/css/detail.css[m
[1mindex 00e3904..a565301 100644[m
[1m--- a/css/detail.css[m
[1m+++ b/css/detail.css[m
[36m@@ -25,12 +25,7 @@[m
     inset: 0;[m
 [m
     /* 배경 이미지 위에 어두운 남색 레이어 적용 */[m
[31m-    background-image:[m
[31m-        linear-gradient([m
[31m-            rgba(17, 28, 44, 0.65),[m
[31m-            rgba(17, 28, 44, 0.85)[m
[31m-        ),[m
[31m-        url("../assets/images/hero/hero-desktop.webp");[m
[32m+[m[32m   background-image: var(--background-image);[m
 [m
     /* 화면 크기에 맞게 배경 이미지 확대 및 축소 */[m
     background-size: cover;[m
[36m@@ -337,10 +332,13 @@[m
     overflow-wrap: anywhere;[m
 [m
     /* 반투명 검은색 본문 패널 */[m
[31m-    background-color: rgba(0, 0, 0, 0.45);[m
[32m+[m[32m    background-color: var(--color-panel);[m
 [m
     /* 본문 패널 모서리 둥글기 */[m
[31m-    border-radius: 16px;[m
[32m+[m[32m    border: 1px solid var(--color-gold-line);[m
[32m+[m
[32m+[m[32m    /* 본문 패널 모서리 둥글기 */[m
[32m+[m[32m    border-radius: 15px;[m
 [m
     /* 본문 패널 내부 여백 */[m
     padding: 40px;[m
[1mdiff --git a/css/home.css b/css/home.css[m
[1mindex 60d1bc6..9f94fc9 100644[m
[1m--- a/css/home.css[m
[1m+++ b/css/home.css[m
[36m@@ -264,7 +264,7 @@[m
     min-height: 100vh;[m
 [m
     /* 메인 배경 이미지 적용 */[m
[31m-    background-image: url("../assets/images/hero/hero-desktop.webp");[m
[32m+[m[32m    background-image: var(--background-image);[m
 [m
     /* 화면 전체를 배경 이미지로 채움 */[m
     background-size: cover;[m
