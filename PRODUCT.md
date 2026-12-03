# PRODUCT.md — مساعد المعلم

## Product
مساعد المعلم هو تطبيق إدارة مدرسية عربي موجّه لمدير مدرسة ابتدائية، ويعمل محلياً مع خدمات خلفية اختيارية. هذه الواجهة ليست لوحة SaaS عامة؛ إنها أداة عمل يومية لإدارة مدرسة القادسية الابتدائية للبنين.

## Users and context
- المستخدم الأساسي: مدير المدرسة/المعلم المسؤول.
- الاستخدام الأساسي على هاتف Android، مع دعم متصفح سطح المكتب.
- الاستخدام سريع ومتكرر أثناء اليوم الدراسي، وأحياناً بيد واحدة وفي بيئة صفية.
- المستخدمون يتعاملون مع بيانات مدرسية حساسة؛ الوضوح، منع الخطأ، وحفظ البيانات أهم من الزخرفة.

## Core jobs
- متابعة الصفوف الستة والتلاميذ والحضور والتقييم والواجب والسلوك.
- إدارة سجل الدرجات والخطط والمواد والملفات.
- عرض الجدول المدرسي والتنبيهات وسجل العمليات.
- طباعة تقارير وسجلات مدرسية عربية RTL.

## Product constraints
- Arabic-first, RTL everywhere; use the established term «التلميذ».
- Mobile-first, responsive, touch-friendly controls.
- Preserve all existing workflows, local storage schema, offline behavior, Android bridge, Supabase authentication, and print output.
- Keep all existing theme choices and dark mode functional.
- Never add required network dependencies for core local workflows.
- Never modify authentication, data handling, grading logic, scheduling logic, or print rules as part of visual-only work.
- Keep print layouts isolated from screen-only styling.
- Prefer progressive disclosure and concise labels; avoid dense dashboards and decorative clutter.

## Brand personality
Institutional, dependable, organized, calm, and academically credible. The school identity uses deep navy with restrained gold accents and teal as a secondary functional color. Avoid generic startup/SaaS styling, excessive gradients, excessive rounded cards, and oversized decorative icons.
