
/* ===== remind-me-when-open (local reminder only, no push backend yet) ===== */
S.notifyOpen = new Set();
function notifyOpen(id, btn){
  var st = storeById(id);
  if (S.notifyOpen.has(id)){
    S.notifyOpen.delete(id);
    if (btn){ btn.classList.remove("done"); btn.textContent = "ذكّرني عند الفتح"; }
    toast("اتلغى التذكير");
    return;
  }
  S.notifyOpen.add(id);
  if (btn){ btn.classList.add("done"); btn.innerHTML = I.check + " اتسجّل التذكير"; }
  toast("اتسجّل التذكير على جهازك — الإشعارات الفورية لسه قيد التفعيل");
}

/* ===== complete English translation layer =====
   Store / product / address names stay Arabic (real data).
   Everything else — titles, buttons, labels, placeholders,
   toasts, empty states, statuses, dates, currency — is English. */
var EN_DICT = {
  /* stage / brand */
  "نفس نظام UI بنانا مطبّق على منصة بنانا الحقيقية: متاجرها ومنتجاتها وعروضها.":"The BANANA UI system applied to the real BANANA platform: its stores, products and offers.",
  "بنانا":"BANANA",
  "بنانا":"BANANA","كابتن بنانا":"BANANA captain","ماسكوت بنانا":"BANANA mascot",
  /* categories / areas / sections */
  "الكل":"All","مطعم":"Restaurant","سوبر ماركت":"Supermarket","كافيه":"Cafe","صيدلية":"Pharmacy","صيدلية 24 ساعة":"24h Pharmacy","هايبر ماركت":"Hypermarket",
  /* cuisines, menu sections, catalog UI */
  "مصري بلدي":"Egyptian","عالمي":"International","مأكولات بحرية":"Seafood","بيتزا وإيطالي":"Pizza & Italian","كافيه ومشروبات":"Cafe & drinks","شرقي وحلويات":"Oriental & desserts","برجر وأمريكي":"Burgers & American","مشويات على الفحم":"Charcoal grills","آسيوي":"Asian","بقالة واحتياجات يومية":"Groceries & essentials","قهوة وحلويات":"Coffee & desserts","أدوية وعناية صحية":"Medicine & health care","مشروبات":"Drinks","حلويات":"Desserts","توقيع الشيف":"Chef's signature","أرز ومكرونة":"Rice & pasta","أطباق مصرية":"Egyptian dishes","مشويات بلدي":"Local grills","مقبلات وسلطات":"Appetizers & salads","فطار بلدي":"Local breakfast","حلويات بلدية":"Local desserts","ساندوتشات":"Sandwiches","مقبلات":"Appetizers","فطار":"Breakfast","مستلزمات أطفال":"Baby essentials","عناية بالشعر":"Hair care","قهوة":"Coffee","مشروبات باردة":"Cold drinks","شاي وأعشاب":"Tea & herbs","شيشة":"Shisha","شاي وقهوة":"Tea & coffee","بقالة وأساسيات":"Groceries & staples","سناكس وبسكويت":"Snacks & biscuits","عناية شخصية ومنزلية":"Personal & home care","مياه ومشروبات غازية":"Water & soft drinks","بيض ولحوم ومصنعات":"Eggs & cold cuts","خضار وفاكهة طازجة":"Fresh fruit & vegetables","مستلزمات حيوانات أليفة":"Pet supplies","مخبوزات وعيش":"Bakery & bread","ألبان وأجبان":"Dairy & cheese","مجمدات":"Frozen","لبن وعصائر":"Milk & juices","عناية شخصية":"Personal care","منظفات ومنزل":"Cleaning & home","عناية بالفم":"Oral care","صلصات وبهارات ومربى":"Sauces, spices & jam","لحوم ودواجن وأسماك طازجة":"Fresh meat, poultry & fish","من الكتالوج":"From the catalog","أطباق عالمية":"International dishes","أسماك طازة":"Fresh fish","فسيخ ورنجة":"Feseekh & herring","بيتزا":"Pizza","معجنات":"Pastries","حلاقة وعناية رجالية":"Men's grooming","مسكنات وخوافض حرارة":"Pain & fever relief","إسعافات أولية ومطهرات":"First aid & antiseptics","أدوية عيون وأنف وأذن":"Eye, nose & ear","غازات وانتفاخ":"Gas & bloating","أدوية موضعية وكريمات":"Topical creams","معدة وهضم":"Stomach & digestion","أدوية أمراض مزمنة":"Chronic conditions","مستلزمات طبية":"Medical supplies","أجهزة قياس":"Measuring devices","عناية بالفم والأسنان":"Oral & dental care","عناية بالبشرة والشعر":"Skin & hair care","برد وأنفلونزا":"Cold & flu","إسهال وإمساك":"Diarrhea & constipation","واقي شمس":"Sunscreen","صحة جنسية وتنظيم أسرة":"Sexual health & family planning","إسعافات أولية":"First aid","حساسية":"Allergy","مسكنات وخافض حرارة":"Pain & fever relief","عناية بالبشرة":"Skin care","مضادات حيوية":"Antibiotics","عناية نسائية وأمومة":"Women & maternity","فيتامينات ومكملات":"Vitamins & supplements","مشاوي شرقية":"Oriental grills","أطباق شرقية":"Oriental dishes","برجر":"Burgers","وجبات":"Meals","إضافات":"Extras","أرز وإضافات":"Rice & extras","شوربة":"Soups","أطباق آسيوية":"Asian dishes","سوشي":"Sushi","متاجرك المفضلة":"Your favorite stores","آخر متاجر زرتها":"Recently viewed","زوّد طلبك":"Add to your order","صنف":"items","رقم المتجر":"Store phone","المفضلة":"Favorites","في المفضلة":"In favorites","اتضاف للمفضلة":"Added to favorites","اتشال من المفضلة":"Removed from favorites","الأكثر طلبًا":"Best seller","الأكثر طلباً":"Best seller","وأكتر من كده في الرئيسية — صفّي بالقسم أو المنطقة":"More on the home page — filter by category or area","٢٤ ساعة":"24 hours","رسوم التوصيل بتتلغي بالكامل من أي متجر في الأقصر، مهما كانت رسومه.":"The delivery fee is waived completely at any Luxor store, whatever its fee.","حسب المتجر والمنطقة، من 20 لـ 35 جنيه، وبتبقى مجانية لو طلبك عدّى 200 جنيه أو استخدمت كود BANANA20.":"It depends on the store and area, from EGP 20 to 35, and it's free if your order passes EGP 200 or you use code BANANA20.",
  "الكرنك":"Karnak","مدينة الأقصر":"Luxor City","البر الغربي":"West Bank","الأقصر":"Luxor","نهر النيل":"River Nile",
  "أسماك طازة":"Fresh fish","أطباق آسيوية":"Asian dishes","أطباق شرقية":"Oriental dishes","أطباق عالمية":"International dishes",
  "أطباق مصرية":"Egyptian dishes","ألبان وأجبان":"Dairy & cheese","إضافات":"Extras","برجر":"Burgers","بقالة وأساسيات":"Groceries & essentials",
  "بيتزا":"Pizza","سناكس وبسكويت":"Snacks & biscuits","سوشي":"Sushi","شاي وقهوة":"Tea & coffee","عناية بالبشرة والشعر":"Skin & hair care",
  "فسيخ ورنجة":"Feseekh & herring","فيتامينات ومكملات":"Vitamins & supplements","قهوة":"Coffee","لبن وعصائر":"Milk & juices",
  "مسكنات وخافض حرارة":"Pain & fever relief","مشاوي شرقية":"Oriental grills","مشروبات باردة":"Cold drinks","مشويات بلدي":"Local grills",
  "مشويات على الفحم":"Charcoal grills","معجنات":"Pastries","مقبلات":"Appetizers","مياه ومشروبات غازية":"Water & soft drinks","وجبات":"Meals",
  /* home */
  "الإشعارات":"Notifications","توصيل مجاني على طلبك":"Free delivery on your order",
  "استخدم الكود في السلة والتوصيل علينا، من أي متجر في الأقصر.":"Use the code in your cart and delivery is on us, from any store in Luxor.",
  "خصم 15 جنيه فورًا":"EGP 15 off instantly",
  "خصم ثابت على أي طلب، ويتجمع مع التوصيل المجاني كمان.":"A flat discount on any order — it stacks with free delivery too.",
  "عندك روشتة طبية؟":"Got a prescription?",
  "ابعت صورتها وهنسعّرها لك من صيدلية شريكة قبل الدفع.":"Send a photo and a partner pharmacy will price it before you pay.",
  "ابعت روشتة":"Send prescription","روشتة طبية":"Prescription","المساعد الصوتي":"Voice assistant",
  "شحن المحفظة":"Top up wallet","ادعُ صديقك":"Invite a friend",
  "كابتن بنانا في الطريق":"Your BANANA captain is on the way",
  "أهلًا بيك في بنانا!":"Welcome to BANANA!","جعان؟ أنا جاهز":"Hungry? I'm ready",
  "خصم BANANA20 مستنيك":"Your BANANA20 discount is waiting","الأقصر كلها في جيبك":"All of Luxor in your pocket",
  "توصيل 0 ج":"Delivery EGP 0","-15 ج":"-EGP 15",
  "منطقة التوصيل":"Delivery area","اختار منطقتك في الأقصر وهنرتّب لك المتاجر الأقرب ليك.":"Pick your area in Luxor and we'll sort the nearest stores first.",
  "بنعرض متاجر الأقصر كلها":"Showing all Luxor stores","اتحدّثت متاجر الأقصر":"Luxor stores refreshed",
  "سلتك فيها طلب من متجر تاني — فضّيها الأول":"Your cart has an order from another store — clear it first",
  "الأكثر طلباً":"Most ordered","مشغول دلوقتي — وقت تحضير أطول":"Busy now — longer prep time",
  "مشغول — تحضير أطول":"Busy — longer prep","ذكّرني عند الفتح":"Notify me when it opens",
  "هنذكّرك أول ما يفتح":"We'll remind you when it opens","اتلغى التذكير":"Reminder cancelled",
  /* store */
  "معلومات المتجر":"Store info","تحضير":"Prep","حد أدنى":"Min. order","توصيل":"Delivery","الآن":"now",
  "العنوان":"Address","مواعيد العمل":"Opening hours","الحد الأدنى للطلب":"Minimum order","رسوم التوصيل":"Delivery fee",
  "تقييم العملاء":"Customer rating","تمام، كمّل تصفّح":"OK, keep browsing",
  "٩ صباحًا – ١٢ منتصف الليل":"9 AM – 12 midnight","٨ صباحًا – ١٢ منتصف الليل":"8 AM – 12 midnight",
  "١٠ صباحًا – ١٢ منتصف الليل":"10 AM – 12 midnight",
  "ابعت روشتتك الطبية":"Send your prescription","هنسعّرها صنف صنف ونبعت لك الموافقة قبل الدفع.":"We'll price it item by item and send it for your approval before payment.",
  "تقييمات العملاء":"Customer reviews","اكتب تقييمك":"Write a review","من 5 · 1,240 تقييم":"out of 5 · 1,240 reviews",
  "الأكل وصل سخن وطازة، والكابتن كان ذوق جدًا. أكيد هطلب تاني.":"The food arrived hot and fresh, and the captain was very polite. I'll definitely order again.",
  "أحلى تجربة توصيل في الأقصر، الطلب وصل قبل الميعاد.":"The best delivery experience in Luxor — my order arrived early.",
  "الجودة ممتازة، بس التوصيل اتأخر عشر دقايق وقت الذروة.":"Great quality, though delivery was ten minutes late at peak time.",
  "منذ يومين":"2 days ago","منذ ٤ أيام":"4 days ago","الأسبوع اللي فات":"Last week",
  /* login */
  "أهلًا بيك في بنانا":"Welcome to BANANA","أكّد رقمك":"Confirm your number",
  "بعتنا كود من 6 أرقام على رقمك. دخّله هنا عشان نكمّل.":"We sent a 6-digit code to your number. Enter it here to continue.",
  "رقم الموبايل":"Mobile number","ابعت كود التأكيد":"Send confirmation code","أو":"or",
  "كود التجربة:":"Demo code:","تأكيد والدخول":"Confirm & sign in","ابعت الكود تاني":"Resend the code",
  "دخّل رقم موبايل مصري صحيح (11 رقم يبدأ بـ 01)":"Enter a valid Egyptian mobile number (11 digits starting with 01)",
  "الكود غلط — جرّب تاني":"Wrong code — try again",
  /* search */
  "بحث صوتي":"Voice search","عمليات بحث أخيرة":"Recent searches","اقتراحات بحث":"Search suggestions",
  "كباب":"Kebab","كشري":"Koshary","قهوة":"Coffee","أسماك":"Fish","لبن":"Milk","فيتامين":"Vitamins",
  "متاجر":"Stores","منتجات ووجبات":"Products & dishes",
  "جرّب اسم أكلة أو متجر تاني، أو تصفّح متاجر الأقصر من الرئيسية.":"Try another dish or store name, or browse Luxor stores from Home.",
  "البحث الصوتي مش متاح في المتصفح ده — اكتب اللي بتدور عليه":"Voice search isn't available in this browser — type what you're looking for",
  "مسمعناش كويس — جرّب تاني":"We didn't hear that clearly — try again",
  /* offers */
  "عروض بنانا الشغالة دلوقتي — انسخ الكود واستخدمه في السلة، والاتنين بيشتغلوا مع بعض.":"BANANA offers running right now — copy a code and use it in your cart. Both work together.",
  "توصيل مجاني":"Free delivery","رسوم التوصيل (20 جنيه) بتتلغي بالكامل من أي متجر في الأقصر.":"The EGP 20 delivery fee is waived completely, from any store in Luxor.",
  "خصم 15 جنيه":"EGP 15 off","خصم ثابت 15 جنيه على قيمة الطلب، فوق التوصيل المجاني كمان.":"A flat EGP 15 off your order value, on top of free delivery.",
  "انسخ الكود":"Copy code","اتنسخ":"Copied","إزاي تستخدم العرض؟":"How to use an offer",
  "اختار متجرك":"Pick your store",
  "ضيف طلبك للسلة":"Add your order to the cart","السلة بتتحسب لحظة بلحظة وانت بتضيف.":"Your cart total updates live as you add items.",
  "الصق الكود":"Paste the code","في خانة كود الخصم داخل السلة، والخصم بيظهر فورًا.":"In the promo code box inside your cart — the discount shows instantly.",
  "اطلب دلوقتي":"Order now",
  /* cart */
  "سلتك فاضية":"Your cart is empty","لسه مضفتش حاجة. متاجر الأقصر مستنياك — من الكشري للقهوة.":"You haven't added anything yet. Luxor's stores are waiting — from koshary to coffee.",
  "تصفّح المتاجر":"Browse stores","فضّي السلة":"Clear cart","ضيف أكتر":"Add more","احفظ لبعدين":"Save for later",
  "اسحب أي منتج لليمين عشان تشيله من السلة":"Swipe any item to remove it from your cart",
  "محفوظ لبعدين":"Saved for later","ضيف للسلة":"Add to cart","اتحفظ لبعدين":"Saved for later","اتشال من السلة":"Removed from cart",
  "عايز الطلب يوصل في ميعاد معين؟":"Want your order at a specific time?","جدول التوصيل من صفحة إتمام الطلب.":"Schedule delivery from the checkout page.",
  "هنجهّز طلبك على الميعاد ده بالظبط.":"We'll prepare your order for exactly that time.","جدول":"Schedule","غيّر":"Change",
  "كود الخصم":"Promo code","تطبيق":"Apply","إزالة":"Remove","السلة اتفضّت":"Cart cleared",
  "الكود ده مطبّق بالفعل":"That code is already applied","التوصيل بقى مجاني":"Delivery is now free",
  "اتخصم 15 جنيه من طلبك":"EGP 15 taken off your order",
  "الكود ده مش شغال — جرّب BANANA20 أو LUXOR15":"That code doesn't work — try BANANA20 or LUXOR15",
  "تبدأ سلة جديدة؟":"Start a new cart?","أيوه، ابدأ سلة جديدة":"Yes, start a new cart",
  /* checkout */
  "عنوان التوصيل":"Delivery address","+ عنوان جديد":"+ New address","حذف":"Delete",
  "لسه مفيش عنوان":"No address yet","ضيف عنوانك في الأقصر عشان الكابتن يعرف يوصلك.":"Add your Luxor address so the captain can reach you.",
  "ضيف عنوانك":"Add your address","ميعاد التوصيل":"Delivery time","طريقة الدفع":"Payment method",
  "في أسرع وقت":"As soon as possible","بعد ساعة":"In one hour","النهارده 6 م":"Today 6 PM","النهارده 8 م":"Today 8 PM","بكرة 12 ظ":"Tomorrow 12 PM",
  "كاش عند الاستلام":"Cash on delivery","ادفع للكابتن لما الطلب يوصلك":"Pay the captain when your order arrives",
  "كارت بنكي":"Bank card","فيزا / ماستركارد عند تأكيد الطلب":"Visa / Mastercard when you confirm the order",
  "محفظة بنانا":"BANANA wallet","رصيدك الحالي يغطي جزء من الطلب":"Your balance covers part of the order",
  "ملاحظات للكابتن (اختياري)":"Notes for the captain (optional)",
  "مثال: اتصل قبل ما توصل، البوابة الخضرا…":"e.g. Call before you arrive, the green gate…",
  "ضيف عنوان توصيل الأول":"Add a delivery address first",
  "محفظة بنانا فاضية — اختار طريقة دفع تانية":"Your BANANA wallet is empty — pick another payment method",
  "محفظة بنانا (مدفوع بالكامل)":"BANANA wallet (paid in full)",
  "عنوان جديد في الأقصر":"New address in Luxor","اسم العنوان":"Address name","البيت / الشغل / عند ماما":"Home / Work / Mom's",
  "المنطقة":"Area","العنوان بالتفصيل":"Detailed address","الشارع، علامة مميزة، رقم العمارة والشقة":"Street, landmark, building & flat number",
  "اختار من الخريطة":"Pick on the map","حفظ العنوان":"Save address","عنواني":"My address","البيت":"Home",
  "اكتب العنوان بالتفصيل عشان الكابتن يوصلك":"Write the detailed address so the captain can find you",
  "حدّد عنوانك على الخريطة":"Pin your address on the map",
  "اسحب الدبوس لمكانك في الأقصر وهنعرف منطقتك تلقائيًا.":"Drag the pin to your spot in Luxor and we'll detect your area automatically.",
  "تأكيد الموقع":"Confirm location","موقعي الحالي":"My current location",
  "اسحب الخريطة لحد ما الدبوس يقف على بيتك بالضبط، وهنعرف منطقتك تلقائيًا.":"Drag the map until the pin stands exactly on your home, and we'll detect your area automatically.",
  "اسحب الخريطة وحط الدبوس على بيتك، أو دوس «موقعي الحالي».":"Drag the map and put the pin on your home, or tap \u201cMy current location\u201d.",
  "الدبوس على عنوانك المحفوظ — اسحب الخريطة لو عايز تعدّله.":"The pin is on your saved address — drag the map to adjust it.",
  "ده موقعك الحالي — اسحب الخريطة لو الدبوس محتاج تعديل بسيط.":"This is your current location — drag the map if the pin needs a small adjustment.",
  "بنحدّد موقعك الحالي…":"Locating you…",
  "مقدرناش نوصل لموقعك الحالي — اسحب الخريطة وحط الدبوس على بيتك بنفسك.":"We couldn't reach your current location — drag the map and place the pin on your home yourself.",
  "المتصفح مش داعم تحديد الموقع — اسحب الخريطة وحط الدبوس على بيتك بنفسك.":"Your browser doesn't support location — drag the map and place the pin on your home yourself.",
  "الدبوس بره نطاق توصيل بنانا حاليًا (الأقصر والبر الغربي) — قرّبه من مكانك جوه النطاق.":"The pin is outside BANANA's current delivery range (Luxor and the West Bank) — move it inside the range.",
  "الدبوس بره نطاق توصيل بنانا حاليًا — قرّبه من الأقصر أو البر الغربي":"The pin is outside BANANA's delivery range — move it closer to Luxor or the West Bank",
  /* confirm / tracking / orders */
  "طلبك اتأكد يا بطل":"Your order is confirmed","رقم الطلب":"Order number","المتجر":"Store","الدفع":"Payment",
  "نقاط كسبتها":"Points earned","نقطة":"points",
  "تم تأكيد الطلب":"Order confirmed","بيتجهّز دلوقتي":"Being prepared","الكابتن استلم الطلب":"Captain picked it up",
  "وصل بالسلامة":"Delivered safely","دقيقة":"min","طلبك في الطريق":"Your order is on its way","كم":"km",
  "كابتن محمود":"Captain Mahmoud","كابتن بنانا":"BANANA captain","اتصال":"Call","محادثة":"Chat",
  "شارك التتبع":"Share tracking","الدعم والكابتن":"Support & captain","اكتب تقييم مفصّل":"Write a detailed review",
  "رأيك بيفرق معانا ومع المتجر":"Your feedback matters to us and the store",
  "وصل طلبك بالسلامة":"Your order has arrived","بالهنا والشفا — قيّم تجربتك تحت.":"Enjoy your meal — rate your experience below.",
  "شكرًا! تقييمك وصل للمتجر والكابتن":"Thanks! Your rating reached the store and captain",
  "شكرًا لصراحتك، هنحسّن الخدمة":"Thanks for your honesty — we'll improve the service",
  "بنتصل بكابتن محمود…":"Calling Captain Mahmoud…","بيتك":"Your home","عنوانك":"your address",
  "مسح الكل":"Clear all","في الطريق":"On its way","تم التوصيل":"Delivered","الفاتورة":"Invoice","قيّم":"Rate",
  "لسه معندكش طلبات":"No orders yet","أول طلب ليك من متاجر الأقصر هيظهر هنا، وتقدر تعيده بضغطة واحدة.":"Your first order from Luxor stores will appear here, and you can repeat it with one tap.",
  "الآن":"Now","أمس":"Yesterday",
  /* captain chat */
  "كابتن بنانا · بيرد في دقائق":"BANANA captain · replies in minutes",
  "أهلًا بيك، أنا كابتن محمود. طلبك معايا وفي الطريق إليك.":"Hi, I'm Captain Mahmoud. Your order is with me and on its way to you.",
  "هتوصل إمتى؟":"When will you arrive?","أنا فين بالظبط؟":"Where exactly are you?",
  "اتصل بيا لما توصل":"Call me when you arrive","الطلب سخن؟":"Is the food hot?",
  "خمس لعشر دقايق بالكتير وأكون عندك، الطريق سالك من الكورنيش.":"Five to ten minutes at most — the Corniche road is clear.",
  "عدّيت ميدان المحطة ومتجه لعنوانك دلوقتي.":"I passed Station Square and I'm heading to your address now.",
  "حاضر، هرن عليك أول ما أوصل تحت العمارة.":"Sure, I'll call you as soon as I'm below your building.",
  "لسه طالع من المتجر سخن، حاطه في الشنطة الحرارية.":"It just left the store hot — it's in the thermal bag.",
  "تمام، وصلتني رسالتك وهرد عليك على طول.":"Got your message — I'll reply right away.",
  "اكتب رسالتك للكابتن…":"Message the captain…","ابعت":"Send",
  "اتنسخ نص تتبع الطلب — ابعته لأي حد":"Tracking text copied — send it to anyone",
  /* profile */
  "ضيف بنانا":"BANANA guest","عميل بنانا":"BANANA customer","الأقصر، مصر":"Luxor, Egypt",
  "في المحفظة · اشحن":"in wallet · top up","نقطة بنانا":"BANANA points","طلب":"orders",
  "عناويني في الأقصر":"My Luxor addresses","تعديل بياناتي":"Edit my details","الإشعارات والعروض":"Notifications & offers",
  "التسعيرة جاهزة":"Quote ready","بيتسعّر":"Being priced","اكسب 25 جنيه":"Earn EGP 25",
  "الوضع الليلي":"Dark mode","مركز الدعم":"Support center","الأسئلة الشائعة":"FAQs","تسجيل الخروج":"Log out",
  "لسه مفيش عناوين":"No addresses yet","ضيف عنوانك عشان الطلب يوصلك أسرع.":"Add your address so orders reach you faster.",
  "+ عنوان جديد":"+ New address","العنوان الافتراضي اتغيّر":"Default address changed",
  "الاسم":"Name","حفظ التعديلات":"Save changes","بياناتك اتحدّثت":"Your details were updated",
  "تسجيل الخروج؟":"Log out?","هترجع لشاشة البداية، وسلتك وطلباتك هيفضلوا محفوظين هنا.":"You'll go back to the start screen; your cart and orders stay saved here.",
  "أيوه، سجّل خروج":"Yes, log out","لا، خلّيني":"No, keep me in",
  "بنانا بيغطي مناطق إيه؟":"Which areas does BANANA cover?",
  "رسوم التوصيل كام؟":"How much is the delivery fee?",
  "20 جنيه، وبتبقى مجانية لو طلبك عدّى 200 جنيه أو استخدمت كود BANANA20.":"EGP 20 — and it's free if your order passes EGP 200 or you use code BANANA20.",
  "أقدر أطلب من أكتر من متجر؟":"Can I order from more than one store?",
  "الطلب الواحد من متجر واحد عشان يوصلك سخن وسريع. خلّص طلبك وابدأ طلب تاني من متجر تاني.":"Each order comes from one store so it arrives hot and fast. Finish it, then start another from a different store.",
  "إزاي أستخدم كود الخصم؟":"How do I use a promo code?",
  "في السلة هتلاقي خانة «كود الخصم» — اكتب BANANA20 للتوصيل المجاني أو LUXOR15 لخصم 15 جنيه، والاتنين بيشتغلوا مع بعض.":"In your cart there's a “Promo code” box — enter BANANA20 for free delivery or LUXOR15 for EGP 15 off. Both work together.",
  "طرق الدفع المتاحة؟":"What payment methods are available?",
  "كاش عند الاستلام، كارت بنكي، أو محفظة بنانا. ونقاطك بتزيد مع كل طلب.":"Cash on delivery, bank card, or BANANA wallet. Your points grow with every order.",
  "الإشعارات":"Notifications","توصيل مجاني النهارده":"Free delivery today",
  "استخدم كود BANANA20 في السلة والتوصيل علينا من أي متجر في الأقصر.":"Use code BANANA20 in your cart and delivery is on us from any Luxor store.",
  "منذ ساعة":"An hour ago","كود LUXOR15 شغال على كل الطلبات، وبيتجمع مع التوصيل المجاني.":"Code LUXOR15 works on every order and stacks with free delivery.",
  "منذ ٣ ساعات":"3 hours ago",
  "مطاعم وسوبر ماركت وكافيهات وصيدليات — من الأقصر للبر الغربي والقرنة.":"Restaurants, supermarkets, cafes and pharmacies — from Luxor to the West Bank and Qurna.",
  "نقاطك بتزيد":"Your points are growing","كل 10 جنيه في طلبك = نقطة بنانا، وبتتضاف تلقائيًا بعد كل طلب.":"Every EGP 10 in your order = 1 BANANA point, added automatically after each order.",
  "علّم الكل كمقروء":"Mark all as read","مفيش إشعارات جديدة":"No new notifications",
  "برونزي":"Bronze","فضي":"Silver","ذهبي":"Gold","نقاط بنانا":"BANANA points",
  /* prescription */
  "صوّر الروشتة وابعتها، والصيدلية هتسعّرها لك صنف صنف قبل ما تدفع أي حاجة.":"Photograph your prescription and send it — the pharmacy prices it item by item before you pay anything.",
  "ارفع صورة الروشتة":"Upload your prescription","صورة واضحة للروشتة كلها، وهنراجعها ونبعت لك التسعيرة.":"A clear photo of the whole prescription — we'll review it and send you the quote.",
  "صورة الروشتة":"Prescription photo","غيّر الصورة":"Change photo","اختار صورة":"Choose a photo","صورة تجريبية":"Demo photo",
  "الصيدلية":"Pharmacy","ملاحظات للصيدلي (اختياري)":"Notes for the pharmacist (optional)",
  "مثال: بديل أرخص لو متاح، أو حساسية من دوا معين…":"e.g. A cheaper alternative if available, or an allergy to a certain medicine…",
  "ابعت الروشتة للتسعير":"Send prescription for pricing","تابع حالة روشتتك":"Track your prescription",
  "الروشتة وصلت الصيدلية — بنسعّرها دلوقتي":"Your prescription reached the pharmacy — pricing it now",
  "تسعيرة روشتتك جاهزة":"Your prescription quote is ready","حالة الروشتة":"Prescription status",
  "بانتظار التسعير":"Awaiting pricing","الصيدلي بيراجع الروشتة وبيجهّز الأسعار":"The pharmacist is reviewing your prescription and preparing prices",
  "تم التسعير":"Priced","راجع الأصناف والأسعار ووافق عشان نكمّل":"Review the items and prices, then approve to continue",
  "الدفع والتجهيز":"Payment & preparation","ادفع وهنجهّز طلبك على طول":"Pay and we'll prepare your order right away",
  "التوصيل":"Delivery","كابتن بنانا هيوصّل الدوا لباب البيت":"Your BANANA captain will deliver the medicine to your door",
  "الكمية":"Qty","أوافق على التسعيرة وادفع ·":"Approve quote & pay ·","رفض التسعيرة":"Reject quote",
  "رفضت التسعيرة — تقدر تبعت روشتة جديدة أو تعدّل ملاحظاتك في أي وقت.":"You rejected the quote — send a new prescription or update your notes any time.",
  "روشتة جديدة":"New prescription",
  "محفظة بنانا فاضية — اشحنها أو اختار طريقة تانية":"Your BANANA wallet is empty — top it up or pick another method",
  "تم تأكيد طلب الروشتة":"Prescription order confirmed",
  /* assistant */
  "اتكلم مع المساعد":"Talk to the assistant","أهلًا، أنا مساعد بنانا":"Hi, I'm the BANANA assistant",
  "دوس على الميك وقول طلبك، أو اختار أمر جاهز تحت. التوصيل الذكي بالصوت والشات.":"Tap the mic and say your order, or pick a ready command below. Smart delivery by voice and chat.",
  "دوس على الميك وقول طلبك، أو اختار أمر جاهز تحت.":"Tap the mic and say your order, or pick a ready command below.",
  "اطلب كشري من مطعم الحسين":"Order koshary from Al-Hussein Restaurant","فين طلبي؟":"Where's my order?",
  "عروض النهارده":"Today's offers","ابعت روشتة طبية":"Send a prescription","اشحن محفظتي":"Top up my wallet",
  "أو اكتب أمرك هنا…":"Or type your command here…","بسمعك… اتكلم":"Listening… speak now",
  "قول مثلًا: اطلب كشري من مطعم الحسين":"Try saying: Order koshary from Al-Hussein Restaurant",
  "ضيف للسلة":"Add to cart","اتضاف الكشري للسلة":"Koshary added to your cart","تتبع":"Track",
  "مفيش طلب شغال دلوقتي":"No active order right now","آخر طلباتك موجودة في صفحة طلباتي.":"Your recent orders are on the My Orders page.",
  "شوف العروض":"See offers","ارفع صورة الروشتة وهنسعّرها لك من صيدلية شريكة.":"Upload a prescription photo and a partner pharmacy will price it.",
  "اشحن":"Top up",
  /* wallet */
  "اتشحنت محفظتك":"Wallet topped up","رجوع لحسابي":"Back to my account","رصيد محفظة بنانا":"BANANA wallet balance",
  "ادفع من المحفظة ووفّر وقت الكاش عند الاستلام":"Pay from your wallet and skip the cash-on-delivery wait",
  "مبلغ الشحن":"Top-up amount","أو مبلغ تاني (جنيه)":"Or another amount (EGP)","مثال: 150":"e.g. 150",
  "فيزا / ماستركارد":"Visa / Mastercard","إنستاباي":"InstaPay","تحويل فوري من حسابك البنكي":"Instant transfer from your bank account",
  "اختار مبلغ الشحن الأول":"Choose a top-up amount first","بنأكد الدفع…":"Confirming payment…",
  /* review */
  "قيّم تجربتك":"Rate your experience","طلبك كان عامل إيه؟":"How was your order?","اختار عدد النجوم":"Pick a star rating",
  "إيه اللي عجبك؟":"What did you like?","الأكل سخن":"Food was hot","توصيل سريع":"Fast delivery","تغليف نضيف":"Clean packaging",
  "سعر مناسب":"Fair price","كابتن ذوق":"Polite captain","طعم ممتاز":"Great taste",
  "تعليقك (اختياري)":"Your comment (optional)","احكي تجربتك باختصار…":"Tell us briefly about your experience…",
  "ابعت التقييم":"Send review","مبسوطين إن التجربة عجبتك":"Glad you enjoyed the experience",
  "شكرًا، هنحسّن اللي ناقص":"Thanks — we'll improve what's missing","آسفين، قولنا إيه اللي حصل":"Sorry about that — tell us what happened",
  "اختار عدد النجوم الأول":"Pick a star rating first",
  /* invite */
  "ادعُ صحابك واكسبوا مع بعض":"Invite friends and earn together",
  "شارك الكود مع صحابك، وكل واحد يستخدمه هياخد توصيل مجاني على طلبه.":"Share the code with your friends — anyone who uses it gets free delivery on their order.",
  "كود الدعوة بتاعك":"Your invite code","واتساب":"WhatsApp","تيليجرام":"Telegram",
  "إزاي بتشتغل؟":"How does it work?","شارك الكود":"Share the code","ابعته لصحابك في الأقصر بأي طريقة تعجبك.":"Send it to your friends in Luxor any way you like.",
  "صديقك يطلب":"Your friend orders","يستخدم الكود في أول طلب والتوصيل يبقى مجاني.":"They use the code on their first order and delivery is free.",
  "تكسب 25 جنيه":"You earn EGP 25","بتتضاف لمحفظة بنانا تلقائيًا بعد توصيل طلبه.":"It's added to your BANANA wallet automatically after their order is delivered.",
  "صديق دعوته":"friends invited","جنيه كسبتها":"EGP earned",
  /* support */
  "فريق بنانا بيرد في دقائق من 10 صباحًا لحد 12 منتصف الليل.":"The BANANA team replies within minutes, 10 AM to midnight.",
  "تذاكرك":"Your tickets","تذكرة جديدة":"New ticket","نوع المشكلة":"Problem type","طلب":"Order","دفع":"Payment",
  "حسابي":"My account","حاجة تانية":"Something else","عنوان المشكلة":"Problem title","مثال: الطلب اتأخر":"e.g. My order was late",
  "التفاصيل":"Details","احكي اللي حصل بالتفصيل…":"Tell us what happened in detail…","ابعت التذكرة":"Send ticket",
  "اكتب عنوان المشكلة وتفاصيلها":"Write the problem title and details","تذكرتك وصلت فريق الدعم":"Your ticket reached the support team",
  "مفتوحة":"Open","تم الحل":"Resolved","اليوم":"Today",
  "استفسار عن ميعاد التوصيل":"Question about delivery time","خصم الكوبون ما ظهرش":"Coupon discount didn't show",
  "أهلًا، طلبي هيوصل إمتى تقريبًا؟":"Hi, when will my order arrive, roughly?",
  "أهلًا بيك! الكابتن في الطريق وهيوصل خلال 15 دقيقة.":"Hi! The captain is on his way and will arrive within 15 minutes.",
  "استخدمت LUXOR15 والخصم ما ظهرش":"I used LUXOR15 and the discount didn't show",
  "تم مراجعة طلبك وإضافة الخصم لمحفظتك. شكرًا لتنبيهنا!":"We reviewed your order and added the discount to your wallet. Thanks for flagging it!",
  "اكتب ردك…":"Write your reply…",
  "وصلتنا رسالتك، بنراجع الموضوع وهنرد عليك هنا في دقائق.":"We got your message — we're looking into it and will reply here within minutes.",
  /* invoice */
  "فاتورة الطلب":"Order invoice","الصنف":"Item","الكمية":"Qty","السعر":"Price","الإجمالي":"Total",
  "رسوم التوصيل والخدمة":"Delivery & service fees","خصم":"Discount","الضريبة":"Tax","شاملة في الأسعار":"Included in prices",
  "الإجمالي المدفوع":"Total paid","شكرًا لطلبك من بنانا — بالهنا والشفا":"Thanks for ordering from BANANA — enjoy your meal",
  "حفظ الفاتورة":"Save invoice","رجوع لطلباتي":"Back to my orders","الفاتورة اتحفظت":"Invoice saved",
  /* misc exact */
  "رجوع":"Back","مجاني":"free","طلبات":"orders","المجموع الفرعي":"Subtotal","جنيه":"EGP","ج":"EGP","د":"min","للواحد":"each","كمية":"Qty"
};
var EN_AREAS = {"الكرنك":"Karnak","مدينة الأقصر":"Luxor City","البر الغربي":"West Bank","البر الغربي (القرنة)":"West Bank (Qurna)","الأقصر":"Luxor","خارج نطاق التوصيل":"Outside delivery range"};
var EN_CATS = {"عناية وجمال":"Beauty & care","مخبوزات":"Bakery","مطاعم":"Restaurants","ماركت":"Market","إلكترونيات ومكتبات":"Electronics & stationery","كافيهات":"Cafes","صيدليات":"Pharmacies","أدوات منزلية":"Home supplies","مطعم":"Restaurant","سوبر ماركت":"Supermarket","كافيه":"Cafe","صيدلية":"Pharmacy","صيدلية 24 ساعة":"24h Pharmacy","هايبر ماركت":"Hypermarket"};
var EN_SECTIONS = ["مشروبات", "حلويات", "توقيع الشيف", "أرز ومكرونة", "أطباق مصرية", "مشويات بلدي", "مقبلات وسلطات", "فطار بلدي", "حلويات بلدية", "ساندوتشات", "مقبلات", "فطار", "مستلزمات أطفال", "عناية بالشعر", "قهوة", "مشروبات باردة", "شاي وأعشاب", "شيشة", "شاي وقهوة", "بقالة وأساسيات", "سناكس وبسكويت", "عناية شخصية ومنزلية", "مياه ومشروبات غازية", "بيض ولحوم ومصنعات", "خضار وفاكهة طازجة", "مستلزمات حيوانات أليفة", "مخبوزات وعيش", "ألبان وأجبان", "مجمدات", "لبن وعصائر", "عناية شخصية", "منظفات ومنزل", "عناية بالفم", "صلصات وبهارات ومربى", "لحوم ودواجن وأسماك طازجة", "من الكتالوج", "أطباق عالمية", "أسماك طازة", "فسيخ ورنجة", "بيتزا", "معجنات", "حلاقة وعناية رجالية", "مسكنات وخوافض حرارة", "إسعافات أولية ومطهرات", "أدوية عيون وأنف وأذن", "غازات وانتفاخ", "أدوية موضعية وكريمات", "معدة وهضم", "أدوية أمراض مزمنة", "مستلزمات طبية", "أجهزة قياس", "عناية بالفم والأسنان", "عناية بالبشرة والشعر", "برد وأنفلونزا", "إسهال وإمساك", "واقي شمس", "صحة جنسية وتنظيم أسرة", "إسعافات أولية", "حساسية", "مسكنات وخافض حرارة", "عناية بالبشرة", "مضادات حيوية", "عناية نسائية وأمومة", "فيتامينات ومكملات", "مشاوي شرقية", "أطباق شرقية", "برجر", "وجبات", "إضافات", "مشويات على الفحم", "أرز وإضافات", "شوربة", "أطباق آسيوية", "سوشي"];
function enArea(s){ return EN_AREAS[s] || s; }
var EN_CUISINES = {"مصري بلدي": "Egyptian", "عالمي": "International", "مأكولات بحرية": "Seafood", "بيتزا وإيطالي": "Pizza & Italian", "كافيه ومشروبات": "Cafe & drinks", "شرقي وحلويات": "Oriental & desserts", "برجر وأمريكي": "Burgers & American", "مشويات على الفحم": "Charcoal grills", "آسيوي": "Asian", "بقالة واحتياجات يومية": "Groceries & essentials", "قهوة وحلويات": "Coffee & desserts", "أدوية وعناية صحية": "Medicine & health care"};
var EN_PATTERNS = [
  [/^(.+) · (Open|Closed)( الآن)? · يفتح (.+)$/, function(m,c,st,now,t){ return (EN_CUISINES[c]||EN_CATS[c]||c) + " · " + st + " · opens " + t.replace("صباحًا","AM").replace("مساءً","PM"); }],
  [/^(.+) · (Open|Closed)( الآن)?$/, function(m,c,st){ return (EN_CUISINES[c]||EN_CATS[c]||c) + " · " + st + (st==="Open" ? " now" : ""); }],
  [/^متجر · دي كل متاجر (.+)$/, function(m,c){ return "stores · that's every " + (EN_CATS[c]||c) + " store"; }],
  [/^متجر · دي كل متاجر الأقصر$/, "stores · that's every store in Luxor"],
  [/^عرضنا أول (\d+) نتيجة — دقّق بحثك أكتر$/, "Showing the first $1 results — narrow your search"],
  [/^الحد الأدنى لطلب (.+) هو (\d+) جنيه — ضيف بـ ([\d,.]+) جنيه كمان$/, "Minimum order at $1 is EGP $2 — add EGP $3 more"],
  [/^(\d+)\s*جديد$/, "$1 new"],
  [/^(\d+)\s*مفتوحة$/, "$1 open"],
  [/^(\d+)\s*نجوم$/, function(m,n){ return n + (n==="1" ? " star" : " stars"); }],
  [/^رقم\s*(\d+)$/, "Digit $1"],
  [/^([\d-]+)\s*د$/, "$1 min"],
  [/^(\d[\d,.]*)\s*جنيه$/, "$1 EGP"],
  [/^(\d[\d,.]*)\s*ج$/, "$1 EGP"],
  [/^أمس · (\d+:\d+) م$/, "Yesterday · $1 PM"],
  [/^أمس · (\d+:\d+) ص$/, "Yesterday · $1 AM"],
  [/^السبت · (\d+:\d+) ص$/, "Saturday · $1 AM"],
  [/^السبت · (\d+:\d+) م$/, "Saturday · $1 PM"],
  [/^منذ (\d+) دقيقة$/, "$1 minutes ago"],
  [/^نسخ (BANANA20|LUXOR15)$/, "Copy $1"],
  [/^انسخ (BANANA20|LUXOR15)$/, "Copy $1"],
  [/^الكود (\S+) جاهز — الصقه في السلة$/, "Code $1 is ready — paste it in your cart"],
  [/^الكود (\S+) اتنسخ$/, "Code $1 copied"],
  [/^تم إرسال الكود إلى (\d+)$/, "Code sent to $1"],
  [/^بعتنا كود جديد على (\d+)$/, "We sent a new code to $1"],
  [/^اتشحنت المحفظة بـ ([\d,.]+) جنيه$/, "Wallet topped up with EGP $1"],
  [/^اشحن ([\d,.]+) جنيه$/, "Top up EGP $1"],
  [/^تم تسجيل تقييمك (\d) من 5$/, "Your rating of $1 out of 5 was saved"],
  [/^رصيدك: ([\d,.]+) جنيه$/, "Your balance: EGP $1"],
  [/^رصيدك الحالي ([\d,.]+) جنيه\.$/, "Your current balance is EGP $1."],
  [/^محفظة بنانا \+ كاش ([\d,.]+) جنيه عند الاستلام$/, "BANANA wallet + EGP $1 cash on delivery"],
  [/^اتحفظ عنوان «(.+)»$/, "Address “$1” saved"],
  [/^اتحددت منطقتك: (.+)$/, function(m,a){ return "Your area was set to: " + enArea(a); }],
  [/^المنطقة: (.+)$/, function(m,a){ return "Area: " + enArea(a); }],
  [/^نقطة محددة على الخريطة — (.+)، الأقصر$/, function(m,a){ return "Pinned on the map — " + enArea(a) + ", Luxor"; }],
  [/^التوصيل إلى (.+)$/, function(m,a){ return "Delivering to " + enArea(a); }],
  [/^(\d+) متجر$/, "$1 stores"],
  [/^سجّل برقم موبايلك عشان تطلب من (\d+) متجر في الأقصر وتتابع طلبك لحظة بلحظة\.$/, "Sign in with your mobile number to order from $1 stores in Luxor and track your order live."],
  [/^من (\d+) متجر في الأقصر والبر الغربي والقرنة\.$/, "From $1 stores across Luxor, the West Bank and Qurna."],
  [/^الأقصر والبر الغربي والقرنة، بـ(\d+) متجر: مطاعم وسوبر ماركت وهايبر ماركت وكافيهات وصيدليات\.$/, "Luxor, the West Bank and Qurna, with $1 stores: restaurants, supermarkets, hypermarkets, cafes and pharmacies."],
  [/^(\d+) متجر في الأقصر$/, "$1 stores in Luxor"],
  [/^من غير حد أدنى للطلب، ومن كل متاجر الأقصر الـ(\d+)\.$/, "No order minimum, from all $1 Luxor stores."],
  [/^طلبك مجدول: (.+)$/, function(m,a){ return "Your order is scheduled: " + (EN_DICT[a] || a); }],
  [/^ملقيناش «(.+)»$/, "We couldn't find “$1”"],
  [/^تمام! هنبعت لك إشعار أول ما (.+) يفتح (.+)$/, function(m,n,t){ return "Done! We'll notify you as soon as " + n + " opens at " + t.replace("صباحًا","AM").replace("مساءً","PM"); }],
  [/^المتجر مغلق دلوقتي — بيفتح ([^.]+)$/, function(m,t){ return "This store is closed now — opens " + t.replace("صباحًا","AM").replace("مساءً","PM"); }],
  [/^المتجر مغلق — بيفتح (.+)$/, function(m,t){ return "Store closed — opens " + t.replace("صباحًا","AM").replace("مساءً","PM"); }],
  [/^المتجر مغلق دلوقتي — بيفتح (.+)\. تقدر تتصفح المنيو، بس الطلب هيتفعّل وقت ما يفتح\.$/,
    function(m,t){ return "This store is closed now — it opens at " + t.replace("صباحًا","AM").replace("مساءً","PM") + ". You can browse the menu; ordering unlocks when it opens."; }],
  [/^يفتح (.+)$/, function(m,t){ return "opens " + t.replace("صباحًا","AM").replace("مساءً","PM"); }],
  [/^(مطعم|سوبر ماركت|كافيه|صيدلية|هايبر ماركت) · (Open|Closed)( الآن)? · يفتح (.+)$/,
    function(m,c,st,now,t){ return EN_CATS[c] + " · " + st + " · opens " + t.replace("صباحًا","AM").replace("مساءً","PM"); }],
  [/^(مطعم|سوبر ماركت|كافيه|صيدلية|هايبر ماركت) · (Open|Closed)( الآن)?$/,
    function(m,c,st){ return EN_CATS[c] + " · " + st + (st==="Open" ? " now" : ""); }],
  [/^(مطعم|سوبر ماركت|كافيه|صيدلية|هايبر ماركت) · (الكرنك|مدينة الأقصر|البر الغربي)، الأقصر$/,
    function(m,c,a){ return EN_CATS[c] + " · " + enArea(a) + ", Luxor"; }],
  [/^(.+) — (الكرنك|مدينة الأقصر|البر الغربي)(، الأقصر)?$/,
    function(m,addr,a){ return addr + " — " + enArea(a); }],
  [/^(.+) — (الكرنك|مدينة الأقصر|البر الغربي) · توصيل ([\d-]+) د$/,
    function(m,addr,a,eta){ return addr + " — " + enArea(a) + " · delivery " + eta + " min"; }],
  [/^(.+) — (الكرنك|مدينة الأقصر|البر الغربي) · توصيل$/,
    function(m,addr,a){ return addr + " — " + enArea(a) + " · delivery "; }],
  [/^البيت · (الكرنك|مدينة الأقصر|البر الغربي)$/, function(m,a){ return "Home · " + enArea(a); }],
  [/^(.+) · (الكرنك|مدينة الأقصر|البر الغربي)$/, function(m,label,a){ return (EN_DICT[label]||label) + " · " + enArea(a); }],
  [/^(Order again|اطلب تاني) من (.+)$/, "Order again from $2"],
  [/^رجّعنا طلبك للسلة من (.+)$/, "We put your order back in the cart from $1"],
  [/^اتضاف للسلة من (.+)$/, "Added to your cart from $1"],
  [/^شكرًا! تقييمك وصل لـ (.+)$/, "Thanks! Your review reached $1"],
  [/^قيّم طلبك من (.+)$/, "Rate your order from $1"],
  [/^تسعيرة (.+)$/, "Quote from $1"],
  [/^الحد الأدنى لطلب (.+):$/, "Minimum order for $1:"],
  [/^ضيف بـ$/, "Add"],
  [/^([\d,.]+) (EGP|جنيه) للواحد$/, "$1 EGP each"],
  [/^كمان عشان طلبك يبقى جاهز\.$/, "more so your order is ready to go."],
  [/^التوصيل مجاني بكود BANANA20$/, "Delivery is free with code BANANA20"],
  [/^مبروك! طلبك عدّى 200 جنيه والتوصيل$/, "Congrats! Your order passed EGP 200, so delivery is"],
  [/^بكود BANANA20$/, "with code BANANA20"],
  [/^كمان والتوصيل يبقى مجاني$/, "more and delivery becomes free"],
  [/^ضيف منتجات بـ$/, "Add"],
  [/^سلتك فيها (\d+) منتج من$/, "Your cart has $1 items from"],
  [/^\. الطلب بيكون من متجر واحد، فلو ضفت من$/, ". Each order is from one store, so adding from"],
  [/^هنفضّي السلة الحالية\.$/, "will clear your current cart."],
  [/^لا، كمّل من (.+)$/, "No, continue with $1"],
  [/^(.+) بيجهّز طلبك دلوقتي، وكابتن بنانا هيتحرك بيه على (.+)\.$/,
    function(m,n,addr){ var a=addr.replace("البيت","Home"); Object.keys(EN_AREAS).forEach(function(k){ a=a.split(k).join(EN_AREAS[k]); }); return n + " is preparing your order now, and your BANANA captain will head to " + a + "."; }],
  [/^(.+) استلم طلبك · الآن$/, "$1 received your order · Now"],
  [/^الطلب بيتحضّر · بعد حوالي (\d+) دقائق$/, "Being prepared · in about $1 min"],
  [/^كابتن بنانا في الطريق إليك · بعد حوالي (\d+) دقيقة$/, "Your BANANA captain is on the way · in about $1 min"],
  [/^بالهنا والشفا · خلال (\d+) دقيقة$/, "Enjoy your meal · within $1 min"],
  [/^من (.+) \((الكرنك|مدينة الأقصر|البر الغربي)\) إلى (.+)\.$/,
    function(m,n,a,to){ return "From " + n + " (" + enArea(a) + ") to " + to.replace("البيت","Home").replace("عنوانك","your address") + "."; }],
  [/^الكابتن على بُعد$/, "The captain is"],
  [/^طلبك (.+) في الطريق$/, "Your order $1 is on its way"],
  [/^من (.+) — تابع الكابتن لحظة بلحظة\.$/, "From $1 — track your captain live."],
  [/^BANANA20 توصيل مجاني · LUXOR15 خصم 15 جنيه\.$/, "BANANA20 free delivery · LUXOR15 EGP 15 off."],
  [/^تمام، سمعتك: «(.+)»\. جرّب تقول: اطلب كشري، فين طلبي، أو عروض النهارده\.$/,
    "Got it: “$1”. Try saying: order koshary, where's my order, or today's offers."],
  [/^ضفنا$/, "We added"],
  [/^— رصيدك دلوقتي$/, "— your balance is now"],
  [/^وتقدر تدفع بيه في أي طلب\.$/, "and you can pay with it on any order."],
  [/^نص الدعوة جاهز — الصقه في (.+)$/, function(m,a){ return "Invite text is ready — paste it in " + (EN_DICT[a]||a); }],
  [/^(.+) · (الآن|أمس|اليوم) · فريق دعم بنانا$/,
    function(m,c,w){ return (EN_DICT[c]||c) + " · " + (EN_DICT[w]||w) + " · BANANA support team"; }],
  [/^بنانا · فاتورة طلب$/, "BANANA · Order invoice"],
  [/^(.+) · (.+) — (الكرنك|مدينة الأقصر|البر الغربي|Karnak|Luxor City|West Bank)$/,
    function(m,w,n,a){ return (EN_DICT[w]||w) + " · " + n + " — " + enArea(a); }],
  [/^فاضل$/, ""],
  [/^نقطة وتوصل لمستوى (.+)\. كل 10 جنيه في طلبك = نقطة\.$/,
    function(m,t){ return "points to reach " + (EN_DICT[t]||t) + " level. Every EGP 10 in your order = 1 point."; }],
  [/^مستوى (.+)$/, function(m,t){ return (EN_DICT[t]||t) + " level"; }],
  [/^وصلت لأعلى مستوى — استمتع بمزايا الذهبي في كل طلب\.$/, "You've reached the top level — enjoy Gold perks on every order."],
  [/^مفيش متاجر في قسم (.+) في (.+) دلوقتي\.$/,
    function(m,c,a){ return "No stores in " + (EN_CATS[c]||c) + " in " + enArea(a) + " right now."; }],
  [/^مفيش متاجر في قسم (.+) دلوقتي\.$/, function(m,c){ return "No stores in " + (EN_CATS[c]||c) + " right now."; }],
  [/^مفيش متاجر في (.+) دلوقتي\.$/, function(m,a){ return "No stores in " + enArea(a) + " right now."; }],
  [/^مفيش متاجر دلوقتي\.$/, "No stores right now."],
  [/^جرّب منطقة أو قسم تاني\.$/, "Try another area or category."],
  [/^مواعيد العمل$/, "Opening hours"],
  [/^(.+) · التوصيل ([\d-]+) د$/, function(m,h,eta){ return (EN_DICT[h]||h) + " · delivery " + eta + " min"; }],
  [/^(EGP|جنيه) — ولو طلبك أقل هننبّهك في السلة$/, "EGP — if your order is below it, we'll flag it in your cart"],
  [/^(EGP|جنيه)، ومجانية فوق$/, "EGP, free over"],
  [/^(EGP|جنيه) أو بكود BANANA20$/, "EGP or with code BANANA20"],
  [/^من 5 في بنانا$/, "out of 5 on BANANA"],
  [/^طلب بنانا (\S+) من (.+) في الطريق — تابع وصوله معايا\.$/, "My BANANA order $1 from $2 is on its way — track it with me."],
  [/^جرّب بنانا! استخدم كود (\S+) والتوصيل مجاني على أول طلب\.$/, "Try BANANA! Use code $1 for free delivery on your first order."]
];
function enTranslate(str){
  if (!str || !/[\u0600-\u06FF]/.test(str)) return str;
  var trimmed = str.trim();
  if (Object.prototype.hasOwnProperty.call(EN_DICT, trimmed)){
    return str.replace(trimmed, EN_DICT[trimmed]);
  }
  var out = trimmed, changed = false;
  for (var i = 0; i < EN_PATTERNS.length; i++){
    var re = EN_PATTERNS[i][0], rep = EN_PATTERNS[i][1];
    if (re.test(out)){ out = out.replace(re, rep); changed = true; }
  }
  /* composite: "from <store> · <section> · <area>" in product sheet */
  if (/^من /.test(out)){
    out = out.replace(/^من /, "From ");
    EN_SECTIONS.forEach(function(sec){ if (EN_DICT[sec]) out = out.split(" · " + sec).join(" · " + EN_DICT[sec]); });
    Object.keys(EN_AREAS).forEach(function(a){ out = out.split(" · " + a).join(" · " + EN_AREAS[a]); });
    changed = true;
  }
  /* composite: "<store> · <section>" in search results */
  EN_SECTIONS.forEach(function(sec){
    if (EN_DICT[sec] && out.endsWith(" · " + sec)){ out = out.slice(0, -sec.length) + EN_DICT[sec]; changed = true; }
  });
  if (!changed) return str;
  /* leftover generic UI words inside an already-translated string */
  out = out.replace(/جنيه/g, "EGP").replace(/الأقصر/g, "Luxor").replace(/بنانا/g, "BANANA")
           .replace(/،/g, ",").replace(/دقائق/g, "min").replace(/دقيقة/g, "min");
  return str.replace(trimmed, out);
}
var EN_ATTRS = ["placeholder","aria-label","alt","title"];
function enTranslateTree(root){
  if (S.lang !== "en" || !root) return;
  var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  var nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  nodes.forEach(function(n){
    var v = enTranslate(n.nodeValue);
    if (v !== n.nodeValue) n.nodeValue = v;
  });
  if (root.querySelectorAll){
    root.querySelectorAll("*").forEach(function(el){
      EN_ATTRS.forEach(function(a){
        if (el.hasAttribute && el.hasAttribute(a)){
          var v = enTranslate(el.getAttribute(a));
          if (v !== el.getAttribute(a)) el.setAttribute(a, v);
        }
      });
    });
  }
}
var enStageOriginals = null;
function enSyncStage(){
  var els = document.querySelectorAll(".stage-hint,.stage-side");
  if (!enStageOriginals){
    enStageOriginals = [];
    els.forEach(function(el){ enStageOriginals.push({el:el, html:el.innerHTML}); });
  }
  if (S.lang === "en"){
    els.forEach(function(el){ enTranslateTree(el); });
    document.title = "BANANA";
  } else {
    enStageOriginals.forEach(function(o){ if (o.el.innerHTML !== o.html) o.el.innerHTML = o.html; });
    document.title = "بنانا — BANANA";
  }
}
var enObserver = null, enBusy = false;
function enObserve(){
  if (enObserver) enObserver.disconnect();
  enObserver = new MutationObserver(function(muts){
    if (enBusy) return;
    enBusy = true;
    enObserver.disconnect();
    try {
      enSyncStage();
      if (S.lang === "en"){
        muts.forEach(function(m){
          if (m.type === "characterData" && m.target.parentNode) enTranslateTree(m.target.parentNode);
          m.addedNodes && m.addedNodes.forEach(function(n){
            if (n.nodeType === 1) enTranslateTree(n);
            else if (n.nodeType === 3 && n.parentNode) enTranslateTree(n.parentNode);
          });
          if (m.type === "attributes" && m.target.nodeType === 1) enTranslateTree(m.target);
        });
      }
    } finally {
      enBusy = false;
      enObserver.observe(document.body, {childList:true, subtree:true, characterData:true,
        attributes:true, attributeFilter:EN_ATTRS});
    }
  });
  enObserver.observe(document.body, {childList:true, subtree:true, characterData:true,
    attributes:true, attributeFilter:EN_ATTRS});
}
enObserve();
