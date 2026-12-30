# Android wrapper
- مستقل عن حزمة تطبيق المعلم الذكي: com.mohammedalbakhti.schoolplatform
- minSdk 24 (Android 7.0+).
- يعمل دون اتصال ويعرض واجهة unified-school/index.html داخل WebView آمن محلي.
- بناء Debug: gradle --no-daemon :app:assembleDebug
- بناء Release: gradle --no-daemon :app:assembleRelease (ينتج unsigned APK ليوقعه مالك المفتاح).
- لا يحتوي المشروع على أي ملف توقيع أو كلمة مرور.
