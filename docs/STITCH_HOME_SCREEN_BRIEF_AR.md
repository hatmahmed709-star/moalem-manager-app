# موجز تصميم شاشة الرئيسية عبر Google Stitch

## الهدف
إعادة تصميم بصري لشاشة «الرئيسية» في تطبيق مساعد المعلم على الهاتف أولاً، مع الحفاظ على وظائف الشاشة الحالية كما هي. هذا الملف موجز جاهز لإرساله إلى Stitch بعد تفعيل MCP.

## سياق المنتج
- تطبيق إدارة مدرسة ابتدائية عراقية: مدرسة القادسية الابتدائية للبنين.
- المستخدم الأساسي معلم/مدير مدرسة يستخدم هاتف Android أثناء اليوم الدراسي.
- اللغة العربية واتجاه RTL إلزاميان.
- الواجهة الحالية HTML/CSS/JavaScript وليست React.
- الهوية: مؤسسية هادئة، كحلي عميق مع ذهبي محدود ولمسات تركواز، مع دعم 16 ثيماً والوضع الداكن.

## العناصر الموجودة التي يجب الحفاظ عليها
1. رأس التطبيق: زر الإعدادات، هوية المدرسة واسم الأستاذ، زر التنبيهات.
2. بطاقة الحصة الحالية: اليوم والتاريخ، رقم الحصة والدوام، وقت البداية والنهاية، الوقت المتبقي، وملخص الحصص الجارية.
3. الإجراء الرئيسي «تفقّد التلاميذ»: اختيار الصف، تقدم التفقد، وحالة اليوم، وزر البدء/المتابعة/المراجعة.
4. «موجز اليوم»: إجمالي التلاميذ، الصفوف التي لم يكتمل تسجيل حضورها، خطط هذا الشهر، والتنبيهات الجديدة.
5. تنبيه أحداث اليوم أو التنبيهات التعليمية والسلوكية عند وجودها.
6. «موادي وتلاميذي»: اختصارات المواد المرتبطة بالصفوف الأول إلى الرابع.
7. «الأقسام»: سجل الدرجات، المواد الدراسية، التقارير والطباعة.
8. شريط التنقل السفلي: الرئيسية، الصفوف، الدرجات، المواد، الجدول.

## التوجيه البصري المطلوب
- ابدأ بترتيب بصري واضح: حالة الحصة، ثم الإجراء اليومي الأساسي، ثم موجز اليوم، ثم الاختصارات.
- اجعل «تفقّد التلاميذ» الإجراء الأكثر وضوحاً دون أن يطغى على بقية الوظائف.
- قلل ارتفاع البطاقات والزخرفة، وحافظ على قابلية القراءة بيد واحدة.
- استخدم شبكة إحصاءات متجاوبة؛ عمودان على الهاتف عند ملاءمة العرض، ولا تسمح بفيض أفقي.
- حافظ على مؤشرات التقدم والحالات النصية، ولا تعتمد على اللون وحده.
- صمم حالات فارغة واقعية: لا توجد حصة حالية، لا توجد تنبيهات، صف بلا تلاميذ، أو لم يبدأ التفقد.
- حافظ على أزرار لمس عملية لا تقل عن 44px قدر الإمكان.
- لا تستخدم رسوم بيانية أو أرقاماً تجميلية غير موجودة في بيانات التطبيق.
- لا تضف ميزات أو إجراءات جديدة غير موجودة في الشاشة الحالية.
- لا تضع بيانات تلميذ حقيقية في النموذج؛ استخدم بيانات اصطناعية عامة.

## قواعد التصميم والتنفيذ
- التزم بالمتغيرات الحالية: --primary و--primary-2 و--accent و--teal.
- لا تستبدل نظام الثيمات ولا تضف خطوطاً خارجية.
- يجب أن يظل التصميم مقروءاً في الثيم الفاتح والداكن.
- لا تغيّر النصوص الوظيفية الأساسية أو أسماء المسارات والأزرار.
- لا تغيّر منطق JavaScript أو مفاتيح التخزين أو مخطط البيانات أو المصادقة.
- لا تغيّر قواعد الطباعة أو أنماط @media print.
- المطلوب تصميم الشاشة فقط، لا إعادة بناء التطبيق.

## Prompt جاهز لـ Stitch
Design a polished, production-ready mobile-first Arabic RTL home dashboard for an existing Iraqi primary-school teacher administration app called "مساعد المعلم". This is a redesign of one existing screen, not a new product. Preserve every existing capability and label. The screen hierarchy must be: compact school header with settings and notifications; current lesson/time status; prominent daily pupil check-in action with class selector and progress; four compact daily summary metrics; contextual alerts/events; subject shortcuts for grades one through four; section shortcuts; fixed five-item bottom navigation. Use a restrained institutional visual language with deep navy, subtle gold accents and teal status color, while respecting existing theme tokens and dark mode. Prioritize legibility, fast one-handed use, 44px touch targets, accessible contrast, clear focus states, and responsive behavior down to 320px. Arabic text must be natural, correctly shaped, and RTL. Avoid generic SaaS styling, oversized gradients, excessive rounded cards, decorative charts, invented data, and any new features. Show realistic empty and populated states using synthetic data only. Do not alter print layouts or imply changes to application logic. Return the visual design and implementation guidance; the existing app remains vanilla HTML/CSS/JavaScript.

## قائمة المراجعة قبل اعتماد التصميم
- [ ] كل العناصر الوظيفية الثمانية موجودة.
- [ ] اتجاه RTL صحيح ومحاذاة الأيقونات والنصوص سليمة.
- [ ] لا يوجد تجاوز أفقي عند عرض 320px.
- [ ] أزرار التحكم قابلة للمس ومقروءة.
- [ ] الثيم الفاتح والداكن قابلان للتطبيق باستخدام متغيرات المشروع.
- [ ] لا توجد بيانات شخصية حقيقية أو معلومات دخول.
- [ ] لم تتغير الطباعة أو منطق التطبيق.
