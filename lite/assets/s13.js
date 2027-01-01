
/* ===== cycle: exact product photos + voice order + tracking reorder + cart nutrition ===== */
(function(){
"use strict";
const L=(ar,en)=>S.lang==="ar"?ar:en;
S.itemNotes=S.itemNotes||{};
try{Object.assign(EN_DICT,{"طلب صوتي":"Voice order"});}catch(e){}

/* --- 1) exact photo re-match by filename keywords (everywhere) --- */
const IMG_EXACT={"آيس أمريكانو": "images_01_iced_americano_01", "آيس سبانيش لاتيه": "images_ncf_008_iced_spanish_latte_01", "آيس شوكليت": "images_ncf_010_iced_chocolate_01", "آيس كراميل ماكياتو": "images_ecf_002_iced_caramel_macchiato_01", "آيس كريم": "images_rs_001_ice_cream_01", "آيس كريم أخضر": "images_rs_002_green_ice_cream_01", "آيس لاتيه": "images_02_iced_latte_01", "آيس ماتشا لاتيه": "images_ncf_009_iced_matcha_latte_01", "أرز أبيض": "images_rs_003_white_rice_01", "أرز بشعرية": "images_rs_005_vermicelli_rice_01", "أرز صيادية": "images_rs_006_sayadiyah_rice_01", "أرز معمر باللبن": "images_rs_007_baked_milk_rice_01", "أرز مقلي بالجمبري": "images_rs_008_shrimp_fried_rice_01", "أرز مقلي بالفراخ": "images_rs_009_chicken_fried_rice_01", "أصابع موتزاريلا": "images_rs_011_mozzarella_sticks_01", "أم علي": "images_rs_012_om_ali_01", "أمريكانو": "americano-hot", "أومليت": "images_04_omelette_01", "أومليت جبنة": "images_04_omelette_01", "إسبريسو": "images_05_espresso_01", "بابا غنوج": "images_rs_014_baba_ghanoush_01", "باستا أرابياتا": "images_rs_015_pasta_arrabbiata_01", "باستا ألفريدو": "images_rs_016_pasta_alfredo_01", "بامية باللحمة": "images_rs_017_okra_with_beef_01", "بان كيك": "pancakes", "براوني": "images_07_brownie_01", "برجر بيف بيكون": "images_rs_020_beef_bacon_burger_01", "برجر فراخ": "images_rs_021_chicken_burger_01", "برجر لحم أنجوس": "images_rs_022_angus_beef_burger_01", "بروسكيتا": "images_rs_023_bruschetta_01", "بسبوسة": "images_rs_024_basbousa_01", "بطاطس بالجبنة": "images_rs_025_cheese_fries_01", "بطاطس حارة": "images_rs_026_spicy_potatoes_01", "بطاطس محمرة": "french-fries", "بطاطس مقلية": "french-fries", "بف باستري فراخ": "images_rs_030_chicken_puff_pastry_01", "بقلاوة": "images_rs_031_baklava_01", "بلطي مشوي": "grilled-tilapia", "بلطي مقلي": "fried-tilapia", "بوري مشوي": "grilled-mullet", "بيبسي": "images_sm_013_pepsi_cola_01", "بيتزا أربع أجبان": "images_nrs_021_four_cheese_pizza_01", "بيتزا بسطرمة": "images_rs_036_pastrami_pizza_01", "بيتزا بيبروني": "images_nrs_019_pepperoni_pizza_01", "بيتزا تشيكن رانش": "images_nrs_020_chicken_ranch_pizza_01", "بيتزا خضار": "images_rs_037_veggie_pizza_01", "بيتزا سجق": "images_rs_038_sausage_pizza_01", "بيتزا سيفود": "images_rs_039_seafood_pizza_01", "بيتزا فراخ": "images_rs_040_chicken_pizza_01", "بيتزا مشكل بنانا": "images_rs_041_banana_mix_pizza_01", "بيض بالبسطرمة": "eggs-pastrami", "تبولة": "images_rs_043_tabbouleh_01", "تشيز برجر": "images_rs_044_cheeseburger_01", "تشيز كيك": "images_rs_045_cheesecake_01", "تشيكن كوردن بلو": "images_rs_046_chicken_cordon_bleu_01", "تمر هندي": "tamarind-drink", "توست أفوكادو": "images_09_avocado_toast_01", "تيراميسو": "images_ncf_023_tiramisu_01", "جبنة بالطماطم": "cheese-tomato", "جمبري بالثوم": "images_rs_051_garlic_shrimp_01", "جمبري مشوي": "images_rs_052_grilled_shrimp_01", "حلقات بصل": "images_rs_053_onion_rings_01", "حمام محشي": "images_rs_054_stuffed_pigeon_01", "حمام مشوي": "images_rs_055_grilled_pigeon_01", "حمص بالطحينة": "images_rs_056_hummus_tahini_01", "دبل إسبريسو": "images_10_double_espresso_01", "دبل تشيز": "images_rs_057_double_cheeseburger_01", "دجاج بالكاجو": "images_rs_058_cashew_chicken_01", "دجاج حلو وحار": "images_rs_059_sweet_and_sour_chicken_01", "دنيس مشوي": "grilled-seabream", "رز بلبن": "images_rs_061_rice_pudding_01", "رقاق باللحمة المفرومة": "images_rs_062_goulash_meat_pie_01", "رنجة": "salted-fish", "ريد فيلفيت كيك": "images_ecf_016_red_velvet_cake_01", "ريزوتو فراخ": "images_rs_064_chicken_risotto_01", "ريش ضاني": "images_rs_065_lamb_chops_01", "سالمن رول": "sushi-rolls", "ساندوتش برجر": "images_rs_067_burger_sandwich_01", "ساندوتش تونة": "images_11_tuna_sandwich_01", "ساندوتش جبنة": "images_12_cheese_sandwich_01", "ساندوتش جبنة مشوية": "images_ers_013_garlic_cheese_bread_01", "ساندوتش سجق شرقي": "images_nrs_006_oriental_sausage_sandwich_01", "ساندوتش شاورما فراخ": "images_rs_070_chicken_shawarma_sandwich_01", "ساندوتش شاورما لحم": "images_rs_071_beef_shawarma_sandwich_01", "ساندوتش فاهيتا": "chicken-fajita", "سبانيش لاتيه ساخن": "images_ecf_005_hot_spanish_latte_01", "سبرينج رول": "images_rs_073_spring_rolls_01", "سبيط": "calamari", "ستيك لحم": "images_rs_075_beef_steak_01", "سحلب بالمكسرات": "images_ncf_016_sahlab_nuts_01", "سلطة بلدي": "images_rs_076_baladi_salad_01", "سلطة خضرا": "images_rs_077_green_salad_01", "سلطة خضرا بالجبنة": "images_rs_078_green_salad_cheese_01", "سلطة سيزر": "images_rs_079_caesar_salad_01", "سمبوسة خضار": "images_rs_080_veggie_sambousek_01", "سموزي توت": "images_ncf_006_berry_smoothie_01", "سموزي فراولة": "images_ncf_005_strawberry_smoothie_01", "سموزي مانجو": "images_ncf_004_mango_smoothie_01", "شاورما فراخ": "images_rs_081_chicken_shawarma_01", "شاورما لحم": "images_rs_082_beef_shawarma_01", "شاي": "images_13_tea_01", "شاي أخضر": "images_14_green_tea_01", "شاي بالنعناع": "images_ecf_008_mint_tea_01", "شاي بلدي": "images_13_tea_01", "شاي كرك": "images_ecf_006_karak_chai_01", "شكشوكة مصرية": "images_ers_014_shakshuka_01", "شوربة توم يم": "images_rs_086_tom_yum_soup_01", "شوربة سيفود": "images_rs_087_seafood_soup_01", "شوربة فراخ": "images_rs_088_chicken_noodle_soup_01", "شوربة كريمة مشروم": "images_rs_089_mushroom_cream_soup_01", "شوربة لحم": "images_rs_090_beef_vegetable_soup_01", "شوربة لسان عصفور": "images_rs_091_orzo_soup_01", "شوكولاتة فوندان": "images_rs_092_chocolate_fondant_01", "شيش طاووق": "images_rs_093_shish_tawook_01", "شيشة تفاحتين": "images_15_shisha_double_apple_01", "شيشة عنب": "images_16_shisha_grape_01", "شيشة ليمون نعناع": "shisha-lemon-mint", "طاجن بطاطس باللحمة": "images_rs_094_beef_potato_casserole_01", "طبق مملحات مشكل": "salted-fish", "طحينة": "images_rs_096_tahini_01", "طحينة بلدي": "images_rs_097_baladi_tahini_01", "طرب": "images_rs_098_tarb_kebab_01", "طعمية": "images_22_ful_taameya_01", "عرقسوس": "licorice-drink", "عصير برتقال": "images_18_orange_juice_01", "عصير بطيخ فريش": "watermelon-juice", "عصير جوافة فريش": "guava-juice", "عصير طازج": "fresh-juice", "عصير ليمون": "images_31_lemon_mint_01", "عصير مانجو": "images_19_mango_juice_01", "عيش بلدي": "images_nsm_011_baladi_bread_01", "فتة باللحمة": "images_rs_105_fattah_meat_01", "فتوش": "images_rs_106_fattoush_salad_01", "فرابيه": "images_20_frappe_01", "فرخة كاملة": "images_rs_107_whole_grilled_chicken_01", "فرخة مشوية": "images_rs_108_grilled_chicken_01", "فسيخ": "salted-fish", "فطير شرقي محشي لحمة": "images_nrs_009_savory_meat_feteer_01", "فطيرة جبنة": "feteer-cheese", "فطيرة سجق": "images_nrs_009_savory_meat_feteer_01", "فلات وايت": "flat-white", "فول مدمس": "images_22_ful_taameya_01", "فول وطعمية": "images_22_ful_taameya_01", "فيش اند تشيبس": "images_rs_113_fish_and_chips_01", "فيليه فراخ بالكريمة": "images_rs_114_creamy_chicken_fillet_01", "قرفة باللبن": "images_ncf_017_cinnamon_milk_01", "قشر بياض": "images_rs_113_fish_and_chips_01", "قهوة أمريكانو": "americano-hot", "قهوة تركي": "turkish-coffee", "كابتشينو": "images_24_cappuccino_01", "كاليفورنيا رول": "sushi-rolls", "كاليماري مقلي": "calamari", "كباب حلبي": "images_rs_120_aleppo_kebab_01", "كباب لحم": "images_rs_121_meat_kebab_01", "كباب وكفتة": "images_rs_122_kebab_kofta_01", "كبة مقلية": "images_rs_123_fried_kubba_01", "كركديه": "images_25_karkadeh_01", "كرواسون": "images_26_croissant_01", "كرواسون جبنة": "cheese-croissant", "كرواسون شوكولاتة": "images_27_chocolate_croissant_01", "كريب فواكه": "images_ecf_014_fruit_crepe_01", "كريم بروليه": "images_rs_127_creme_brulee_01", "كشري باللحمة": "images_rs_128_koshary_meat_01", "كشري مصري": "images_nrs_001_egyptian_koshary_01", "كفتة": "images_rs_122_kebab_kofta_01", "كلاسيك برجر": "images_rs_130_classic_burger_01", "كلوب ساندوتش": "images_28_club_sandwich_01", "كنافة نابلسية": "images_rs_132_kunafa_01", "كوارع": "images_rs_133_kawareh_01", "كولا": "cola_2", "كيك شوكولاتة": "images_29_chocolate_cake_01", "لاتيه": "latte", "ليمون بالنعناع": "images_31_lemon_mint_01", "مارجريتا": "images_rs_137_margherita_pizza_01", "متبل": "images_rs_138_mutabbal_01", "مجبوس جمبري": "images_rs_139_shrimp_machboos_01", "محشي مشكل": "images_rs_140_stuffed_vegetables_01", "مخلل": "images_rs_141_pickles_01", "مخلل مشكل": "images_rs_142_mixed_pickles_01", "مسقعة بالبشاميل": "images_rs_143_moussaka_01", "مقلوبة فراخ": "images_rs_144_chicken_maqluba_01", "مكرونة بالصلصة": "images_rs_145_tomato_pasta_01", "مكرونة بشاميل": "images_rs_146_pasta_bechamel_01", "ملوحة": "salted-fish", "ملوخية بالفراخ": "images_rs_148_molokhia_chicken_01", "منسف لحم": "images_rs_149_lamb_mansaf_01", "مهلبية": "images_rs_150_muhallebi_01", "موتشي": "images_rs_151_mochi_01", "موكا": "images_ncf_007_iced_mocha_01", "مولتن كيك بالآيس كريم": "images_ecf_015_molten_cake_ice_cream_01", "موهيتو كلاسيك": "images_ncf_001_classic_mojito_01", "مياه": "images_33_water_01", "مياه معدنية": "images_33_water_01", "ميلك شيك": "images_34_milkshake_01", "ميلك شيك أوريو": "images_ecf_010_oreo_milkshake_01", "ميلك شيك فانيليا": "images_ecf_013_vanilla_milkshake_01", "ميلك شيك فراولة": "images_ecf_012_strawberry_milkshake_01", "ميلك شيك لوتس": "images_ecf_011_lotus_milkshake_01", "نسكافيه": "images_35_nescafe_01", "نعناع": "images_ecf_008_mint_tea_01", "نودلز جمبري": "images_rs_155_shrimp_noodles_01", "نودلز فراخ": "images_rs_156_chicken_noodles_01", "هوت شوكليت": "images_ncf_015_hot_chocolate_01", "وافل لوتس": "images_ncf_021_lotus_waffle_01", "وايت موكا ساخنة": "images_ecf_004_iced_white_mocha_01", "وجبة دبل": "images_rs_057_double_cheeseburger_01", "وجبة فراخ": "images_rs_158_chicken_burger_meal_01", "وجبة كلاسيك": "images_rs_130_classic_burger_01", "ينسون": "images_37_anise_01", "كبدة إسكندراني": "images_nrs_005_alexandrian_liver_plate_01", "حواوشي": "images_nrs_002_baladi_hawawshi_01", "ممبار": "images_ers_001_egyptian_mombar_01", "كباب حلة": "images_ers_003_kebab_halla_01", "طاجن عكاوي": "images_ers_002_oxtail_tagine_01", "سمبوسة لحمة": "images_ers_008_meat_sambousek_01", "سمبوسة جبنة": "images_ers_009_cheese_sambousek_01", "لازانيا لحم": "images_ers_006_beef_lasagna_01", "مكرونة نجرسكو": "images_ers_005_negresco_pasta_01", "كنافة مانجو": "images_ers_018_mango_kunafa_01", "قطايف بالقشطة": "images_ers_019_qatayef_cream_01", "سلطة كول سلو": "images_nrs_023_coleslaw_salad_01", "ثومية": "images_nrs_022_toumeya_garlic_dip_01", "مشويات مشكلة": "images_rs_160_mixed_grill_meal_01", "كفتة داوود باشا": "images_ers_004_dawood_basha_kofta_01", "شوربة عدس": "images_ers_015_lentil_soup_01", "ملوخية سادة": "images_ers_016_plain_molokhia_bowl_01", "إسكالوب بانيه": "images_nrs_015_escalope_pane_pasta_01", "كريب فراخ مقرمشة": "images_nrs_011_crispy_chicken_crepe_01", "كريب شاورما": "images_nrs_012_shawarma_crepe_01", "فتة شاورما فراخ": "images_nrs_014_chicken_shawarma_fatteh_01", "طاجن مكرونة بالفراخ": "images_nrs_010_chicken_pasta_tagine_01", "مكرونة بصوص أبيض": "images_nrs_018_chicken_white_sauce_pasta_01", "ستربس فراخ مقرمشة": "images_nrs_016_crispy_chicken_strips_01", "ساندوتش كبدة إسكندراني": "images_nrs_004_alexandrian_liver_sandwich_01", "لحم بالبروكلي": "images_rs_135_beef_broccoli_01", "دوناتس شوكولاتة": "images_ncf_025_chocolate_donuts_01", "ماكرون فرنسي": "images_ecf_020_french_macarons_01", "كوكيز شوكولاتة": "images_ecf_018_chocolate_chip_cookies_01", "إكلير شوكولاتة": "images_ecf_019_chocolate_eclair_01", "كيك جزر": "images_ecf_017_carrot_cake_01", "سينابون": "images_ncf_024_cinnamon_roll_01", "كريب نوتيلا": "images_ncf_022_sweet_nutella_crepe_01", "وافل نوتيلا": "images_ncf_020_nutella_waffle_01", "موهيتو فراولة": "images_ncf_002_strawberry_mojito_01", "موهيتو باشن فروت": "images_ncf_003_passion_fruit_mojito_01", "كولد برو": "images_ncf_011_cold_brew_01", "سحلب شوكولاتة": "images_ecf_009_chocolate_sahlab_01", "عصير أفوكادو بالعسل": "images_ncf_014_avocado_honey_juice_01", "كراميل ماكياتو ساخن": "images_ecf_001_hot_caramel_macchiato_01", "ماتشا لاتيه ساخن": "images_ncf_019_hot_matcha_latte_01", "تينيدرز فراخ": "images_rs_010_chicken_tenders_01", "فانتا برتقال": "orange-soda", "جبنة اسطنبولي دومتي": "istanboli-cheese", "حليب أطفال بيبي لاك 2": "baby-formula-2", "فاهيتا فراخ": "chicken-fajita", "عصير بطيخ": "watermelon-juice", "عصير جوافة": "guava-juice", "شوكولاتات": "chocolates", "كرتونة بيض": "egg-carton", "بيض أبيض كرتونة 30 بيضة": "egg-carton"};
STORES.forEach(s=>s.products.forEach(p=>{
  if(IMG_EXACT[p.name] && !p.img) p.img=""; /* real product photo comes from the menu API */
}));

/*VOICE-PARSER-START*/
const VOICE_ALIASES=[
 ["قهوة تركي","turkish coffee",["قهوة تركي"]],
 ["جبنة بالطماطم","cheese with tomato",["جبنة بالطماطم"]],
 ["ساندوتش جبنة","cheese sandwich",["ساندوتش جبنة"]],
 ["عصير مانجو","mango juice",["عصير مانجو"]],
 ["عصير برتقال","orange juice",["عصير برتقال"]],
 ["ميلك شيك","milkshake",["ميلك شيك"]],
 ["آيس كريم","ice cream",["آيس كريم"]],
 ["تشيز كيك","cheesecake",["تشيز كيك"]],
 ["تمر هندي","tamarind",["تمر هندي"]],
 ["عرقسوس","licorice",["عرقسوس"]],
 ["برجر","burger",["برجر"]],
 ["بيبسي","pepsi",["بيبسي","كولا"]],
 ["كولا","cola",["كولا","بيبسي"]],
 ["كشري","koshary",["كشري"]],
 ["بيتزا","pizza",["بيتزا"]],
 ["بطاطس","fries",["بطاطس مقلية","بطاطس"]],
 ["شاورما فراخ","chicken shawarma",["شاورما فراخ"]],
 ["شاورما","shawarma",["شاورما"]],
 ["كفتة","kofta",["كفتة"]],
 ["كباب","kebab",["كباب"]],
 ["فرخة مشوية","grilled chicken",["فرخة مشوية","فرخة كاملة"]],
 ["فراخ","chicken",["فرخة مشوية","شيش طاووق","برجر فراخ"]],
 ["شيش طاووق","shish tawook",["شيش طاووق"]],
 ["حمام","pigeon",["حمام"]],
 ["ملوخية","molokhia",["ملوخية"]],
 ["محشي","mahshi",["محشي"]],
 ["طعمية","falafel",["طعمية","فول وطعمية"]],
 ["فول","foul",["فول"]],
 ["سلطة","salad",["سلطة"]],
 ["مخلل","pickles",["مخلل مشكل","مخلل"]],
 ["طحينة","tahini",["طحينة"]],
 ["جمبري","shrimp",["جمبري"]],
 ["بلطي","tilapia",["بلطي"]],
 ["سمك","fish",["بلطي مشوي","بوري مشوي","فيش اند تشيبس"]],
 ["كرواسون","croissant",["كرواسون"]],
 ["كنافة","kunafa",["كنافة"]],
 ["بسبوسة","basbousa",["بسبوسة"]],
 ["كركديه","karkadeh",["كركديه"]],
 ["ليمون بالنعناع","lemon mint",["ليمون بالنعناع"]],
 ["عصير","juice",["عصير مانجو","عصير برتقال","عصير جوافة فريش"]],
 ["قهوة","coffee",["قهوة تركي","كابتشينو","أمريكانو"]],
 ["كابتشينو","cappuccino",["كابتشينو"]],
 ["شاي","tea",["شاي"]],
 ["مياه","water",["مياه"]],
 ["سحلب","sahlab",["سحلب بالمكسرات"]],
 ["حلقات بصل","onion rings",["حلقات بصل"]],
 ["أصابع موتزاريلا","mozzarella sticks",["أصابع موتزاريلا"]]
];
const QTY_WORDS={"واحد":1,"واحدة":1,"واحده":1,"اتنين":2,"اثنين":2,"إتنين":2,"تلاتة":3,"ثلاثة":3,"تلاته":3,
 "اربعة":4,"أربعة":4,"خمسة":5,"ستة":6,"سبعة":7,"تمانية":8,"ثمانية":8,"تسعة":9,"عشرة":10,
 "one":1,"two":2,"three":3,"four":4,"five":5,"six":6,"seven":7,"eight":8,"nine":9,"ten":10,"a":1,"an":1};
function voiceNorm(str){
  return normAr(String(str||"").replace(/[٠-٩]/g,d=>"٠١٢٣٤٥٦٧٨٩".indexOf(d)))
    .replace(/[؟?!.,،؛:«»"']/g," ").replace(/\s+/g," ").trim();
}
function qtyBefore(text,pos){
  const before=text.slice(Math.max(0,pos-26),pos).trim().split(/\s+/).filter(Boolean);
  for(let i=before.length-1;i>=Math.max(0,before.length-3);i--){
    const w=before[i].replace(/^و/,"");
    if(QTY_WORDS[w]) return QTY_WORDS[w];
    if(/^\d+$/.test(w)) return Math.min(20,parseInt(w,10));
    if(["عايز","عاوز","عايزة","اطلب","هات","want","order","please","و","and","مع"].includes(w)) continue;
    break;
  }
  return 1;
}
function parseVoiceOrder(raw){
  const text=voiceNorm(raw);
  if(!text) return {items:[],missing:[],store:null};
  /* notes: من غير X / بدون X / no X / without X, size, spicy */
  const notes=[];
  const noteRe=/(?:من غير|بدون|بلا|no|without)\s+([\u0600-\u06FFa-z]+)/g;
  let m;
  while((m=noteRe.exec(text))) notes.push({at:m.index,text:(/[\u0600-\u06FF]/.test(m[1])?"من غير ":"no ")+m[1]});
  if(/(كبير|كبيرة|large|big)/.test(text)) notes.push({at:text.search(/(كبير|كبيرة|large|big)/),text:"حجم كبير"});
  if(/(صغير|صغيرة|small)/.test(text)) notes.push({at:text.search(/(صغير|صغيرة|small)/),text:"حجم صغير"});
  if(/(حار|سبايسي|spicy)/.test(text)) notes.push({at:text.search(/(حار|سبايسي|spicy)/),text:"حار"});
  /* find requested terms: aliases + exact product names, longest first, no overlap */
  const found=[];
  const taken=[];
  const overlaps=(a,b)=>taken.some(([x,y])=>a<y&&b>x);
  const aliasHits=[];
  for(const [ar,en,targets] of VOICE_ALIASES){
    for(const phrase of [ar,en]){
      const np=voiceNorm(phrase); let idx=text.indexOf(np);
      while(idx>=0){ aliasHits.push({term:ar,targets,at:idx,end:idx+np.length}); idx=text.indexOf(np,idx+np.length); }
    }
  }
  const names=[...new Set(STORES.flatMap(s=>s.products.map(p=>p.name)))]
    .sort((a,b)=>b.length-a.length);
  for(const name of names){
    const nn=voiceNorm(name); if(nn.length<4) continue;
    const idx=text.indexOf(nn);
    if(idx>=0&&!overlaps(idx,idx+nn.length)){
      taken.push([idx,idx+nn.length]);
      const al=VOICE_ALIASES.find(a=>a[0]===name);
      found.push({term:name,targets:al?al[2]:[name],at:idx,end:idx+nn.length,exact:true});
    }
  }
  aliasHits.sort((a,b)=>(b.end-b.at)-(a.end-a.at)||a.at-b.at);
  for(const h of aliasHits){
    if(overlaps(h.at,h.end)) continue;
    taken.push([h.at,h.end]); found.push(h);
  }
  found.sort((a,b)=>a.at-b.at);
  if(!found.length) return {items:[],missing:[],store:null,unknown:true};
  /* attach notes to closest preceding item (or first) */
  for(const h of found) h.note="";
  for(const n of notes){
    let target=found[0];
    for(const h of found) if(h.at<=n.at) target=h;
    target.note=target.note?target.note+" · "+n.text:n.text;
  }
  for(const h of found) h.qty=qtyBefore(text,h.at);
  /* store mentioned by name? */
  let mentioned=null;
  for(const s of STORES){
    const sn=voiceNorm(s.name.replace(/^(مطعم|كافيه|هايبر|سوبر ماركت)\s+/,""));
    if(sn.length>=4&&text.includes(sn)){ mentioned=s; break; }
  }
  const QUALIFIERS=["فراخ","بيكون","تشيز","دايت","أنجوس","دبل","باللحمة","لحمة","سجق","بسطرمة","بيبروني","خضار","سيفود","رانش","مشكل","بالجبنة","أربع"];
  function bestProduct(store,h){
    let best=null,bestScore=1e9;
    store.products.forEach((p,i)=>{
      let score=null;
      h.targets.forEach((tg,ti)=>{
        if(p.name===tg) score=Math.min(score??1e9,ti*10);
        else if(p.name.startsWith(tg+" ")||p.name.includes(" "+tg))
          score=Math.min(score??1e9,20+ti*10+(p.name.length-tg.length));
      });
      if(score===null) return;
      for(const q of QUALIFIERS)
        if(p.name.includes(q)&&!h.term.includes(q)&&!text.includes(voiceNorm(q))) score+=15;
      score+=p.price/1000;
      if(score<bestScore){bestScore=score;best={idx:i,product:p};}
    });
    return best;
  }
  let bestStore=null,bestItems=[],bestScore=-1e9;
  for(const s of STORES){
    if(!s.is_open) continue;
    const items=[]; let covered=0;
    for(const h of found){
      const bp=bestProduct(s,h);
      if(bp){covered++;items.push({idx:bp.idx,product:bp.product,qty:h.qty,note:h.note,term:h.term});}
    }
    if(!covered) continue;
    const sub=items.reduce((a,it)=>a+it.product.price*it.qty,0);
    let score=covered*1000+effRating(s)*10-feeOf(s)-sub*0.2;
    if(s.category==="مطعم"||s.category==="كافيه") score+=150;
    if(sub>=storeMin(s)) score+=25;
    if(mentioned&&s.id===mentioned.id) score+=500;
    if(score>bestScore){bestScore=score;bestStore=s;bestItems=items;}
  }
  if(!bestStore) return {items:[],missing:found.map(h=>h.term),store:null};
  const coveredTerms=new Set(bestItems.map(it=>it.term));
  /* merge duplicate product idx */
  const merged=[];
  for(const it of bestItems){
    const ex=merged.find(x=>x.idx===it.idx);
    if(ex){ex.qty=Math.min(20,ex.qty+it.qty); if(it.note&&!ex.note.includes(it.note))ex.note=ex.note?ex.note+" · "+it.note:it.note;}
    else merged.push({...it});
  }
  return {store:bestStore,items:merged,
    missing:found.filter(h=>!coveredTerms.has(h.term)).map(h=>h.term)};
}
/*VOICE-PARSER-END*/

function voiceTotals(store,items){
  const newSub=items.reduce((a,it)=>a+((store.products[it.idx]||{}).price||0)*it.qty,0);
  const slots=cartSlots();
  const existing=cartSlotOf(store.id);
  const sameStore=!!existing&&cartCount()>0;
  const conflict=slots.length>=2&&!existing;
  const sub=conflict?newSub:cartSubtotal()+newSub;
  const disc=!conflict?promoFlatDisc(sub):0;
  const freeDel=sub>=FREE_OVER||(!conflict&&promoFreeDel());
  const feeIds=conflict||!slots.length?[store.id]
    :existing?slots.map(sl=>sl.storeId):[...slots.map(sl=>sl.storeId),store.id];
  const rawFee=feeIds.reduce((a,id)=>a+feeOf(storeById(id)),0);
  const del=sub===0?0:(freeDel?0:(feeIds.length===2?Math.round(rawFee*0.9):rawFee));
  const giftUse=0; /* experimental gift cards never deduct locally */
  return {newSub,sub,disc,del,giftUse,total:sub-disc+del,sameStore,conflict,
    plusFree:false,min:storeMin(store)};
}

/* --- 2) voice order screen (replaces simple assistant, keeps its commands) --- */
const VOICE_EXAMPLES=[
 ["عايز اتنين برجر وبيبسي","Two burgers and a Pepsi"],
 ["واحد كشري كبير","One large koshary"],
 ["قهوة تركي من غير سكر","Turkish coffee, no sugar"],
 ["عايز حاجة حلوة","I want something sweet"]];
renderers.assistant=el=>{
  let review=null, listening=false, simTimer=null, typeTimer=null, simIdx=0;
  el.innerHTML=`<div class="topbar">${backBtn()}<h1>${L("طلب صوتي","Voice order")}</h1>
      ${plusOn()?`<span class="status live">BANANA+</span>`:""}</div>
    <div class="voice-hero rise"><img class="char-float" src="assets/proto-2f1667d0.png" alt="">
      <div><h2>${L("قول طلبك، وأنا أجهّزه","Say your order, I'll build it")}</h2>
      <p>${L("اتكلم عادي زي ما بتطلب من صاحبك: الصنف والكمية وأي ملاحظة زي «من غير بصل»، وهنراجع مع بعض قبل ما يروح للسلة.",
             "Talk naturally: the item, the quantity and any note like “no onion”. We'll review together before it goes to your cart.")}</p></div></div>
    <div class="voice-mic-wrap">
      <button class="voice-orb" id="voiceOrb" aria-label="${L("اتكلم واطلب","Speak your order")}">${I.mic}</button>
      <div class="voice-wave" id="voiceWave" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>
      <div class="voice-status" id="voiceStatus">${L("دوس على الميك واتكلم","Tap the mic and speak")}</div>
    </div>
    <div class="voice-transcript" id="voiceTranscript" aria-live="polite"
      data-ph="${L("كلامك هيظهر هنا…","What you say will appear here…")}"></div>
    <div class="pad"><div class="sec-head"><h2>${L("أو جرّب مثال جاهز","Or try a ready example")}</h2></div></div>
    <div class="voice-examples">
      ${VOICE_EXAMPLES.map(([ar,en],i)=>`<button class="voice-ex" data-ex="${i}">
        <span class="ic">${I.mic}</span><span>${L(ar,en)}</span></button>`).join("")}
    </div>
    <div class="pad"><div class="chat-input" style="margin-top:16px">
      <input id="voiceIn" placeholder="${L("أو اكتب طلبك هنا… مثال: اتنين برجر وبيبسي","Or type it… e.g. two burgers and a Pepsi")}">
      <button id="voiceSend">${L("ابعت","Send")}</button></div></div>
    <div id="voiceReview"></div>
    <div class="pad"><div class="sec-head"><h2>${L("أوامر سريعة","Quick commands")}</h2></div></div>
    <div class="voice-quick">
      <button class="quick-act" data-qc="track"><span class="ic">${I.bike}</span>${L("فين طلبي؟","Where's my order?")}</button>
      <button class="quick-act" data-qc="offers"><span class="ic">${I.tag}</span>${L("عروض النهارده","Today's offers")}</button>
      <button class="quick-act" data-qc="rx"><span class="ic">${I.rx}</span>${L("ابعت روشتة","Prescription")}</button>
      <button class="quick-act" data-qc="wallet"><span class="ic">${I.wallet}</span>${L("اشحن محفظتي","Top up wallet")}</button>
    </div>
    <div style="height:24px"></div>`;
  bindBack(el);
  const orb=el.querySelector("#voiceOrb"), wave=el.querySelector("#voiceWave"),
        status=el.querySelector("#voiceStatus"), transcript=el.querySelector("#voiceTranscript"),
        reviewEl=el.querySelector("#voiceReview");
  function setListening(on,label){
    listening=on;
    orb.classList.toggle("listening",on); wave.classList.toggle("on",on);
    status.textContent=label||(on?L("بسمعك… اتكلم","Listening… speak now"):L("دوس على الميك واتكلم","Tap the mic and speak"));
  }
  function drawReview(){
    if(!review){reviewEl.innerHTML="";return;}
    if(!review.items.length){
      reviewEl.innerHTML=`<div class="voice-review rise"><div class="voice-empty">
        <img class="char-float" src="assets/proto-28fff5c2.png" alt="">
        <h3>${L("معلش، مفهمتش الطلب ده","Sorry, I didn't catch that")}</h3>
        <p>${L("جرّب تقول اسم صنف واضح زي كشري أو برجر أو قهوة تركي، أو اختار من الاقتراحات دي:",
               "Try naming a clear item like koshary, burger or Turkish coffee, or pick a suggestion:")}</p>
        <div class="voice-suggest" style="justify-content:center">
          ${VOICE_EXAMPLES.slice(0,3).map(([ar,en],i)=>`<button class="cmd-chip" data-sugg="${i}">${L(ar,en)}</button>`).join("")}
        </div></div></div>`;
      reviewEl.querySelectorAll("[data-sugg]").forEach(b=>b.onclick=()=>simulate(VOICE_EXAMPLES[+b.dataset.sugg][S.lang==="ar"?0:1]));
      return;
    }
    const s=review.store, x=voiceTotals(s,review.items);
    reviewEl.innerHTML=`<div class="voice-review rise">
      <div class="voice-store">${storeLogo(s)}<div class="info">
        <h3>${L("راجع طلبك من","Review your order from")} ${esc(s.name)}</h3>
        <p>${esc(s.area)} · ${L("توصيل","Delivery")} <span dir="ltr">${esc(s.eta)}</span> ·
        ${x.plusFree?L("مجاني بـ BANANA+","Free with BANANA+")
          :x.del===0?L("توصيل مجاني","Free delivery")
          :`<span class="num">${money(x.del)}</span> ${t("egp")}`}</p></div>
        <span class="status live">${L("مراجعة","Review")}</span></div>
      ${review.items.map((it,li)=>{const p=s.products[it.idx];return `
      <div class="voice-line">
        <span class="item-thumb" style="width:54px;height:54px;border-radius:17px"><img src="${esc(prodImg(p,s))}" alt="" loading="lazy"></span>
        <span class="info"><h4>${esc(p.name)}</h4>
          <div class="unit num">${money(p.price)} ${t("egp")} ${L("للواحد","each")}</div>
          ${it.note?`<span class="voice-note">${esc(it.note)}</span>`:""}</span>
        <span class="voice-stepper">
          <button data-vdec="${li}" aria-label="−">−</button><b class="num">${it.qty}</b>
          <button data-vinc="${li}" aria-label="+">+</button></span>
        <span class="voice-line-total num">${money(p.price*it.qty)}</span>
        <button class="voice-del" data-vdel="${li}" aria-label="${L("احذف","Remove")} ${esc(p.name)}">${I.x}</button>
      </div>`;}).join("")}
      ${review.missing.length?`<div class="voice-warn">${L("ملقيناش دول عند نفس المتجر فمش هيتضافوا:","Not available at this store, so they won't be added:")}
        <b>${review.missing.map(esc).join("، ")}</b></div>`:""}
      ${x.sameStore?`<div class="voice-warn">${L("هيتضاف لسلتك الحالية من نفس المتجر، والإجمالي تحت شامل اللي فيها.",
        "This will be added to your current cart from the same store; the total below includes it.")}</div>`:""}
      ${x.conflict?`<div class="voice-warn">${L("سلتك فيها مكانين بالفعل. التأكيد هيبدأ سلة جديدة من","Your cart already has two places. Confirming starts a new cart from")}
        <b>${esc(s.name)}</b>${L(" ويلغي أكواد الخصم الحالية."," and clears current promo codes.")}</div>`:""}
      ${x.sub<x.min?`<div class="voice-warn">${L("الحد الأدنى لطلب","Minimum order at")} ${esc(s.name)}:
        <b class="num">${money(x.min)} ${t("egp")}</b> — ${L("ضيف بـ","add")}
        <b class="num">${money(x.min-x.sub)} ${t("egp")}</b> ${L("كمان عشان تقدر تأكد من السلة.","more to check out from the cart.")}</div>`:""}
      <div class="totals" style="margin:14px 0 0;padding:0;box-shadow:none;background:transparent">
        <div class="row"><span>${t("subtotal")}${x.sameStore?L(" (شامل سلتك)"," (incl. cart)"):""}</span><b class="num">${money(x.sub)} ${t("egp")}</b></div>
        ${x.disc?`<div class="row disc"><span>${t("discount")} ${promoDiscCodes().join(" + ")||"LUXOR15"}</span><b class="num">−${money(x.disc)} ${t("egp")}</b></div>`:""}
        <div class="row"><span>${x.plusFree?"BANANA+":t("delivery")}</span>
          <b class="num">${x.del===0?`<span style="color:var(--green)">${t("free")}</span>`:`${money(x.del)} ${t("egp")}`}</b></div>
        ${x.giftUse?`<div class="row disc"><span>${L("كرت هدية","Gift card")}</span><b class="num">−${money(x.giftUse)} ${t("egp")}</b></div>`:""}
        <div class="row grand"><span>${t("total")}</span><b class="num">${money(x.total)} ${t("egp")}</b></div>
      </div>
      <div class="cta-wrap" style="padding:16px 0 0">
        <button class="btn-main" id="voiceConfirm">${x.conflict?L("ابدأ سلة جديدة وضيف","Start new cart & add"):L("أكد وضيف للسلة","Confirm & add to cart")}
          · <span class="num">${money(x.total)} ${t("egp")}</span></button></div>
      <div class="cta-wrap" style="padding:10px 0 0">
        <button class="btn-ghost" id="voiceCancel">${L("إلغاء وابدأ من جديد","Cancel & start over")}</button></div>
    </div>`;
    reviewEl.querySelectorAll("[data-vinc]").forEach(b=>b.onclick=()=>{
      const it=review.items[+b.dataset.vinc]; it.qty=Math.min(20,it.qty+1); drawReview();});
    reviewEl.querySelectorAll("[data-vdec]").forEach(b=>b.onclick=()=>{
      const it=review.items[+b.dataset.vdec];
      it.qty--; if(it.qty<=0) review.items.splice(+b.dataset.vdec,1); drawReview();});
    reviewEl.querySelectorAll("[data-vdel]").forEach(b=>b.onclick=()=>{
      review.items.splice(+b.dataset.vdel,1); drawReview();});
    const cancel=reviewEl.querySelector("#voiceCancel");
    if(cancel) cancel.onclick=()=>{review=null;transcript.textContent="";drawReview();
      status.textContent=L("دوس على الميك واتكلم","Tap the mic and speak");};
    const confirm=reviewEl.querySelector("#voiceConfirm");
    if(confirm) confirm.onclick=()=>{
      const x2=voiceTotals(s,review.items);
      if(x2.conflict){S.cart={storeId:null,items:{}};S.cart2={storeId:null,items:{}};S.promos.clear();S.itemNotes={};}
      for(const it of review.items){
        if(!addToCart(s.id,it.idx,it.qty)) return;
        if(it.note){
          const key=s.id+":"+it.idx, prev=S.itemNotes[key];
          S.itemNotes[key]=prev&&!prev.includes(it.note)?prev+" · "+it.note:it.note;
        }
      }
      refreshBadge(true); updateSticky();
      toast(L("اتضاف طلبك الصوتي للسلة من ","Voice order added to cart from ")+s.name);
      go("cart");
    };
    reviewEl.scrollIntoView({behavior:"smooth",block:"nearest"});
  }
  function handleTranscript(text){
    transcript.textContent="«"+text+"»";
    review=parseVoiceOrder(text);
    status.textContent=review.items.length
      ?L("فهمتك! راجع طلبك تحت","Got it! Review your order below")
      :L("مفهمتش — جرّب تاني","Didn't catch that — try again");
    drawReview();
  }
  function simulate(text){
    clearTimeout(simTimer); clearInterval(typeTimer);
    review=null; drawReview(); transcript.textContent="";
    setListening(true);
    const words=text.split(/\s+/); let wi=0;
    typeTimer=setInterval(()=>{
      wi++; transcript.textContent="«"+words.slice(0,wi).join(" ")+(wi<words.length?"…":"»");
      if(wi>=words.length) clearInterval(typeTimer);
    },260);
    simTimer=setTimeout(()=>{setListening(false);handleTranscript(text);},
      Math.max(1100,words.length*260+450));
  }
  el.querySelectorAll("[data-ex]").forEach(b=>b.onclick=()=>
    simulate(VOICE_EXAMPLES[+b.dataset.ex][S.lang==="ar"?0:1]));
  const inp=el.querySelector("#voiceIn");
  el.querySelector("#voiceSend").onclick=()=>{
    const v=inp.value.trim(); if(!v) return; inp.value=""; simulate(v);};
  inp.onkeydown=e=>{if(e.key==="Enter")el.querySelector("#voiceSend").click();};
  orb.onclick=()=>{
    if(listening) return;
    const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
    if(!SR){ toast(L("التعرف على الصوت مش متاح على جهازك — اكتب طلبك تحت","Voice recognition is not available on this device — type your order below")); inp.focus(); return; }
    setListening(true); transcript.textContent="";
    const rec=new SR(); rec.lang=S.lang==="ar"?"ar-EG":"en-US";
    let done=false;
    rec.onresult=e=>{done=true;setListening(false);handleTranscript(e.results[0][0].transcript);};
    rec.onerror=()=>{if(!done){done=true;setListening(false);toast(L("ما سمعناكش كويس — جرّب تاني أو اكتب طلبك","We could not hear you — try again or type your order"));}};
    rec.onend=()=>{if(!done){done=true;setListening(false);}};
    try{rec.start();}catch(e){setListening(false);toast(L("التعرف على الصوت مش متاح دلوقتي — اكتب طلبك تحت","Voice recognition is unavailable right now — type your order below"));}
  };
  el.querySelectorAll("[data-qc]").forEach(b=>b.onclick=()=>{
    const qc=b.dataset.qc;
    if(qc==="track"){
      const o=S.lastOrder||S.orders.find(x=>x.status==="live");
      if(o){S.lastOrder=o;go("tracking");}
      else toast(L("مفيش طلب شغال دلوقتي","No live order right now"));
    }
    else go(qc);
  });
};

/* --- 3) voice search simulation when speech recognition is unavailable --- */
bindVoice=function(el,input,drawResults){
  const mic=el.querySelector("#micBtn");
  if(!mic) return;
  let simIdx=0;
  const SIMS=[["كشري","koshary"],["برجر","burger"],["قهوة","coffee"],["بيتزا","pizza"]];
  mic.onclick=()=>{
    const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
    mic.classList.add("listening");
    const simulate=()=>{
      mic.classList.remove("listening");
      toast(L("التعرف على الصوت مش متاح على جهازك — اكتب اللي بتدور عليه","Voice recognition is not available on this device — type your search"));
      input.focus();
    };
    if(!SR){simulate();return;}
    const rec=new SR(); rec.lang=S.lang==="ar"?"ar-EG":"en-US";
    let done=false;
    rec.onresult=e=>{done=true;mic.classList.remove("listening");
      const text=e.results[0][0].transcript; input.value=text; drawResults(text);};
    rec.onerror=()=>{if(!done){done=true;simulate();}};
    rec.onend=()=>mic.classList.remove("listening");
    try{rec.start();}catch(e){simulate();}
  };
};

/* --- 4) enhancement: cart nutrition summary + item notes in cart --- */
const _cartCycle=renderers.cart;
renderers.cart=function(el){
  _cartCycle(el);
  if(cartCount()===0){S.itemNotes={};return;}
  for(const k of Object.keys(S.itemNotes)){
    const [sid,idx]=k.split(":");
    if(!cartSlots().some(sl=>String(sl.storeId)===sid&&sl.items[idx])) delete S.itemNotes[k];
  }
  el.querySelectorAll("[data-swipe]").forEach(line=>{
    const note=S.itemNotes[line.dataset.swipeStore+":"+line.dataset.swipe];
    if(note&&!line.querySelector(".item-note")){
      const info=line.querySelector(".info");
      if(info) info.insertAdjacentHTML("beforeend",
        `<div class="item-note">${L("ملاحظة: ","Note: ")}${esc(note)}</div>`);
    }
  });
  const s=storeById(S.cart.storeId);
  if(!s||s.category==="صيدلية"||el.querySelector(".nutri-summary")) return;
  const box=document.createElement("div");
  box.className="nutri-summary rise";
  box.innerHTML=`<h3>${I.flame} ${L("الحساسية والمكونات","Allergies & ingredients")}</h3>
    <p class="nutri-allergens">${L("القيم الغذائية ومسببات الحساسية لسه مش متوفرة من المتاجر. لو عندك حساسية معينة اكتبها في ملاحظات الطلب واسأل المتجر قبل ما تطلب.","Nutrition and allergen data is not provided by stores yet. If you have an allergy, note it on your order and ask the store first.")}</p>`;
  const totalsEl=el.querySelector(".totals");
  if(totalsEl) totalsEl.before(box);
};

/* --- 5) enhancement: one-tap reorder from tracking + notes carried to order --- */
const _trackingCycle=renderers.tracking;
renderers.tracking=function(el){
  _trackingCycle(el);
  const o=S.lastOrder||S.orders.find(x=>x.status==="live")||S.orders[0];
  if(!o||el.querySelector(".reorder-track")) return;
  const s=storeById(o.storeId);
  const itemsText=o.items.map(({i,q,note,name})=>esc(((s.products[i]||{}).name||name||"صنف"))+(q>1?" ×"+q:"")+(note?" ("+esc(note)+")":"")).join(" · ");
  const box=document.createElement("div");
  box.className="reorder-track rise";
  box.innerHTML=`<h3>${L("عجبك الطلب؟ اطلبه تاني بضغطة","Loved it? Reorder in one tap")}</h3>
    <p>${itemsText} — ${L("نفس الأصناف والكميات والملاحظات من","same items, quantities and notes from")} ${esc(s.name)}.</p>
    <button class="btn-main" id="trackReorder" style="height:54px">${L("اطلب نفس الطلب تاني","Reorder this order")}</button>`;
  const rate=el.querySelector(".rate-box");
  if(rate) rate.before(box); else el.appendChild(box);
  box.querySelector("#trackReorder").onclick=()=>{
    const storeIds=[...new Set(o.items.map(it=>it.storeId||o.storeId).filter(Boolean))].map(String);
    const conflict=cartCount()>0&&cartSlots().some(sl=>!storeIds.includes(String(sl.storeId)));
    if(!conflict){reorderOrder(o);return;}
    const sh=openSheet(`<h2>${L("تبدأ سلة جديدة؟","Start a new cart?")}</h2>
      <p class="sub">${L("سلتك فيها أصناف من متجر تاني، وإعادة الطلب من","Your cart has items from another store, and reordering from")}
      <b>${esc(s.name)}</b> ${L("هتفضّيها.","will clear it.")}</p>
      <div class="acts"><button class="btn-main" id="roYes">${L("أيوه، ابدأ سلة جديدة","Yes, start a new cart")}</button>
      <button class="btn-ghost" id="roNo">${L("لا، خلّي سلتي","No, keep my cart")}</button></div>`);
    sh.querySelector("#roYes").onclick=()=>{closeSheet();
      S.cart={storeId:null,items:{}};S.cart2={storeId:null,items:{}};S.promos.clear();S.itemNotes={};
      reorderOrder(o);};
    sh.querySelector("#roNo").onclick=closeSheet;
  };
};
const _checkoutCycle=renderers.checkout;
renderers.checkout=function(el){
  _checkoutCycle(el);
  if(S.current!=="checkout") return;
  const notes=Object.entries(S.itemNotes||{})
    .filter(([k])=>{const [sid,i]=k.split(":");const sl=cartSlotOf(sid);return sl&&sl.items[i];})
    .map(([k,n])=>{const [sid,i]=k.split(":");const s=storeById(sid);
      return (s?((s.products[i]||{}).name||"صنف"):"صنف")+": "+n;});
  const ta=el.querySelector("#orderNotes");
  if(ta&&notes.length&&!ta.value) ta.value=notes.join(" · ");
  const place=el.querySelector("#placeOrder");
  if(place&&!place.dataset.voiceNotes){
    place.dataset.voiceNotes="1";
    place.addEventListener("click",()=>{
      const o=S.lastOrder;
      if(o&&o.storeId&&cartCount()===0){
        o.items.forEach(it=>{const k=(it.storeId||o.storeId)+":"+it.i;if(S.itemNotes[k]) it.note=S.itemNotes[k];});
        S.itemNotes={};
      }
    });
  }
};
})();
