# فحص أمان المشروع باستخدام Semgrep

أُضيف سير عمل GitHub Actions في `.github/workflows/semgrep.yml` لتشغيل فحص ثابت للكود باستخدام Semgrep Community Edition وقواعد `p/default`.

## متى يعمل؟

- عند تحديث فرع العمل `codex/impeccable-ui-refresh-20261203`.
- عند فتح أو تحديث طلب دمج يستهدف `codex/google-services-settings-20261203`.
- يدوياً من تبويب Actions عبر `Semgrep security scan` ثم `Run workflow`.

## أين أجد النتيجة؟

بعد انتهاء التشغيل، افتح سجل التشغيل في GitHub Actions ثم نزّل الأثر `semgrep-security-report`. يحتوي الملف `semgrep-results.json` على نتائج الفحص.

## حدود الفحص

- يستخدم هذا الإعداد Semgrep Community Edition؛ وهو فحص ساكن أولي وليس تدقيقاً أمنياً شاملاً.
- الفحص لا يغيّر ملفات التطبيق ولا ينفّذ إصلاحات تلقائية.
- النتائج لا توقف CI في هذه المرحلة؛ الهدف جمع خط أساس ومراجعة التنبيهات أولاً قبل اعتماد قواعد مانعة للدمج.
- لا يتطلب مفتاح API أو حساب Semgrep، ولا يرفع كود المشروع إلى منصة Semgrep. تُنزّل قواعد `p/default` ويُعطّل إرسال مقاييس Semgrep باستخدام `--metrics=off`.
- لا يغني عن مراجعة إعدادات Supabase وOAuth والأسرار، أو اختبار التطبيق في بيئة تشغيل فعلية.

## تشغيل محلي اختياري

بعد تثبيت Python وSemgrep:

```bash
python -m pip install semgrep
semgrep scan --config p/default --metrics=off .
```

المراجع الرسمية: [Semgrep](https://github.com/semgrep/semgrep) و[دليل البدء](https://semgrep.dev/docs/getting-started/).
