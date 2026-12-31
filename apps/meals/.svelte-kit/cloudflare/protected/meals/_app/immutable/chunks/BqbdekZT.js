const wr=[{id:"tsp",family:"volume",label:"tsp",base:4.92892,system:"us",promote:!0},{id:"tbsp",family:"volume",label:"tbsp",base:14.7868,system:"us",promote:!0},{id:"cup",family:"volume",label:"cup",base:236.588,system:"us",promote:!0,plural:"cups"},{id:"floz",family:"volume",label:"fl oz",base:29.5735,system:"us",promote:!1},{id:"pint",family:"volume",label:"pint",base:473.176,system:"us",promote:!1,plural:"pints"},{id:"quart",family:"volume",label:"quart",base:946.353,system:"us",promote:!1,plural:"quarts"},{id:"gallon",family:"volume",label:"gallon",base:3785.41,system:"us",promote:!1,plural:"gallons"},{id:"ml",family:"volume",label:"ml",base:1,system:"metric",promote:!0},{id:"l",family:"volume",label:"l",base:1e3,system:"metric",promote:!0},{id:"g",family:"weight",label:"g",base:1,system:"metric",promote:!0},{id:"kg",family:"weight",label:"kg",base:1e3,system:"metric",promote:!0},{id:"oz",family:"weight",label:"oz",base:28.3495,system:"us",promote:!0},{id:"lb",family:"weight",label:"lb",base:453.592,system:"us",promote:!0,plural:"lbs"},{id:"piece",family:"count",label:""},{id:"clove",family:"count",label:"clove",plural:"cloves"},{id:"bunch",family:"count",label:"bunch",plural:"bunches"},{id:"head",family:"count",label:"head",plural:"heads"},{id:"sprig",family:"count",label:"sprig",plural:"sprigs"},{id:"stalk",family:"count",label:"stalk",plural:"stalks"},{id:"slice",family:"count",label:"slice",plural:"slices"},{id:"can",family:"count",label:"can",plural:"cans"},{id:"package",family:"count",label:"package",plural:"packages"},{id:"stick",family:"count",label:"stick",plural:"sticks"},{id:"jar",family:"count",label:"jar",plural:"jars"},{id:"box",family:"count",label:"box",plural:"boxes"},{id:"carton",family:"count",label:"carton",plural:"cartons"},{id:"bag",family:"count",label:"bag",plural:"bags"},{id:"bottle",family:"count",label:"bottle",plural:"bottles"},{id:"container",family:"count",label:"container",plural:"containers"},{id:"tube",family:"count",label:"tube",plural:"tubes"},{id:"loaf",family:"count",label:"loaf",plural:"loaves"},{id:"ear",family:"count",label:"ear",plural:"ears"},{id:"fillet",family:"count",label:"fillet",plural:"fillets"},{id:"leaf",family:"count",label:"leaf",plural:"leaves"},{id:"pinch",family:"imprecise",label:"pinch",plural:"pinches"},{id:"dash",family:"imprecise",label:"dash",plural:"dashes"},{id:"drizzle",family:"imprecise",label:"drizzle"},{id:"sprinkle",family:"imprecise",label:"sprinkle"},{id:"handful",family:"imprecise",label:"handful"},{id:"grating",family:"imprecise",label:"grating"},{id:"spoonful",family:"imprecise",label:"spoonful"},{id:"to_taste",family:"imprecise",label:"to taste"},{id:"as_needed",family:"imprecise",label:"as needed"}],xn=new Map(wr.map(n=>[n.id,n])),Ro={teaspoon:"tsp",teaspoons:"tsp",tsps:"tsp",t:"tsp",tablespoon:"tbsp",tablespoons:"tbsp",tbsps:"tbsp",tbs:"tbsp",T:"tbsp",cups:"cup",c:"cup","fl oz":"floz","fluid ounce":"floz","fluid ounces":"floz",floz:"floz",pints:"pint",pt:"pint",quarts:"quart",qt:"quart",gallons:"gallon",gal:"gallon",milliliter:"ml",milliliters:"ml",millilitre:"ml",mls:"ml",liter:"l",liters:"l",litre:"l",litres:"l",gram:"g",grams:"g",gr:"g",kilogram:"kg",kilograms:"kg",kilo:"kg",ounce:"oz",ounces:"oz",pound:"lb",pounds:"lb",lbs:"lb",cloves:"clove",bunches:"bunch",heads:"head",sprigs:"sprig",stalks:"stalk",slices:"slice",cans:"can",packages:"package",packet:"package",packets:"package",pkg:"package",pack:"package",packs:"package",sticks:"stick",jars:"jar",boxes:"box",cartons:"carton",bags:"bag",bottles:"bottle",containers:"container",tubes:"tube",loaves:"loaf",ears:"ear",fillets:"fillet",filet:"fillet",filets:"fillet",leaves:"leaf",piece:"piece",pieces:"piece",whole:"piece",unit:"piece",units:"piece",count:"piece",item:"piece",items:"piece",each:"piece",small:"piece",medium:"piece",large:"piece","medium-large":"piece",pinches:"pinch",dashes:"dash",drizzles:"drizzle",sprinkles:"sprinkle",handfuls:"handful",gratings:"grating",spoonfuls:"spoonful","to taste":"to_taste","as needed":"as_needed","as desired":"as_needed"},ag=new Set([...Object.keys(Ro),...wr.map(n=>n.id),...wr.map(n=>n.label),...wr.map(n=>n.plural??"")].flatMap(n=>n.toLowerCase().split(/[\s_]+/)).filter(Boolean));function cg(n,e){const t=xn.get(String(n??""));return t?e!==void 0&&e>1&&t.plural?t.plural:t.label:""}function lg(n){const e=String(n||"").trim(),t=/^([^(]*)\(([^)]*)\)\s*$/.exec(e);if(!t)return{unit:e,note:null};const r=t[1].trim(),i=t[2].trim();return{unit:r,note:i||null}}function Be(n){const{unit:e,note:t}=lg(String(n??"")),r=e.toLowerCase().replace(/\./g,"").trim();if(!r)return{id:null,family:null,label:"",note:t,original:e};const i=xn.has(r)?r:Ro[r]||Ro[e]||null;if(!i)return{id:null,family:null,label:e,note:t,original:e};const s=xn.get(i);return{id:i,family:s.family,label:s.label,note:t,original:e}}function ma(n,e,t){const r=xn.get(e),i=xn.get(t);return!r||!i||r.family!==i.family||r.base===void 0||i.base===void 0?null:n*r.base/i.base}function ug(n,e){const t=xn.get(e);if(!t||t.base===void 0)return{amount:n,unit:e};const r=wr.filter(s=>s.family===t.family&&s.base!==void 0&&s.system===t.system&&s.promote).sort((s,a)=>a.base-s.base),i=n*t.base;for(const s of r){const a=i/s.base;if(a>=1)return{amount:a,unit:s.id}}return{amount:n,unit:e}}const hg=[[.125,"⅛"],[.25,"¼"],[1/3,"⅓"],[.375,"⅜"],[.5,"½"],[.625,"⅝"],[2/3,"⅔"],[.75,"¾"],[.875,"⅞"]];function Td(n){if(!Number.isFinite(n))return"";const e=Math.floor(n),t=n-e;if(t<.001)return String(e);for(const[r,i]of hg)if(Math.abs(t-r)<.02)return e?`${e}${i}`:i;return String(Math.round(n*100)/100)}const dg=["chopped","minced","diced","sliced","grated","shredded","crushed","cubed","halved","quartered","julienned","crumbled","torn","trimmed","peeled","rinsed","drained","patted dry","melted","softened","chilled","room temperature","cooled","warmed","thinly","finely","coarsely","roughly","lightly","well","freshly","fresh","plus more","divided","packed","optional","to taste","as needed","for serving","for garnish","for dusting","for greasing","cut into pieces","at room"],fg=["large","small","medium","extra large","jumbo","baby"],pg=["cloves","clove","sprigs","sprig","stalks","stalk","leaves","leaf","heads","head","bunches","bunch","slices","slice","pieces","piece"],mg=new RegExp(`\\b(${dg.join("|")})\\b`,"gi"),gg=new RegExp(`\\b(${fg.join("|")})\\b`,"gi"),_g=new RegExp(`\\s+(${pg.join("|")})\\s*$`,"i"),yg=new Set(["molasses","hummus","asparagus","couscous","watercress","cress","swiss","bass","greens","grits","oats","chives"]);function kt(n){return n.length<=3||yg.has(n)||/(ss|us|is)$/.test(n)?n:/oes$/.test(n)?n.slice(0,-2):/ies$/.test(n)?n.slice(0,-3)+"y":/(ch|sh|x)es$/.test(n)?n.slice(0,-2):/s$/.test(n)?n.slice(0,-1):n}function Po(n){let e=String(n??"").toLowerCase();return e=e.replace(/\([^)]*\)/g," "),e=e.split(",")[0],e=e.replace(mg," ").replace(gg," "),e=e.replace(/[^a-z0-9 ]+/g," ").replace(/\s+/g," ").trim(),e=e.replace(_g,""),e=e.split(" ").filter(Boolean).map(kt).join(" ").trim(),e}const $i={"¼":.25,"½":.5,"¾":.75,"⅓":1/3,"⅔":2/3,"⅕":.2,"⅖":.4,"⅗":.6,"⅘":.8,"⅙":1/6,"⅚":5/6,"⅛":.125,"⅜":.375,"⅝":.625,"⅞":.875},Co=Object.keys($i).join(""),Eg={one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,a:1,an:1},Ig=/^(about|approx\.?|approximately|around|roughly|a?\s*scant|heaping|generous|a little more than a?|a little less than a?|slightly more than a?|up to)\s+/i;function Tg(n){const e=new RegExp(`^(\\d+)(?:\\s*[-–—&]\\s*|\\s+and\\s+)(?:(\\d+)\\s*/\\s*(\\d+)|([${Co}]))`,"i").exec(n);if(!e)return null;const t=e[4]?$i[e[4]]:Number(e[2])/Number(e[3]);if(!(t>0&&t<1)||Number(e[1])<1)return null;const r=n.slice(e[0].length);return/\s[-–—]|[-–—]\s/.test(e[0])&&!/^\s*(?:cups?|c|tsps?|teaspoons?|tbsps?|tablespoons?)\b/i.test(r)?null:{value:Number(e[1])+t,rest:r}}function Hi(n){let e=n.replace(/[⁄∕]/g,"/").trim();const t=Ig.exec(e),r=t?t[0].trim():void 0;t&&(e=e.slice(t[0].length).trim());const i=[new RegExp("^(\\d+)\\s*(\\d+)\\s*/\\s*(\\d+)"),new RegExp(`^(\\d+)\\s*([${Co}])`),new RegExp("^(\\d+)\\s*/\\s*(\\d+)"),new RegExp(`^([${Co}])`),new RegExp("^(\\d+\\.\\d+)"),new RegExp("^(\\d+)")];let s=null,a=e;const c=Tg(e);c&&(s=c.value,a=c.rest);for(const[h,f]of i.entries()){if(c)break;const p=f.exec(e);if(p){h===0?s=Number(p[1])+Number(p[2])/Number(p[3]):h===1?s=Number(p[1])+$i[p[2]]:h===2?s=Number(p[1])/Number(p[2]):h===3?s=$i[p[1]]:s=Number(p[1]),a=e.slice(p[0].length);break}}if(s===null){const h=/^([A-Za-z]+)\b/.exec(e),f=h?Eg[h[1].toLowerCase()]:void 0;if(f===void 0)return null;const p=e.slice(h[0].length).trim();if(!/^[(\d]/.test(p)&&!Be(p.split(/\s+/)[0]).id)return null;s=f,a=p}if(!Number.isFinite(s)||s<0)return null;const u=/^\s*(?:-|–|—|to|or)\s*(?:\d+(?:\s+|\s*-\s*|\s+and\s+)\d+\s*\/\s*\d+|\d+\s*[¼½¾⅓⅔⅕⅖⅗⅘⅙⅚⅛⅜⅝⅞]|\d+\s*\/\s*\d+|\d+(?:\.\d+)?|[¼½¾⅓⅔⅕⅖⅗⅘⅙⅚⅛⅜⅝⅞])\s*/i.exec(a);if(u){const h=a.slice(u[0].length);/^(inch|inches|cm|mm)\b/i.test(h.trim())||(a=h)}return{value:s,rest:a,...r?{hedge:r}:{}}}const wd=new RegExp("^("+["(?:very\\s+)?(?:thinly|thickly|finely|coarsely|roughly|lightly|well|freshly)?\\s*(?:chopped|minced|diced|sliced|grated|shredded|crushed|cubed|halved|quartered|julienned|crumbled|torn|trimmed|peeled|rinsed|drained|seeded|cored|stemmed|pitted|zested|juiced|squeezed|softened|melted|chilled|cooled|warmed|toasted|beaten|whisked|sifted|packed|thawed|deveined|scrubbed|patted dry|cut into .*|sliced .*|chopped .*|cut in .*)","divided","optional","to taste","as needed","as desired","at room temperature","room temperature","plus more.*","plus extra.*","for (?:serving|garnish|dusting|greasing|brushing|drizzling|frying|topping|the pan|sprinkling).*","if (?:desired|needed|using).*","preferably .*","such as .*","or more.*","drained and rinsed","rinsed and drained","peeled and .*","stems? (?:removed|discarded).*","skin(?:-| )on","bone(?:-| )in","boneless","skinless"].join("|")+")$","i");function _i(n){const e=String(n??"").split(",").map(i=>i.trim());if(e.length<=1)return{name:e[0]??""};const t=[];for(;e.length>1;){const i=e[e.length-1];if(!wd.test(i))break;t.unshift(e.pop())}const r=e.join(", ").trim();return r?t.length?{name:r,prep:t.join(", ")}:{name:r}:{name:String(n??"").trim()}}function zi(n){const e=n.trim().split(/\s+/);for(const t of[2,1]){if(e.length<t)continue;const r=e.slice(0,t).join(" ").replace(/[,;:]+$/,"");if(t>1&&/[()]/.test(r))continue;const i=Be(r);if(!i.id)continue;const s=/[,;:]$/.test(e[t-1]??"")?", ":"",a=wg.test(r)?e.join(" "):s+e.slice(t).join(" ");return{id:i.id,rest:a}}return null}const wg=/^(small|medium|large|extra[- ]large|jumbo|baby|medium-large)$/i,Ag=/^(\d+(?:\.\d+)?(?:\s*-\s*|\s+to\s+|\s*–\s*)?(?:\d+(?:\.\d+)?)?\s*-?\s*(?:ounce|oz|pound|lb|gram|g|kg|ml|liter|litre|l|inch)\b\.?)\s*/i,bg=/^([A-Za-z]+)\s*\/\s*(\d+(?:\.\d+)?\s*[A-Za-z]+)\s+/,vg=/^(a\s+)?(pinch|dash|handful|drizzle|sprinkle|grating|spoonful|few grinds)( of)?\b/i,Sg=/^(to taste|as needed|as desired|optional|to serve|for (?:serving|garnish|garnishing|dusting|greasing|brushing|drizzling|frying|topping|sprinkling|the pan))$/i,Rg=/^(to taste|as needed|as desired|optional|to serve|(?:plus|and) (?:more|extra)(?: to taste| as needed| if needed| for \w+)?|for (?:serving|garnish|garnishing|dusting|greasing|brushing|drizzling|frying|deep frying|topping|sprinkling|squeezing|the pan)(?:\s+and\s+\w+)*)\s+(?=\S)/i;function _l(n,e){const t=Rg.exec(n);if(!t)return{rest:n};const r=t[1].trim(),i=n.slice(t[0].length).trim(),s=Be(r);return s.id?{rest:i,unit:s.id}:(e.push(r.toLowerCase()),{rest:i})}function Pg(n){const e=Og(n);if(!e)return{original:"",name:""};if(Sg.test(e))return{original:e,name:e};const t=[],r=[],i=_l(e,r);let s=i.rest;if(i.unit){s=uo(s,t,r);const{name:O,prep:C}=_i(s),N=[C,...r].filter(Boolean).join(", ");return{original:e,unit:i.unit,name:O,...N?{prep:N}:{},...t.length?{note:t.join("; ")}:{}}}const a=vg.exec(s);if(a){const O=s.slice(a[0].length).trim(),C=Be(a[2]),{name:N,prep:V}=_i(O.replace(/^of\s+/i,""));return{original:e,...C.id?{unit:C.id}:{},name:N||O,...V?{prep:V}:{}}}const c=Hi(s);if(!c){const{name:O,prep:C}=_i(uo(s,t,r)),N=[C,...r].filter(Boolean).join(", ");return{original:e,name:O,...N?{prep:N}:{},...t.length?{note:t.join("; ")}:{}}}c.hedge&&t.push(c.hedge),s=c.rest.trim(),s=yl(s,t,r);const u=bg.exec(s);u&&Be(u[1]).id&&(t.push(u[2].trim()),s=`${u[1]} ${s.slice(u[0].length)}`.trim());const h=Ag.exec(s);if(h){const O=s.slice(h[0].length).replace(/^\([^)]*\)\s*/,"");zi(O)&&(t.push(h[1].trim()),s=O.trim())}const f=zi(s);f&&(s=f.rest.trim());const p=Hi(s);p&&p.value===c.value&&p.rest.trim()&&(s=p.rest.trim()),s=yl(s,t,r),s=Lg(s,r);let g=c.value;if(f){const O=Cg(s,f.id);O&&(g=Math.round((g+O.amount)*1e3)/1e3,s=O.rest)}f&&(s=kg(s,g,f.id,t)),s=uo(s,t,r).replace(/^of\s+/i,"").trim();const y=_l(s,r);y.rest&&(s=y.rest);const{name:P,prep:R}=_i(s),A=[R,...r].filter(Boolean).join(", ");return{original:e,quantity:g,...f?{unit:f.id}:{},name:P,...A?{prep:A}:{},...t.length?{note:t.join("; ")}:{}}}function Cg(n,e){const t=/^\s*(?:\+|plus)\s+/i.exec(n);if(!t)return null;const r=Hi(n.slice(t[0].length));if(!r)return null;const i=zi(r.rest);if(!i)return null;const s=ma(r.value,i.id,e);return s===null?null:{amount:s,rest:i.rest.trim()}}function kg(n,e,t,r){const i=Hi(n);if(!i)return n;const s=zi(i.rest);if(!s||!s.rest.trim())return n;const a=Be(t).family,c=Be(s.id).family;if(!a||!c)return n;let u=a!==c;if(!u&&(a==="volume"||a==="weight")){const h=ma(i.value,s.id,t);h!==null&&e>0&&(u=Math.abs(h-e)/e<.12)}return u?(r.push(n.slice(0,n.length-s.rest.length).trim()),s.rest.trim()):n}const Ng=/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g;function Og(n){return String(n??"").replace(Ng," ").replace(/\s+/g," ").trim()}function Ad(n,e,t){const r=n.trim();r&&(wd.test(r)?t.push(r):e.push(r))}function yl(n,e,t){const r=/^\(([^)]*)\)\s*/.exec(n);return r?(Ad(r[1],e,t),n.slice(r[0].length).trim()):n}const Dg=new RegExp("^("+["divided","drained","rinsed","softened","melted","trimmed","peeled","halved","quartered","crumbled","packed","seeded","cored","thawed","cut into \\d+ [a-z-]+","cut into [a-z-]+ (?:pieces|cubes|slices|wedges|strips)"].join("|")+")\\s+(?=\\S)","i");function Lg(n,e){const t=n.replace(/^\s*,\s*/,"");if(t===n)return n;const r=Dg.exec(t);return r?(e.push(r[1].trim().toLowerCase()),t.slice(r[0].length).trim()):t}function uo(n,e,t){return n.replace(/\(([^()]*(?:\([^()]*\)[^()]*)*)\)/g,(r,i)=>(Ad(i,e,t)," ")).replace(/\s+/g," ").replace(/\s+([,.])/g,"$1").trim()}function ga(n){const e=String(n??"").trim();if(!e)return{};const t=Pg(`${e} ingredient`);return t.name.trim().toLowerCase()!=="ingredient"?{}:{...t.quantity!==void 0?{quantity:t.quantity}:{},...t.unit?{unit:t.unit}:{},...t.note?{note:t.note}:{}}}function Vg(n){return Array.isArray(n)?n.map(e=>{if(!e||typeof e!="object"||typeof e.quantity=="number"||e.unit||typeof e.amount!="string"||!e.amount.trim())return e;const t=ga(e.amount);return t.quantity===void 0?e:{...e,...t,...e.note?{note:e.note}:{}}}):n}const Av={garlic:136,"ground black pepper":110.4,"all purpose flour":125,"olive oil":216,salt:292,water:237,carrot:110,"table salt":292,cilantro:16,pepper:110.4,parsley:60,onion:160,"ground cumin":96,"black pepper":110.4,"vanilla extract":208,"chicken broth":249,scallion:100,"garlic powder":155.2,"vegetable oil":218,"lemon juice":244,"dried oregano":48,"red pepper flake":84.8,"baking soda":220.8,sugar:200,"salted butter":227,"baking powder":220.8,"light brown sugar":220,"granulated sugar":200,basil:24,ginger:96,"smoked paprika":108.8,"dry white wine":235.2,tomato:242,thyme:38.4,honey:339,celery:101,"cane sugar":200,"soy sauce":255,"chili powder":128,"tomato paste":264,shallot:160,"cayenne pepper":84.8,paprika:108.8,rosemary:27.2,"dried thyme":68.8,cornstarch:128,"toasted sesame oil":218,"onion powder":110.4,butter:227,"chicken stock":240,"sour cream":230,"red bell pepper":92,"neutral oil":218,"powdered sugar":100,"low sodium chicken broth":240,"lime juice":242,"worcestershire sauce":275,"ground cinnamon":124.8,"dark brown sugar":220,dill:8.9,"flat leaf parsley":60,"canola oil":218,"feta cheese":150,"ground turmeric":150.4,corn:166,chives:48,"fennel seed":92.8,"sesame seed":144,"panko bread crumb":108,"cold water":237,"ground coriander":80,"white onion":160,"mozzarella cheese":86,leek:89,"dried basil":33.6,zucchini:124,"sweet paprika":108.8,cinnamon:124.8,"peanut oil":216,mayonnaise:220,"squeezed lemon juice":244,"low sodium soy sauce":255,"apple cider vinegar":239,"pure vanilla extract":208,buttermilk:245,"green bell pepper":149,"balsamic vinegar":255,"red pepper":92,"ground nutmeg":112,"butternut squash":140,"broccoli floret":71,"red wine vinegar":239,"brown sugar":220,ketchup:240,"maple syrup":315,"sesame oil":218,"long grain white rice":158,"high heat oil":218,"monterey jack cheese":132,"whole milk ricotta cheese":248,"half and half":242,raisin:165,"reduced sodium soy sauce":255,clove:104,"sugar snap pea":63,"semisweet chocolate chip":173,"dried rosemary":52.8,"beef broth":240,arugula:20,"cumin seed":96,"cotija cheese":120,"chicken broth or water":241,"hoisin sauce":256,"plain whole milk yogurt":245,"low sodium chicken stock":240,"corn kernel":164,"whole chicken broth":249,"tabasco sauce":225.6,"orzo pasta":64,allspice:96,"dried tarragon":28.8,pecan:109,"white chocolate chip":170,"sun dried tomato":54,"oil sun dried tomato":110,radish:116,"heavy cream or half and half":242,"or frozen corn kernel":165,"homemade roasted vegetable broth or store bought low sodium vegetable broth":221,"cracked black pepper":110.4,"ground ginger":83.2,"dried cranberry":160,"asian fish sauce":288,"israeli couscous":173,"frozen corn kernel":165,parmesan:100,blueberry:155,"ricotta cheese":248,couscous:173,cumin:96,kale:21,"pomegranate seed":174,oil:218,"grapeseed or other neutral oil":218,"hot sauce":230.4,"white sugar":200,"tamari or low sodium soy sauce":288,"reduced sodium chicken broth":240,"warm water":237,"red wine":235.2,"dry red wine":235.2,"shelled pistachio":123,"oat flour":104,"avocado oil":218,"shaoxing wine":232,"dark soy sauce":255,"oyster sauce":288,peanut:218,"white pepper":113.6,sriracha:312,"milk chocolate":168,"pearl couscous":173,"bread crumb":108,"snow pea":63,"clear vanilla extract":208,"canned tomato sauce":245,"demerara sugar":202,"chili flake":128,"simple ricotta or store bought ricotta":248,"ground allspice":96,pea:145,"whole milk or half and half":242,"vegetable broth":221,"strong brewed coffee":237,sake:232.8,"neutral vegetable oil":218,"dried parsley":25.6,"king arthur unbleached cake flour":137,"lawry s seasoned salt":292,"calabrian chily":128,"unbleached all purpose flour":125,nutmeg:112,"white wine":235.2,"fine grind bulgur":140,lettuce:72,"white chocolate":170,"beef stock":240,"barbecue sauce":279,"sun dried tomato in oil":110,"taco seasoning":136.8,"cold salted butter":227,"hot honey":339,"long grain rice":185,"chicken or vegetable stock":240,"pickled sushi ginger":200,turmeric:150.4,"cider vinegar":239,"green chili":139,"ice water":237,"rosemary or teaspoon dried":27.2,"white vinegar":238,"green pepper":149,ground:104,"yellow mustard":249,"or 1 teaspoon dried rosemary or dried rosemary":27.2,vodka:222.4,"avocado oil or vegan butter":218,"runny almond butter":250,"light soy sauce or shoyu":255,"light soy sauce":255,"light miso":275,"white sesame seed":144,"poppy seed":140.8,"runny honey":339,tamari:288,"microplaned carrot":110,"dried mint":25.6,"ground paprika":108.8,"parsley and mint":60,cardamom:92.8,"olive oil or unsalted butter":216,"beef broth or stock":240,"cooked long grain white rice":158,"unseasoned bread crumb":108,"jarred banana pepper ring":124,"mineral or filtered water":237,"ground cumin seed":96,cayenne:84.8,"beef or chicken broth":249,walnut:80,"sweetened condensed milk":306,"dried dill":49.6,"peanut butter":258,"lard or unsalted butter":205,"slivered almond":143,"snipped dill weed":8.9,"vegetable or chicken stock":240,"cooked sushi rice":205,"smooth peanut butter":258,"maple or agave syrup":315,"unbleached white flour":125,"canned or tomato":240,"beef or chicken stock or a combination of stock and water":240,"unrefined salt":292,"seafood stock or chicken broth":240,"sweet rice flour or all purpose flour":125,vermicelli:140,"store bought pesto":248,"neutral cooking oil":218,squash:140,"uncooked white rice":200,"sun dried tomato in olive oil":110,"yellow cornmeal":122,"white whole wheat flour or all purpose flour":125,"uncooked wild and brown rice blend":160,"raw pecan or walnut":109,vanilla:208,"cocoa powder":86,"light corn syrup":341,"fine cornmeal":157,"dry whole wheat miniature pasta":96,"low sodium chicken or vegetable stock":240,"light miso paste":275,"uncooked white or yellow stone ground grits":156,"mexican blend cheese or cheddar cheese":112,"butter or margarine":227,"leek or onion":89,"brown lentil":192,"spinach firmly":30,"cooked white or brown rice":186,"low fat cottage cheese or part skim ricotta cheese":248,"part skim mozzarella cheese":86,"prewashed white quinoa":170,"garlic hummus":246,"loosely basil":24,"cold butter":227,"or frozen and thawed corn":141,"cilantro or parsley":60,"filtered water":237,"dried thyme or oregano":68.8,"pecorino or parmesan cheese":100,macaroni:84,"white miso":275,"quick cooking grits":156,"unsalted chicken stock":240,"long grain brown rice or brown and wild rice blend":185,"jarred tomatillo salsa":240,"fenugreek seed":177.6,"dried marjoram":27.2,"dried dill weed":49.6,"italian parsley":60,"dill weed":8.9,"lime zest plus cup juice":242,"coconut oil":218,"cooked chicken breast":140,"reduced sodium chicken broth or water":240,"bouquet garni seasoning or dried oregano":48,"pineapple juice":250,"uncooked arborio rice":200,"cream of tartar":144,"short grain sushi rice":200,"granulated white sugar":200,"duck fat or light olive oil":216,"loosely kale":21,"saffron thread":33.6,"pitted date":147,"zest plus 6 tablespoon juice lemon zest plus lemon juice":244,"chinese light soy sauce":255,"chinese chives or scallion":48,"prepared yellow mustard":249,"cake flour":137,"pure maple syrup":315,"whole chicken broth or low sodium store bought chicken broth":249,"cheddar cheese or mexican cheese blend":112,"or teaspoon oregano or dried oregano":48,"or frozen pea":160,"slivered basil":24,"provolone cheese":132,"old fashioned grits":156,"canola or neutral oil":218,"chicken or veggie broth":249,"caraway seed":107.2,"uncooked pearled barley":200,"high quality apricot preserve or jam":320,"billion island dressing or store bought thousand island or russian dressing":250,"mild salsa":259,leave:38.4,"apricot jam":320,"sriracha sauce":312,"less sodium soy sauce":255,quinoa:170,"short grain rice":200,"beef broth or chicken broth":96,"evaporated milk":252,"mexican cheese blend":112,"apricot preserve":320,"ground cayenne pepper":84.8,unsalted:146,"agave syrup":220,"snipped italian parsley":60,"shelled english pea or frozen pea":145,"dry white wine or stock":235.2,"parsley leave and tender stem":60,cream:240,"milk chocolate chip":168,"sushi or glutinous rice":185,"palm sugar or light brown sugar":220,"buttermilk or natural yogurt":245,"collard greens":36,"matzo meal":115,"frozen corn":165,"toasted pumpkin seed":118,"dried rosemary or 1 tablespoon":52.8,"soy sauce or tamari":288,"curry powder":100.8,"chicken bouillon paste":96,"seagram s 7 american blended whiskey":336,"parsley or dill":60,"jalape o cilantro lime sauce":242,"low sodium chicken broth or water":240,"spanish smoked paprika":108.8,"chicken broth or stock":240,"thyme or 1 teaspoon dried":68.8,"sweet hungarian paprika":108.8,"toasted and ground caraway seed":107.2,"beef or chicken stock":240,"dried apricot":130,"summer savory":70.4,"safflower or grapeseed oil":218,"plus 2 teaspoon powdered sugar":100,"1 milk":244,"uncooked glutinous white rice":185,"dry quinoa":170,"pitted dried date":147,"hot chicken stock":240,"frozen shelled edamame":118,"black peppercorn":110.4,"dried bread crumb":108,"toasted pine nut":135,"spinach or regular spinach":30,"caramel sauce":328,"seasoned panko bread crumb":120,"colored sugar":200,"mexican blend cheese":112,"soy sauce blend":255,lard:205,"rubbed sage":32,"unsweetened almond milk or nonfat milk":262,"grapeseed or neutral oil":218,"zest plus 1 tablespoon juice from 1 lemon":244,"white or yellow miso":275,"ground fenugreek":177.6,"walnut or pecan":80,"italian seasoned bread crumb":120,"unsweetened applesauce":244,"fig preserve":320,"vegetable or canola oil":218,"sake or dry sherry":232.8,"cornstarch or all purpose flour":128,"chicken or ham broth":96,"garlic paste":136,"paprika or tsp ground cayenne pepper":108.8,"seasoned bread crumb":120,"parsley or cilantro":60,"pearled barley":200,"red miso":275,"bean sprout":104,"grind cornmeal":157,"cooked chickpea":164,"tomato puree":250,"chicken or vegetable broth":221,"raw pistachio":123,"flavor extract":208,"light lager":236,"sweet rice wine":235.4,"or more if needed warm water":237,"marsala wine":235.4,"dry white wine such as pinot grigio":235.2,"sherry wine":235.4};function _a(n){return!Number.isFinite(n)||n<=0?n:n<1?Math.round(n*8)/8:n<10?Math.round(n*4)/4:n<100?Math.round(n*2)/2:Math.round(n)}function bv(n,e){if(typeof n.quantity!="number"||!Number.isFinite(n.quantity))return n;const t=_a(n.quantity*e);return{...n,quantity:t,amount:`${Td(t)}${n.unit?` ${n.unit}`:""}`.trim()}}const Mg=["Produce","Meat & Seafood","Dairy & Eggs","Bakery","Pantry","Frozen","Household","Other"],Ug={produce:"Produce",herb:"Produce",herbs:"Produce",vegetable:"Produce",vegetables:"Produce",fruit:"Produce",fruits:"Produce",garnish:"Produce",meat:"Meat & Seafood","meat & seafood":"Meat & Seafood",seafood:"Meat & Seafood","deli & prepared":"Meat & Seafood",protein:"Meat & Seafood",proteins:"Meat & Seafood",poultry:"Meat & Seafood",beef:"Meat & Seafood",pork:"Meat & Seafood",fish:"Meat & Seafood",dairy:"Dairy & Eggs","dairy & eggs":"Dairy & Eggs",cheese:"Dairy & Eggs",eggs:"Dairy & Eggs",bakery:"Bakery","bakery & bread":"Bakery",bread:"Bakery",frozen:"Frozen","frozen foods":"Frozen",pantry:"Pantry",spices:"Pantry",spice:"Pantry",seasoning:"Pantry",seasonings:"Pantry","baking & spices":"Pantry","pantry & condiments":"Pantry","canned & dry goods":"Pantry","breakfast & cereal":"Pantry",snacks:"Pantry",liquid:"Pantry",liquids:"Pantry",fat:"Pantry",fats:"Pantry",oil:"Pantry",oils:"Pantry",condiment:"Pantry",condiments:"Pantry",sauce:"Pantry",sauces:"Pantry",grain:"Pantry",grains:"Pantry",baking:"Pantry",canned:"Pantry",household:"Household","paper & household":"Household",cleaning:"Household","personal care":"Household",other:"Other","beer & wine":"Other",beverages:"Other",pet:"Other",baby:"Other","health & pharmacy":"Other"},xg=[[/\b(broth|stock|bouillon)\b/i,"Pantry"],[/\b(paper towels?|toilet paper|dish soap|laundry detergent|parchment paper|wax paper|aluminum foil|tin foil|plastic wrap|trash bags?|sponges?|napkins?|ziploc)\b/i,"Household"],[/\b(chicken|beef|pork|steak|bacon|sausage|turkey|lamb|shrimp|salmon|cod|fish|tuna|halibut|crab|lobster|scallops?|tofu)\b/i,"Meat & Seafood"],[/\b(milk|cream|butter|cheese|yogurt|yoghurt|eggs?|buttermilk|parmesan|mozzarella|cheddar|feta|ricotta)\b/i,"Dairy & Eggs"],[/\b(bread|tortillas?|buns?|rolls?|baguette|pita|naan|bagels?)\b/i,"Bakery"],[/\b(frozen|ice cream)\b/i,"Frozen"],[/\b(salt|black pepper|white pepper|peppercorns?|paprika|cumin|coriander|cinnamon|oregano|chili powder|turmeric|nutmeg|cayenne|garlic powder|onion powder|seasoning|spices?)\b/i,"Pantry"],[/\b(onions?|garlic|ginger|peppers?|tomato(?:es)?|potato(?:es)?|carrots?|celery|lemons?|limes?|cilantro|parsley|basil|thyme|spinach|lettuce|cabbage|broccoli|cauliflower|mushrooms?|avocados?|apples?|scallions?|shallots?|herbs?|corn|cucumbers?|zucchini|peas|arugula|kale)\b/i,"Produce"],[/\b(oil|vinegar|flour|sugar|rice|pasta|beans?|chickpeas?|lentils?|sauce|paste|honey|syrup|canned|powder|extract|water|broth|oats)\b/i,"Pantry"]];function Fg(n,e){const t=String(e??"").trim().toLowerCase();if(t){const i=Ug[t];if(i&&i!=="Other")return i}const r=String(n??"");for(const[i,s]of xg)if(i.test(r))return s;return"Other"}const Bg=["salt","kosher salt","table salt","sea salt","black pepper","olive oil","vegetable oil","canola oil","sesame oil","butter","garlic","garlic powder","onion","onion powder","all-purpose flour","sugar","brown sugar","baking powder","baking soda","soy sauce","white vinegar","apple cider vinegar","balsamic vinegar","rice vinegar","honey","dijon mustard","vanilla extract","cornstarch","dried oregano","paprika","smoked paprika","ground cumin","chili powder","red pepper flakes","cinnamon","bay leaf","water"],jg=["organic"],Gg={salt:["kosher","sea","table","flaky","flake","maldon","fine","coarse","iodized","pink","himalayan","celtic","fleur de sel","finishing","pickling"],"kosher salt":["coarse","fine","diamond crystal","morton"],"sea salt":["flaky","flake","fine","coarse","maldon","fleur de sel","grey","gray"],"table salt":["iodized","fine","plain"],pepper:["black","cracked","ground","whole","coarse","fine","tellicherry","lampong"],"black pepper":["cracked","ground","whole","coarse","fine","tellicherry","lampong"],"olive oil":["extra virgin","extra light","virgin","pure","light","cold pressed","first cold pressed","unfiltered","refined","evoo","robust","mild","classic","regular"],"vegetable oil":["neutral","pure","light","refined"],"canola oil":["neutral","pure","light","refined","expeller pressed"],"sesame oil":["toasted","dark","light","roasted","pure","untoasted"],oil:["olive","extra virgin olive","vegetable","canola","neutral","cooking"],butter:["unsalted","salted","sweet cream","cultured","european","european style","irish","grass fed","whipped","stick","clarified"],garlic:["raw","whole"],"garlic powder":["granulated","fine"],onion:["yellow","white","brown","spanish"],flour:["all purpose","ap","unbleached all purpose","bleached all purpose","unbleached","bleached","plain","white"],"all purpose flour":["unbleached","bleached","enriched","sifted"],sugar:["granulated","white","cane","raw","superfine","caster","fine","regular","table"],"brown sugar":["light","dark","golden","soft"],"soy sauce":["low sodium","reduced sodium","less sodium","light","dark","regular","naturally brewed","gluten free"],"white vinegar":["distilled","plain","regular"],"apple cider vinegar":["raw","unfiltered"],"balsamic vinegar":["aged","regular","modena"],"rice vinegar":["unseasoned","seasoned","plain","white"],honey:["raw","wildflower","clover","local","pure","runny","liquid","clear","golden"],"dijon mustard":["smooth","creamy","whole grain","french"],"vanilla extract":["pure","natural","madagascar","mexican"],paprika:["sweet","hungarian","regular","ground"],"smoked paprika":["sweet","hot","spanish","ground"],"ground cumin":["toasted"],cumin:["ground","whole","toasted"],"chili powder":["mild","regular"],"red pepper flake":["crushed","dried","hot"],cinnamon:["ground","ceylon","saigon","cassia","sweet"],"bay leaf":["dried","whole","turkish","california"],water:["warm","cold","hot","cool","filtered","ice","boiling","lukewarm","tap","room temp","distilled"],potato:["russet","yukon gold","gold","white","idaho"]};function qg(n,e){const t=[...jg,...Gg[e]??[]].sort((i,s)=>s.length-i.length);let r=n.trim();for(;r.length>0;){let i=!1;for(const s of t){if(r===s)return!0;if(r.startsWith(`${s} `)){r=r.slice(s.length+1).trim(),i=!0;break}}if(!i)return!1}return!0}function vv(n,e){const t=Po(n);if(!t)return!1;for(const r of e){const i=Po(r);if(i){if(t===i)return!0;if(t.endsWith(` ${i}`)){const s=t.slice(0,-(i.length+1));if(qg(s,i))return!0}}}return!1}const $g="(?:almond|cashew|coconut|flax|hazelnut|hemp|macadamia|nut|oat|pea|pistachio|plant|plant based|rice|soy|soya|walnut)",El="(?:turkey|chicken|beef|lamb|veal|duck|bison|salmon|tempeh|coconut|eggplant|mushroom|soy|tofu|halal|kosher)",Hg="(?:beyond|impossible|turkey|chicken|duck|salmon|tuna|shrimp|crab|fish|tempeh|coconut|eggplant|mushroom|soy|tofu|bean|black bean|lentil|chickpea|garden)",Il="(?: (?:and apple|apple|breast|italian|breakfast|smoked|hot|sweet|spicy|ground|maple|jalapeno|summer|link|andouille|style))*",Tl="(?:bacon|sausage|ham|chorizo|pepperoni|salami|hot dog|kielbasa|bratwurst|brat|prosciutto|pastrami|jerky)",wl=`
  pork, bacon, ham, prosciutto, pancetta, guanciale, sausage, chorizo, salami, pepperoni, lard, lardon, carnitas,
  speck, soppressata, capicola, coppa, mortadella, nduja, andouille, kielbasa, bratwurst, brat, wurst, hot dog,
  frankfurter, spam, spare rib, sparerib, baby back rib, char siu, chicharron, crackling, tasso, fatback, jamon,
  banger, black pudding, gammon, linguica, longaniza, bologna, liverwurst`,ya=[{id:"dairy",label:"Dairy",foods:`
      milk, butter, cream, cheese, yogurt, yoghurt, buttermilk, ghee, whey, casein, caseinate, lactose, curd,
      creamer, half and half, halfandhalf, sour cream, creme, creme fraiche, crema, kefir, labneh, lebneh, skyr, quark,
      parmesan, parmigiano, reggiano, mozzarella, cheddar, feta, ricotta, mascarpone, gruyere, brie, camembert,
      gouda, edam, provolone, pecorino, romano, asiago, manchego, havarti, fontina, emmental, emmentaler,
      jarlsberg, swiss, burrata, stracciatella, halloumi, paneer, queso, cotija, oaxaca, monterey jack,
      pepper jack, colby, muenster, munster, gorgonzola, roquefort, stilton, limburger, taleggio, raclette,
      boursin, velveeta, neufchatel, cheesecake, custard, gelato, dulce de leche, alfredo, bechamel, mornay,
      hollandaise, ranch, tzatziki, white chocolate, milk chocolate, butterscotch, caramel, toffee, nutella, pesto, tiramisu, brioche, croissant,
      naan, shortbread, puff pastry`,lookalikes:[`${$g} (?:milk )?(?:milk|cream|yogurt|yoghurt|butter|cheese|creamer|ice cream|whipped cream|sour cream|cream cheese|condensed milk|half and half)`,"(?:peanut|sunflower|sunflower seed|seed|pecan|apple|cocoa|cacao|shea|pumpkin|cookie|sesame|tahini|pear|plum) butter","cream of (?:tartar|coconut|wheat|rice)","cream (?:soda|sherry|style)","butter (?:lettuce|bean)","butterhead","bread and butter pickle","swiss chard","romano bean","(?:bean|tofu) curd","creme de (?:menthe|cassis|cacao|violette)"],freeWords:"dairy, milk, non dairy, nondairy",absentIn:"vegan",aliases:"milk, lactose, casein, cow milk, milk protein"},{id:"gluten",label:"Gluten",foods:`
      flour, wheat, barley, rye, spelt, kamut, farro, freekeh, bulgur, bulghur, semolina, durum, triticale, einkorn,
      seitan, couscous, malt, malted, beer, ale, lager, stout, wheat germ,
      pasta, noodle, spaghetti, spaghettini, linguine, linguini, fettuccine, fettuccini, fettucine, tagliatelle,
      pappardelle, penne, rigatoni, ziti, macaroni, mac and cheese, rotini, fusilli, farfalle, orzo, ditalini,
      orecchiette, cavatappi, cavatelli, conchiglie, jumbo shell, lasagna, lasagne, cannelloni, manicotti,
      ravioli, tortellini, tortelloni, agnolotti, gnocchi, bucatini, capellini, angel hair, vermicelli, gemelli,
      campanelle, tubetti, acini di pepe, pastina, casarecce, ramen, udon, somen, soba, lo mein, chow mein,
      wonton, gyoza, dumpling, potsticker, egg roll, wrapper,
      bread, cornbread, breadcrumb, breadstick, breading, breaded, panko, crouton, crumb, stuffing, tortilla, pita, naan,
      lavash, flatbread, focaccia, ciabatta, baguette, brioche, challah, sourdough, bagel, muffin, bun, roll,
      croissant, toast, crostini, bruschetta, biscuit, scone, cracker, graham, matzo, matzah, matza, pretzel,
      cookie, cookies, biscotti, shortbread, cake, cheesecake, pancake, waffle, crepe, pastry, phyllo, filo, pie crust,
      pie shell, crust, pizza, dough, ladyfinger, wafer, oreo, doughnut, donut, brownie, brownies, tempura, batter, roux,
      soy sauce, shoyu, teriyaki, hoisin, ponzu, oyster sauce, gravy, cream of mushroom, cream of chicken,
      cream of celery, imitation crab, surimi, fish stick, nugget`,lookalikes:["(?:almond|amaranth|arrowroot|banana|bean|besan|buckwheat|cassava|chickpea|coconut|corn|fava bean|garbanzo|garbanzo bean|glutinous rice|gram|hazelnut|lentil|masa|millet|oat|potato|quinoa|rice|sorghum|soy|sweet rice|tapioca|teff|tigernut) flour","(?:almond flour|cassava|corn|grain free) tortilla","tortilla chip","(?:bean thread|buckwheat|cellophane|cucumber|glass|kelp|konjac|mung bean|palm|rice|rice stick|shirataki|sweet potato|zucchini) (?:noodle|vermicelli)","vermicelli rice noodle","(?:black bean|chickpea|corn|lentil|quinoa|rice|brown rice|red lentil) (?:pasta|spaghetti|penne|macaroni|rotini|fusilli|linguine|elbow)","spaghetti squash","rice (?:paper wrapper|paper roll|paper|cake|cracker)","(?:ginger|root) (?:beer|ale)","bread and butter pickle","lettuce wrapper"],freeWords:"gluten",aliases:"wheat, celiac, coeliac"},{id:"tree-nuts",label:"Tree Nuts",foods:`
      nut, almond, walnut, pecan, cashew, pistachio, hazelnut, filbert, macadamia, pine nut, pignoli, brazil nut,
      chestnut, marcona, marzipan, praline, frangipane, amaretti, amaretto, nutella, gianduja, nougat, pesto,
      baklava, orgeat, romesco, dukkah, trail mix`,lookalikes:["water chestnut","chestnut mushroom","(?:corn|soy|tiger|grape) nut"],freeWords:"nut, tree nut",aliases:"nut, all nut"},{id:"peanuts",label:"Peanuts",foods:"peanut, groundnut, nut, satay, trail mix, kung pao, pad thai",lookalikes:["(?:pine|brazil|macadamia|tree|corn|soy|tiger|grape) nut"],freeWords:"peanut, nut",aliases:"nut, all nut, groundnut"},{id:"shellfish",label:"Shellfish",foods:`
      shellfish, seafood, shrimp, prawn, crab, crabmeat, lobster, langoustine, langostino, scampi, scallop, clam,
      mussel, oyster, crayfish, crawfish, calamari, squid, octopus, cuttlefish, conch, abalone, cockle, whelk,
      snail, escargot, krill, sea urchin, clamato, cioppino, bouillabaisse, xo sauce, belacan, surimi`,lookalikes:["(?:king )?oyster mushroom","oyster cracker","crab apple"],freeWords:"shellfish",absentIn:"vegetarian",aliases:"seafood, crustacean, crustacean shellfish, mollusc, mollusk"},{id:"fish",label:"Fish",foods:`
      fish, seafood, salmon, tuna, ahi, cod, halibut, trout, tilapia, mackerel, sardine, anchovy, anchovie, herring,
      kipper, swordfish, catfish, whitefish, monkfish, rockfish, bluefish, tilefish, branzino, bronzino,
      barramundi, sole, flounder, perch, pike, pollock, haddock, hake, grouper, snapper, mahi, wahoo, bass,
      turbot, eel, unagi, smelt, arctic char, sturgeon, caviar, roe, tobiko, masago, ikura, lox, gravlax,
      hamachi, yellowtail, sablefish, bonito, katsuobushi, dashi, surimi, imitation crab, worcestershire, caesar,
      nam pla, nuoc mam, bouillabaisse, cioppino`,freeWords:"fish",absentIn:"vegetarian",aliases:"seafood, finfish"},{id:"eggs",label:"Eggs",foods:`
      egg, mayonnaise, mayo, aioli, meringue, hollandaise, bearnaise, custard, quiche, frittata, brioche, challah,
      eggnog, tartar sauce, caesar dressing, ranch, ladyfinger, sponge cake, pound cake, angel food cake, brownie, brownies,
      tiramisu, tamagoyaki, fresh pasta, lemon curd, lime curd`,lookalikes:["(?:flax|flaxseed|chia) egg","egg replacer"],freeWords:"egg",absentIn:"vegan"},{id:"soy",label:"Soy",foods:`
      soy, soya, soybean, soy sauce, shoyu, tamari, tofu, tempeh, edamame, miso, natto, bean curd, liquid amino,
      hoisin, teriyaki, ponzu, gochujang, doenjang, kecap manis, black bean sauce, oyster sauce, tvp,
      textured vegetable protein, yuba, okara`,freeWords:"soy, soya",aliases:"soya, soybean"},{id:"pork",label:"Pork",foods:wl,lookalikes:[`${El}${Il} ${Tl}`,`${El} spare rib`],freeWords:"pork",absentIn:"vegetarian"},{id:"red-meat",label:"Red Meat",foods:`${wl},
      beef, steak, brisket, chuck, sirloin, ribeye, rib eye, short rib, tenderloin, filet mignon, flank, tri tip,
      hanger, oxtail, ground round, hamburger, burger, meatball, meatloaf, pastrami, bresaola, gyro, jerky, lamb, mutton,
      venison, bison, buffalo, elk, veal, goat, suet, tallow`,lookalikes:[`${Hg}${Il} (?:${Tl}|meatball|meatloaf|burger|tenderloin|gyro)`,"(?:cabbage|cauliflower|chicken|halibut|mushroom|portobello|salmon|swordfish|tofu|tuna|turkey) steak","(?:burger|hamburger|hot dog|slider|sausage) (?:bun|roll|seasoning|pickle)","steak (?:sauce|seasoning|rub|fry|fries)","buffalo (?:sauce|wing|chicken|cauliflower|mozzarella|hot sauce)","goat (?:cheese|milk|butter|gouda|yogurt)"],freeWords:"meat, red meat",absentIn:"vegetarian"},{id:"sesame",label:"Sesame",foods:"sesame, tahini, hummus, halva, halvah, gomasio, zaatar, za atar, dukkah, everything bagel, benne",freeWords:"sesame"}],zg=new Set(["sesame"]);function Ki(n){return(n??"").split(",").map(e=>e.trim().replace(/\s+/g," ")).filter(Boolean)}const Sv=ya.filter(n=>!zg.has(n.id)).map(n=>({id:n.id,label:n.label,keywords:Ki(n.foods)}));function ko(n){return n.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")}function lt(n,e=""){return new RegExp(`\\b(?:${n.join("|")})\\b`,e)}function ft(n){return n.normalize("NFD").replace(/[\u0300-\u036f'’]/g,"").toLowerCase().replace(/[,;()[\]/+&]/g," , ").replace(/[^a-z0-9, ]+/g," ").split(/\s+/).filter(Boolean).map(kt).join(" ").replace(/\bgf\b/g,"gluten free")}const Kg={vegan:lt(["vegan","plant based"]),vegetarian:lt(["vegan","plant based","vegetarian","veggie","meatless"])},Wg=lt(["if","optional","optionally","preferably","needed","regular"]);function Yg(n){const e=Ki(n.freeWords),t=e.map(r=>r.startsWith("non")?r:`${r} (?:free|less)`);return e.includes("egg")&&t.push("eggless"),{id:n.id,foods:lt(Ki(n.foods).map(r=>ko(ft(r)))),lookalikes:n.lookalikes?lt(n.lookalikes,"g"):null,free:lt(t,"g"),ownName:lt([...n.label.toLowerCase().split(" ").map(kt),"creamer"]),plantBased:n.absentIn?Kg[n.absentIn]:null}}const Qg=new Map(ya.map(n=>[n.id,Yg(n)])),No=new Map;for(const n of ya){const e=[n.id,n.label,...Ki(n.aliases)].map(ft);for(const t of new Set(e))No.set(t,[...No.get(t)??[],n.id])}function Al(n){const e=ft(n).replace(/ (?:free|allergy|intolerance)$/,"").replace(/^(?:no|contain) /,"");return No.get(e)??[]}function Jg(n,e){return(e.lookalikes?n.replace(e.lookalikes," "):n).replace(/\bhalf and half\b/g,"halfandhalf").split(/,| or | and | with | plus /).some(r=>{var s;const i=r.replace(e.free," ");return e.foods.test(i)?Wg.test(r)?!0:(s=e.plantBased)!=null&&s.test(r)?!1:i===r||e.ownName.test(i):!1})}const bl=/^no |\bfree$/,Xg=2e4,yi=new Map;function Zg(n){const e=yi.get(n);if(e)return e;const t=ft(n),r=new Set;for(const i of Qg.values())Jg(t,i)&&r.add(i.id);return yi.size>=Xg&&yi.clear(),yi.set(n,r),r}function e_(n){const e=Po(ft(n).replace(/,/g," "))||ft(n);if(!e)return()=>!1;const t=lt([ko(e)]),r=lt([`${ko(e)} free`],"g");return i=>t.test(ft(i).replace(r," "))}function Rv(n,e,t,r=[]){if(t.length===0)return[];const i=[],s=new Set;for(const a of t){const c=a.trim(),u=c.toLowerCase();if(!c||s.has(u))continue;const h=Al(c);let f;if(h.length>0){const p=R=>{const A=Zg(R);return h.some(O=>A.has(O))},g=R=>Al(R).some(A=>h.includes(A)),y=R=>bl.test(ft(R))&&g(R),P=e.some(y)?[]:e;f=n.some(p)||r.some(R=>!bl.test(ft(R))&&g(R))||P.some(R=>p(R)||g(R))}else{const p=e_(c);f=n.some(p)||e.some(p)||r.some(g=>g.trim().toLowerCase()===u)}f&&(s.add(u),i.push(c))}return i}function Pv(n){return n.some(e=>e.trim().length>0)}const bd=["Chicken","Beef","Pork","Seafood","Fish","Vegetarian","Vegan","Other"],Oo=new Map(bd.map((n,e)=>[n.toLowerCase(),e])),t_=100;function vd(n){if(typeof n!="string")return null;const e=n.trim();if(!e)return null;const t=e.toLowerCase(),r=Oo.get(t);return r!==void 0?bd[r]:e.slice(0,t_)}function Cv(n,e){const t=typeof n=="string"?n.trim().toLowerCase():"",r=e.trim().toLowerCase();return!t||!r?!1:t===r||t.includes(r)}function kv(n){const e=new Map;for(const t of n){const r=vd(t);if(!r)continue;const i=r.toLowerCase();e.has(i)||e.set(i,r)}return[...e.values()].sort((t,r)=>{const i=Oo.get(t.toLowerCase()),s=Oo.get(r.toLowerCase());return i!==void 0&&s!==void 0?i-s:i!==void 0?-1:s!==void 0?1:t.localeCompare(r)})}var n_={};/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */var vl;(function(n){n.OUTCOME_UNSPECIFIED="OUTCOME_UNSPECIFIED",n.OUTCOME_OK="OUTCOME_OK",n.OUTCOME_FAILED="OUTCOME_FAILED",n.OUTCOME_DEADLINE_EXCEEDED="OUTCOME_DEADLINE_EXCEEDED"})(vl||(vl={}));var Sl;(function(n){n.LANGUAGE_UNSPECIFIED="LANGUAGE_UNSPECIFIED",n.PYTHON="PYTHON"})(Sl||(Sl={}));var Rl;(function(n){n.SCHEDULING_UNSPECIFIED="SCHEDULING_UNSPECIFIED",n.SILENT="SILENT",n.WHEN_IDLE="WHEN_IDLE",n.INTERRUPT="INTERRUPT"})(Rl||(Rl={}));var $;(function(n){n.TYPE_UNSPECIFIED="TYPE_UNSPECIFIED",n.STRING="STRING",n.NUMBER="NUMBER",n.INTEGER="INTEGER",n.BOOLEAN="BOOLEAN",n.ARRAY="ARRAY",n.OBJECT="OBJECT",n.NULL="NULL"})($||($={}));var Pl;(function(n){n.MODE_UNSPECIFIED="MODE_UNSPECIFIED",n.MODE_DYNAMIC="MODE_DYNAMIC"})(Pl||(Pl={}));var Cl;(function(n){n.API_SPEC_UNSPECIFIED="API_SPEC_UNSPECIFIED",n.SIMPLE_SEARCH="SIMPLE_SEARCH",n.ELASTIC_SEARCH="ELASTIC_SEARCH"})(Cl||(Cl={}));var kl;(function(n){n.AUTH_TYPE_UNSPECIFIED="AUTH_TYPE_UNSPECIFIED",n.NO_AUTH="NO_AUTH",n.API_KEY_AUTH="API_KEY_AUTH",n.HTTP_BASIC_AUTH="HTTP_BASIC_AUTH",n.GOOGLE_SERVICE_ACCOUNT_AUTH="GOOGLE_SERVICE_ACCOUNT_AUTH",n.OAUTH="OAUTH",n.OIDC_AUTH="OIDC_AUTH"})(kl||(kl={}));var Nl;(function(n){n.HTTP_IN_UNSPECIFIED="HTTP_IN_UNSPECIFIED",n.HTTP_IN_QUERY="HTTP_IN_QUERY",n.HTTP_IN_HEADER="HTTP_IN_HEADER",n.HTTP_IN_PATH="HTTP_IN_PATH",n.HTTP_IN_BODY="HTTP_IN_BODY",n.HTTP_IN_COOKIE="HTTP_IN_COOKIE"})(Nl||(Nl={}));var Ol;(function(n){n.PHISH_BLOCK_THRESHOLD_UNSPECIFIED="PHISH_BLOCK_THRESHOLD_UNSPECIFIED",n.BLOCK_LOW_AND_ABOVE="BLOCK_LOW_AND_ABOVE",n.BLOCK_MEDIUM_AND_ABOVE="BLOCK_MEDIUM_AND_ABOVE",n.BLOCK_HIGH_AND_ABOVE="BLOCK_HIGH_AND_ABOVE",n.BLOCK_HIGHER_AND_ABOVE="BLOCK_HIGHER_AND_ABOVE",n.BLOCK_VERY_HIGH_AND_ABOVE="BLOCK_VERY_HIGH_AND_ABOVE",n.BLOCK_ONLY_EXTREMELY_HIGH="BLOCK_ONLY_EXTREMELY_HIGH"})(Ol||(Ol={}));var Dl;(function(n){n.THINKING_LEVEL_UNSPECIFIED="THINKING_LEVEL_UNSPECIFIED",n.LOW="LOW",n.MEDIUM="MEDIUM",n.HIGH="HIGH",n.MINIMAL="MINIMAL"})(Dl||(Dl={}));var Ll;(function(n){n.HARM_CATEGORY_UNSPECIFIED="HARM_CATEGORY_UNSPECIFIED",n.HARM_CATEGORY_HARASSMENT="HARM_CATEGORY_HARASSMENT",n.HARM_CATEGORY_HATE_SPEECH="HARM_CATEGORY_HATE_SPEECH",n.HARM_CATEGORY_SEXUALLY_EXPLICIT="HARM_CATEGORY_SEXUALLY_EXPLICIT",n.HARM_CATEGORY_DANGEROUS_CONTENT="HARM_CATEGORY_DANGEROUS_CONTENT",n.HARM_CATEGORY_CIVIC_INTEGRITY="HARM_CATEGORY_CIVIC_INTEGRITY",n.HARM_CATEGORY_IMAGE_HATE="HARM_CATEGORY_IMAGE_HATE",n.HARM_CATEGORY_IMAGE_DANGEROUS_CONTENT="HARM_CATEGORY_IMAGE_DANGEROUS_CONTENT",n.HARM_CATEGORY_IMAGE_HARASSMENT="HARM_CATEGORY_IMAGE_HARASSMENT",n.HARM_CATEGORY_IMAGE_SEXUALLY_EXPLICIT="HARM_CATEGORY_IMAGE_SEXUALLY_EXPLICIT",n.HARM_CATEGORY_JAILBREAK="HARM_CATEGORY_JAILBREAK"})(Ll||(Ll={}));var Vl;(function(n){n.HARM_BLOCK_METHOD_UNSPECIFIED="HARM_BLOCK_METHOD_UNSPECIFIED",n.SEVERITY="SEVERITY",n.PROBABILITY="PROBABILITY"})(Vl||(Vl={}));var Ml;(function(n){n.HARM_BLOCK_THRESHOLD_UNSPECIFIED="HARM_BLOCK_THRESHOLD_UNSPECIFIED",n.BLOCK_LOW_AND_ABOVE="BLOCK_LOW_AND_ABOVE",n.BLOCK_MEDIUM_AND_ABOVE="BLOCK_MEDIUM_AND_ABOVE",n.BLOCK_ONLY_HIGH="BLOCK_ONLY_HIGH",n.BLOCK_NONE="BLOCK_NONE",n.OFF="OFF"})(Ml||(Ml={}));var Ul;(function(n){n.FINISH_REASON_UNSPECIFIED="FINISH_REASON_UNSPECIFIED",n.STOP="STOP",n.MAX_TOKENS="MAX_TOKENS",n.SAFETY="SAFETY",n.RECITATION="RECITATION",n.LANGUAGE="LANGUAGE",n.OTHER="OTHER",n.BLOCKLIST="BLOCKLIST",n.PROHIBITED_CONTENT="PROHIBITED_CONTENT",n.SPII="SPII",n.MALFORMED_FUNCTION_CALL="MALFORMED_FUNCTION_CALL",n.IMAGE_SAFETY="IMAGE_SAFETY",n.UNEXPECTED_TOOL_CALL="UNEXPECTED_TOOL_CALL",n.IMAGE_PROHIBITED_CONTENT="IMAGE_PROHIBITED_CONTENT",n.NO_IMAGE="NO_IMAGE",n.IMAGE_RECITATION="IMAGE_RECITATION",n.IMAGE_OTHER="IMAGE_OTHER"})(Ul||(Ul={}));var xl;(function(n){n.HARM_PROBABILITY_UNSPECIFIED="HARM_PROBABILITY_UNSPECIFIED",n.NEGLIGIBLE="NEGLIGIBLE",n.LOW="LOW",n.MEDIUM="MEDIUM",n.HIGH="HIGH"})(xl||(xl={}));var Fl;(function(n){n.HARM_SEVERITY_UNSPECIFIED="HARM_SEVERITY_UNSPECIFIED",n.HARM_SEVERITY_NEGLIGIBLE="HARM_SEVERITY_NEGLIGIBLE",n.HARM_SEVERITY_LOW="HARM_SEVERITY_LOW",n.HARM_SEVERITY_MEDIUM="HARM_SEVERITY_MEDIUM",n.HARM_SEVERITY_HIGH="HARM_SEVERITY_HIGH"})(Fl||(Fl={}));var Bl;(function(n){n.URL_RETRIEVAL_STATUS_UNSPECIFIED="URL_RETRIEVAL_STATUS_UNSPECIFIED",n.URL_RETRIEVAL_STATUS_SUCCESS="URL_RETRIEVAL_STATUS_SUCCESS",n.URL_RETRIEVAL_STATUS_ERROR="URL_RETRIEVAL_STATUS_ERROR",n.URL_RETRIEVAL_STATUS_PAYWALL="URL_RETRIEVAL_STATUS_PAYWALL",n.URL_RETRIEVAL_STATUS_UNSAFE="URL_RETRIEVAL_STATUS_UNSAFE"})(Bl||(Bl={}));var jl;(function(n){n.BLOCKED_REASON_UNSPECIFIED="BLOCKED_REASON_UNSPECIFIED",n.SAFETY="SAFETY",n.OTHER="OTHER",n.BLOCKLIST="BLOCKLIST",n.PROHIBITED_CONTENT="PROHIBITED_CONTENT",n.IMAGE_SAFETY="IMAGE_SAFETY",n.MODEL_ARMOR="MODEL_ARMOR",n.JAILBREAK="JAILBREAK"})(jl||(jl={}));var Gl;(function(n){n.TRAFFIC_TYPE_UNSPECIFIED="TRAFFIC_TYPE_UNSPECIFIED",n.ON_DEMAND="ON_DEMAND",n.PROVISIONED_THROUGHPUT="PROVISIONED_THROUGHPUT"})(Gl||(Gl={}));var ql;(function(n){n.MODALITY_UNSPECIFIED="MODALITY_UNSPECIFIED",n.TEXT="TEXT",n.IMAGE="IMAGE",n.AUDIO="AUDIO"})(ql||(ql={}));var $l;(function(n){n.MEDIA_RESOLUTION_UNSPECIFIED="MEDIA_RESOLUTION_UNSPECIFIED",n.MEDIA_RESOLUTION_LOW="MEDIA_RESOLUTION_LOW",n.MEDIA_RESOLUTION_MEDIUM="MEDIA_RESOLUTION_MEDIUM",n.MEDIA_RESOLUTION_HIGH="MEDIA_RESOLUTION_HIGH"})($l||($l={}));var Hl;(function(n){n.TUNING_MODE_UNSPECIFIED="TUNING_MODE_UNSPECIFIED",n.TUNING_MODE_FULL="TUNING_MODE_FULL",n.TUNING_MODE_PEFT_ADAPTER="TUNING_MODE_PEFT_ADAPTER"})(Hl||(Hl={}));var zl;(function(n){n.ADAPTER_SIZE_UNSPECIFIED="ADAPTER_SIZE_UNSPECIFIED",n.ADAPTER_SIZE_ONE="ADAPTER_SIZE_ONE",n.ADAPTER_SIZE_TWO="ADAPTER_SIZE_TWO",n.ADAPTER_SIZE_FOUR="ADAPTER_SIZE_FOUR",n.ADAPTER_SIZE_EIGHT="ADAPTER_SIZE_EIGHT",n.ADAPTER_SIZE_SIXTEEN="ADAPTER_SIZE_SIXTEEN",n.ADAPTER_SIZE_THIRTY_TWO="ADAPTER_SIZE_THIRTY_TWO"})(zl||(zl={}));var Kl;(function(n){n.JOB_STATE_UNSPECIFIED="JOB_STATE_UNSPECIFIED",n.JOB_STATE_QUEUED="JOB_STATE_QUEUED",n.JOB_STATE_PENDING="JOB_STATE_PENDING",n.JOB_STATE_RUNNING="JOB_STATE_RUNNING",n.JOB_STATE_SUCCEEDED="JOB_STATE_SUCCEEDED",n.JOB_STATE_FAILED="JOB_STATE_FAILED",n.JOB_STATE_CANCELLING="JOB_STATE_CANCELLING",n.JOB_STATE_CANCELLED="JOB_STATE_CANCELLED",n.JOB_STATE_PAUSED="JOB_STATE_PAUSED",n.JOB_STATE_EXPIRED="JOB_STATE_EXPIRED",n.JOB_STATE_UPDATING="JOB_STATE_UPDATING",n.JOB_STATE_PARTIALLY_SUCCEEDED="JOB_STATE_PARTIALLY_SUCCEEDED"})(Kl||(Kl={}));var Wl;(function(n){n.TUNING_TASK_UNSPECIFIED="TUNING_TASK_UNSPECIFIED",n.TUNING_TASK_I2V="TUNING_TASK_I2V",n.TUNING_TASK_T2V="TUNING_TASK_T2V",n.TUNING_TASK_R2V="TUNING_TASK_R2V"})(Wl||(Wl={}));var Yl;(function(n){n.MEDIA_RESOLUTION_UNSPECIFIED="MEDIA_RESOLUTION_UNSPECIFIED",n.MEDIA_RESOLUTION_LOW="MEDIA_RESOLUTION_LOW",n.MEDIA_RESOLUTION_MEDIUM="MEDIA_RESOLUTION_MEDIUM",n.MEDIA_RESOLUTION_HIGH="MEDIA_RESOLUTION_HIGH",n.MEDIA_RESOLUTION_ULTRA_HIGH="MEDIA_RESOLUTION_ULTRA_HIGH"})(Yl||(Yl={}));var Ql;(function(n){n.FEATURE_SELECTION_PREFERENCE_UNSPECIFIED="FEATURE_SELECTION_PREFERENCE_UNSPECIFIED",n.PRIORITIZE_QUALITY="PRIORITIZE_QUALITY",n.BALANCED="BALANCED",n.PRIORITIZE_COST="PRIORITIZE_COST"})(Ql||(Ql={}));var Jl;(function(n){n.UNSPECIFIED="UNSPECIFIED",n.BLOCKING="BLOCKING",n.NON_BLOCKING="NON_BLOCKING"})(Jl||(Jl={}));var Xl;(function(n){n.MODE_UNSPECIFIED="MODE_UNSPECIFIED",n.MODE_DYNAMIC="MODE_DYNAMIC"})(Xl||(Xl={}));var Zl;(function(n){n.ENVIRONMENT_UNSPECIFIED="ENVIRONMENT_UNSPECIFIED",n.ENVIRONMENT_BROWSER="ENVIRONMENT_BROWSER"})(Zl||(Zl={}));var eu;(function(n){n.MODE_UNSPECIFIED="MODE_UNSPECIFIED",n.AUTO="AUTO",n.ANY="ANY",n.NONE="NONE",n.VALIDATED="VALIDATED"})(eu||(eu={}));var tu;(function(n){n.BLOCK_LOW_AND_ABOVE="BLOCK_LOW_AND_ABOVE",n.BLOCK_MEDIUM_AND_ABOVE="BLOCK_MEDIUM_AND_ABOVE",n.BLOCK_ONLY_HIGH="BLOCK_ONLY_HIGH",n.BLOCK_NONE="BLOCK_NONE"})(tu||(tu={}));var nu;(function(n){n.DONT_ALLOW="DONT_ALLOW",n.ALLOW_ADULT="ALLOW_ADULT",n.ALLOW_ALL="ALLOW_ALL"})(nu||(nu={}));var ru;(function(n){n.auto="auto",n.en="en",n.ja="ja",n.ko="ko",n.hi="hi",n.zh="zh",n.pt="pt",n.es="es"})(ru||(ru={}));var iu;(function(n){n.MASK_MODE_DEFAULT="MASK_MODE_DEFAULT",n.MASK_MODE_USER_PROVIDED="MASK_MODE_USER_PROVIDED",n.MASK_MODE_BACKGROUND="MASK_MODE_BACKGROUND",n.MASK_MODE_FOREGROUND="MASK_MODE_FOREGROUND",n.MASK_MODE_SEMANTIC="MASK_MODE_SEMANTIC"})(iu||(iu={}));var su;(function(n){n.CONTROL_TYPE_DEFAULT="CONTROL_TYPE_DEFAULT",n.CONTROL_TYPE_CANNY="CONTROL_TYPE_CANNY",n.CONTROL_TYPE_SCRIBBLE="CONTROL_TYPE_SCRIBBLE",n.CONTROL_TYPE_FACE_MESH="CONTROL_TYPE_FACE_MESH"})(su||(su={}));var ou;(function(n){n.SUBJECT_TYPE_DEFAULT="SUBJECT_TYPE_DEFAULT",n.SUBJECT_TYPE_PERSON="SUBJECT_TYPE_PERSON",n.SUBJECT_TYPE_ANIMAL="SUBJECT_TYPE_ANIMAL",n.SUBJECT_TYPE_PRODUCT="SUBJECT_TYPE_PRODUCT"})(ou||(ou={}));var au;(function(n){n.EDIT_MODE_DEFAULT="EDIT_MODE_DEFAULT",n.EDIT_MODE_INPAINT_REMOVAL="EDIT_MODE_INPAINT_REMOVAL",n.EDIT_MODE_INPAINT_INSERTION="EDIT_MODE_INPAINT_INSERTION",n.EDIT_MODE_OUTPAINT="EDIT_MODE_OUTPAINT",n.EDIT_MODE_CONTROLLED_EDITING="EDIT_MODE_CONTROLLED_EDITING",n.EDIT_MODE_STYLE="EDIT_MODE_STYLE",n.EDIT_MODE_BGSWAP="EDIT_MODE_BGSWAP",n.EDIT_MODE_PRODUCT_IMAGE="EDIT_MODE_PRODUCT_IMAGE"})(au||(au={}));var cu;(function(n){n.FOREGROUND="FOREGROUND",n.BACKGROUND="BACKGROUND",n.PROMPT="PROMPT",n.SEMANTIC="SEMANTIC",n.INTERACTIVE="INTERACTIVE"})(cu||(cu={}));var lu;(function(n){n.ASSET="ASSET",n.STYLE="STYLE"})(lu||(lu={}));var uu;(function(n){n.INSERT="INSERT",n.REMOVE="REMOVE",n.REMOVE_STATIC="REMOVE_STATIC",n.OUTPAINT="OUTPAINT"})(uu||(uu={}));var hu;(function(n){n.OPTIMIZED="OPTIMIZED",n.LOSSLESS="LOSSLESS"})(hu||(hu={}));var du;(function(n){n.SUPERVISED_FINE_TUNING="SUPERVISED_FINE_TUNING",n.PREFERENCE_TUNING="PREFERENCE_TUNING"})(du||(du={}));var fu;(function(n){n.STATE_UNSPECIFIED="STATE_UNSPECIFIED",n.STATE_PENDING="STATE_PENDING",n.STATE_ACTIVE="STATE_ACTIVE",n.STATE_FAILED="STATE_FAILED"})(fu||(fu={}));var pu;(function(n){n.STATE_UNSPECIFIED="STATE_UNSPECIFIED",n.PROCESSING="PROCESSING",n.ACTIVE="ACTIVE",n.FAILED="FAILED"})(pu||(pu={}));var mu;(function(n){n.SOURCE_UNSPECIFIED="SOURCE_UNSPECIFIED",n.UPLOADED="UPLOADED",n.GENERATED="GENERATED"})(mu||(mu={}));var gu;(function(n){n.TURN_COMPLETE_REASON_UNSPECIFIED="TURN_COMPLETE_REASON_UNSPECIFIED",n.MALFORMED_FUNCTION_CALL="MALFORMED_FUNCTION_CALL",n.RESPONSE_REJECTED="RESPONSE_REJECTED",n.NEED_MORE_INPUT="NEED_MORE_INPUT"})(gu||(gu={}));var _u;(function(n){n.MODALITY_UNSPECIFIED="MODALITY_UNSPECIFIED",n.TEXT="TEXT",n.IMAGE="IMAGE",n.VIDEO="VIDEO",n.AUDIO="AUDIO",n.DOCUMENT="DOCUMENT"})(_u||(_u={}));var yu;(function(n){n.VAD_SIGNAL_TYPE_UNSPECIFIED="VAD_SIGNAL_TYPE_UNSPECIFIED",n.VAD_SIGNAL_TYPE_SOS="VAD_SIGNAL_TYPE_SOS",n.VAD_SIGNAL_TYPE_EOS="VAD_SIGNAL_TYPE_EOS"})(yu||(yu={}));var Eu;(function(n){n.START_SENSITIVITY_UNSPECIFIED="START_SENSITIVITY_UNSPECIFIED",n.START_SENSITIVITY_HIGH="START_SENSITIVITY_HIGH",n.START_SENSITIVITY_LOW="START_SENSITIVITY_LOW"})(Eu||(Eu={}));var Iu;(function(n){n.END_SENSITIVITY_UNSPECIFIED="END_SENSITIVITY_UNSPECIFIED",n.END_SENSITIVITY_HIGH="END_SENSITIVITY_HIGH",n.END_SENSITIVITY_LOW="END_SENSITIVITY_LOW"})(Iu||(Iu={}));var Tu;(function(n){n.ACTIVITY_HANDLING_UNSPECIFIED="ACTIVITY_HANDLING_UNSPECIFIED",n.START_OF_ACTIVITY_INTERRUPTS="START_OF_ACTIVITY_INTERRUPTS",n.NO_INTERRUPTION="NO_INTERRUPTION"})(Tu||(Tu={}));var wu;(function(n){n.TURN_COVERAGE_UNSPECIFIED="TURN_COVERAGE_UNSPECIFIED",n.TURN_INCLUDES_ONLY_ACTIVITY="TURN_INCLUDES_ONLY_ACTIVITY",n.TURN_INCLUDES_ALL_INPUT="TURN_INCLUDES_ALL_INPUT"})(wu||(wu={}));var Au;(function(n){n.SCALE_UNSPECIFIED="SCALE_UNSPECIFIED",n.C_MAJOR_A_MINOR="C_MAJOR_A_MINOR",n.D_FLAT_MAJOR_B_FLAT_MINOR="D_FLAT_MAJOR_B_FLAT_MINOR",n.D_MAJOR_B_MINOR="D_MAJOR_B_MINOR",n.E_FLAT_MAJOR_C_MINOR="E_FLAT_MAJOR_C_MINOR",n.E_MAJOR_D_FLAT_MINOR="E_MAJOR_D_FLAT_MINOR",n.F_MAJOR_D_MINOR="F_MAJOR_D_MINOR",n.G_FLAT_MAJOR_E_FLAT_MINOR="G_FLAT_MAJOR_E_FLAT_MINOR",n.G_MAJOR_E_MINOR="G_MAJOR_E_MINOR",n.A_FLAT_MAJOR_F_MINOR="A_FLAT_MAJOR_F_MINOR",n.A_MAJOR_G_FLAT_MINOR="A_MAJOR_G_FLAT_MINOR",n.B_FLAT_MAJOR_G_MINOR="B_FLAT_MAJOR_G_MINOR",n.B_MAJOR_A_FLAT_MINOR="B_MAJOR_A_FLAT_MINOR"})(Au||(Au={}));var bu;(function(n){n.MUSIC_GENERATION_MODE_UNSPECIFIED="MUSIC_GENERATION_MODE_UNSPECIFIED",n.QUALITY="QUALITY",n.DIVERSITY="DIVERSITY",n.VOCALIZATION="VOCALIZATION"})(bu||(bu={}));var vu;(function(n){n.PLAYBACK_CONTROL_UNSPECIFIED="PLAYBACK_CONTROL_UNSPECIFIED",n.PLAY="PLAY",n.PAUSE="PAUSE",n.STOP="STOP",n.RESET_CONTEXT="RESET_CONTEXT"})(vu||(vu={}));/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */var Su;(function(n){n.PAGED_ITEM_BATCH_JOBS="batchJobs",n.PAGED_ITEM_MODELS="models",n.PAGED_ITEM_TUNING_JOBS="tuningJobs",n.PAGED_ITEM_FILES="files",n.PAGED_ITEM_CACHED_CONTENTS="cachedContents",n.PAGED_ITEM_FILE_SEARCH_STORES="fileSearchStores",n.PAGED_ITEM_DOCUMENTS="documents"})(Su||(Su={}));function Wi(n,e){var t={};for(var r in n)Object.prototype.hasOwnProperty.call(n,r)&&e.indexOf(r)<0&&(t[r]=n[r]);if(n!=null&&typeof Object.getOwnPropertySymbols=="function")for(var i=0,r=Object.getOwnPropertySymbols(n);i<r.length;i++)e.indexOf(r[i])<0&&Object.prototype.propertyIsEnumerable.call(n,r[i])&&(t[r[i]]=n[r[i]]);return t}function Ru(n){var e=typeof Symbol=="function"&&Symbol.iterator,t=e&&n[e],r=0;if(t)return t.call(n);if(n&&typeof n.length=="number")return{next:function(){return n&&r>=n.length&&(n=void 0),{value:n&&n[r++],done:!n}}};throw new TypeError(e?"Object is not iterable.":"Symbol.iterator is not defined.")}function re(n){return this instanceof re?(this.v=n,this):new re(n)}function Ar(n,e,t){if(!Symbol.asyncIterator)throw new TypeError("Symbol.asyncIterator is not defined.");var r=t.apply(n,e||[]),i,s=[];return i=Object.create((typeof AsyncIterator=="function"?AsyncIterator:Object).prototype),c("next"),c("throw"),c("return",a),i[Symbol.asyncIterator]=function(){return this},i;function a(y){return function(P){return Promise.resolve(P).then(y,p)}}function c(y,P){r[y]&&(i[y]=function(R){return new Promise(function(A,O){s.push([y,R,A,O])>1||u(y,R)})},P&&(i[y]=P(i[y])))}function u(y,P){try{h(r[y](P))}catch(R){g(s[0][3],R)}}function h(y){y.value instanceof re?Promise.resolve(y.value.v).then(f,p):g(s[0][2],y)}function f(y){u("next",y)}function p(y){u("throw",y)}function g(y,P){y(P),s.shift(),s.length&&u(s[0][0],s[0][1])}}function kn(n){if(!Symbol.asyncIterator)throw new TypeError("Symbol.asyncIterator is not defined.");var e=n[Symbol.asyncIterator],t;return e?e.call(n):(n=typeof Ru=="function"?Ru(n):n[Symbol.iterator](),t={},r("next"),r("throw"),r("return"),t[Symbol.asyncIterator]=function(){return this},t);function r(s){t[s]=n[s]&&function(a){return new Promise(function(c,u){a=n[s](a),i(c,u,a.done,a.value)})}}function i(s,a,c,u){Promise.resolve(u).then(function(h){s({value:h,done:c})},a)}}/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */let Sd=function(){const{crypto:n}=globalThis;if(n!=null&&n.randomUUID)return Sd=n.randomUUID.bind(n),n.randomUUID();const e=new Uint8Array(1),t=n?()=>n.getRandomValues(e)[0]:()=>Math.random()*255&255;return"10000000-1000-4000-8000-100000000000".replace(/[018]/g,r=>(+r^t()&15>>+r/4).toString(16))};const r_=()=>Sd();/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */function Do(n){return typeof n=="object"&&n!==null&&("name"in n&&n.name==="AbortError"||"message"in n&&String(n.message).includes("FetchRequestCanceledException"))}const Lo=n=>{if(n instanceof Error)return n;if(typeof n=="object"&&n!==null){try{if(Object.prototype.toString.call(n)==="[object Error]"){const e=new Error(n.message,n.cause?{cause:n.cause}:{});return n.stack&&(e.stack=n.stack),n.cause&&!e.cause&&(e.cause=n.cause),n.name&&(e.name=n.name),e}}catch{}try{return new Error(JSON.stringify(n))}catch{}}return new Error(n)};/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */class He extends Error{}class Ve extends He{constructor(e,t,r,i){super(`${Ve.makeMessage(e,t,r)}`),this.status=e,this.headers=i,this.error=t}static makeMessage(e,t,r){const i=t!=null&&t.message?typeof t.message=="string"?t.message:JSON.stringify(t.message):t?JSON.stringify(t):r;return e&&i?`${e} ${i}`:e?`${e} status code (no body)`:i||"(no status code or body)"}static generate(e,t,r,i){if(!e||!i)return new _s({message:r,cause:Lo(t)});const s=t;return e===400?new Pd(e,s,r,i):e===401?new Cd(e,s,r,i):e===403?new kd(e,s,r,i):e===404?new Nd(e,s,r,i):e===409?new Od(e,s,r,i):e===422?new Dd(e,s,r,i):e===429?new Ld(e,s,r,i):e>=500?new Vd(e,s,r,i):new Ve(e,s,r,i)}}class Vo extends Ve{constructor({message:e}={}){super(void 0,void 0,e||"Request was aborted.",void 0)}}class _s extends Ve{constructor({message:e,cause:t}){super(void 0,void 0,e||"Connection error.",void 0),t&&(this.cause=t)}}class Rd extends _s{constructor({message:e}={}){super({message:e??"Request timed out."})}}class Pd extends Ve{}class Cd extends Ve{}class kd extends Ve{}class Nd extends Ve{}class Od extends Ve{}class Dd extends Ve{}class Ld extends Ve{}class Vd extends Ve{}/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */const i_=/^[a-z][a-z0-9+.-]*:/i,s_=n=>i_.test(n);let Mo=n=>(Mo=Array.isArray,Mo(n));const o_=Mo;let a_=o_;const Pu=a_;function c_(n){if(!n)return!0;for(const e in n)return!1;return!0}function l_(n,e){return Object.prototype.hasOwnProperty.call(n,e)}const u_=(n,e)=>{if(typeof e!="number"||!Number.isInteger(e))throw new He(`${n} must be an integer`);if(e<0)throw new He(`${n} must be a positive integer`);return e},h_=n=>{try{return JSON.parse(n)}catch{return}};/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */const d_=n=>new Promise(e=>setTimeout(e,n));/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */const wn="0.0.1";/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */function f_(){return typeof Deno<"u"&&Deno.build!=null?"deno":typeof EdgeRuntime<"u"?"edge":Object.prototype.toString.call(typeof globalThis.process<"u"?globalThis.process:0)==="[object process]"?"node":"unknown"}const p_=()=>{var n,e,t,r,i;const s=f_();if(s==="deno")return{"X-Stainless-Lang":"js","X-Stainless-Package-Version":wn,"X-Stainless-OS":ku(Deno.build.os),"X-Stainless-Arch":Cu(Deno.build.arch),"X-Stainless-Runtime":"deno","X-Stainless-Runtime-Version":typeof Deno.version=="string"?Deno.version:(e=(n=Deno.version)===null||n===void 0?void 0:n.deno)!==null&&e!==void 0?e:"unknown"};if(typeof EdgeRuntime<"u")return{"X-Stainless-Lang":"js","X-Stainless-Package-Version":wn,"X-Stainless-OS":"Unknown","X-Stainless-Arch":`other:${EdgeRuntime}`,"X-Stainless-Runtime":"edge","X-Stainless-Runtime-Version":globalThis.process.version};if(s==="node")return{"X-Stainless-Lang":"js","X-Stainless-Package-Version":wn,"X-Stainless-OS":ku((t=globalThis.process.platform)!==null&&t!==void 0?t:"unknown"),"X-Stainless-Arch":Cu((r=globalThis.process.arch)!==null&&r!==void 0?r:"unknown"),"X-Stainless-Runtime":"node","X-Stainless-Runtime-Version":(i=globalThis.process.version)!==null&&i!==void 0?i:"unknown"};const a=m_();return a?{"X-Stainless-Lang":"js","X-Stainless-Package-Version":wn,"X-Stainless-OS":"Unknown","X-Stainless-Arch":"unknown","X-Stainless-Runtime":`browser:${a.browser}`,"X-Stainless-Runtime-Version":a.version}:{"X-Stainless-Lang":"js","X-Stainless-Package-Version":wn,"X-Stainless-OS":"Unknown","X-Stainless-Arch":"unknown","X-Stainless-Runtime":"unknown","X-Stainless-Runtime-Version":"unknown"}};function m_(){if(typeof navigator>"u"||!navigator)return null;const n=[{key:"edge",pattern:/Edge(?:\W+(\d+)\.(\d+)(?:\.(\d+))?)?/},{key:"ie",pattern:/MSIE(?:\W+(\d+)\.(\d+)(?:\.(\d+))?)?/},{key:"ie",pattern:/Trident(?:.*rv\:(\d+)\.(\d+)(?:\.(\d+))?)?/},{key:"chrome",pattern:/Chrome(?:\W+(\d+)\.(\d+)(?:\.(\d+))?)?/},{key:"firefox",pattern:/Firefox(?:\W+(\d+)\.(\d+)(?:\.(\d+))?)?/},{key:"safari",pattern:/(?:Version\W+(\d+)\.(\d+)(?:\.(\d+))?)?(?:\W+Mobile\S*)?\W+Safari/}];for(const{key:e,pattern:t}of n){const r=t.exec(navigator.userAgent);if(r){const i=r[1]||0,s=r[2]||0,a=r[3]||0;return{browser:e,version:`${i}.${s}.${a}`}}}return null}const Cu=n=>n==="x32"?"x32":n==="x86_64"||n==="x64"?"x64":n==="arm"?"arm":n==="aarch64"||n==="arm64"?"arm64":n?`other:${n}`:"unknown",ku=n=>(n=n.toLowerCase(),n.includes("ios")?"iOS":n==="android"?"Android":n==="darwin"?"MacOS":n==="win32"?"Windows":n==="freebsd"?"FreeBSD":n==="openbsd"?"OpenBSD":n==="linux"?"Linux":n?`Other:${n}`:"Unknown");let Ei;const g_=()=>Ei??(Ei=p_());/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */function __(){if(typeof fetch<"u")return fetch;throw new Error("`fetch` is not defined as a global; Either pass `fetch` to the client, `new GeminiNextGenAPIClient({ fetch })` or polyfill the global, `globalThis.fetch = fetch`")}function Md(...n){const e=globalThis.ReadableStream;if(typeof e>"u")throw new Error("`ReadableStream` is not defined as a global; You will need to polyfill it, `globalThis.ReadableStream = ReadableStream`");return new e(...n)}function y_(n){let e=Symbol.asyncIterator in n?n[Symbol.asyncIterator]():n[Symbol.iterator]();return Md({start(){},async pull(t){const{done:r,value:i}=await e.next();r?t.close():t.enqueue(i)},async cancel(){var t;await((t=e.return)===null||t===void 0?void 0:t.call(e))}})}function Ud(n){if(n[Symbol.asyncIterator])return n;const e=n.getReader();return{async next(){try{const t=await e.read();return t!=null&&t.done&&e.releaseLock(),t}catch(t){throw e.releaseLock(),t}},async return(){const t=e.cancel();return e.releaseLock(),await t,{done:!0,value:void 0}},[Symbol.asyncIterator](){return this}}}async function E_(n){var e,t;if(n===null||typeof n!="object")return;if(n[Symbol.asyncIterator]){await((t=(e=n[Symbol.asyncIterator]()).return)===null||t===void 0?void 0:t.call(e));return}const r=n.getReader(),i=r.cancel();r.releaseLock(),await i}/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */const I_=({headers:n,body:e})=>({bodyHeaders:{"content-type":"application/json"},body:JSON.stringify(e)});/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */const xd=()=>{var n;if(typeof File>"u"){const{process:e}=globalThis,t=typeof((n=e==null?void 0:e.versions)===null||n===void 0?void 0:n.node)=="string"&&parseInt(e.versions.node.split("."))<20;throw new Error("`File` is not defined as a global, which is required for file uploads."+(t?" Update to Node 20 LTS or newer, or set `globalThis.File` to `import('node:buffer').File`.":""))}};function ho(n,e,t){return xd(),new File(n,e??"unknown_file",t)}function T_(n){return(typeof n=="object"&&n!==null&&("name"in n&&n.name&&String(n.name)||"url"in n&&n.url&&String(n.url)||"filename"in n&&n.filename&&String(n.filename)||"path"in n&&n.path&&String(n.path))||"").split(/[\\/]/).pop()||void 0}const w_=n=>n!=null&&typeof n=="object"&&typeof n[Symbol.asyncIterator]=="function";/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */const Fd=n=>n!=null&&typeof n=="object"&&typeof n.size=="number"&&typeof n.type=="string"&&typeof n.text=="function"&&typeof n.slice=="function"&&typeof n.arrayBuffer=="function",A_=n=>n!=null&&typeof n=="object"&&typeof n.name=="string"&&typeof n.lastModified=="number"&&Fd(n),b_=n=>n!=null&&typeof n=="object"&&typeof n.url=="string"&&typeof n.blob=="function";async function v_(n,e,t){if(xd(),n=await n,A_(n))return n instanceof File?n:ho([await n.arrayBuffer()],n.name);if(b_(n)){const i=await n.blob();return e||(e=new URL(n.url).pathname.split(/[\\/]/).pop()),ho(await Uo(i),e,t)}const r=await Uo(n);if(e||(e=T_(n)),!(t!=null&&t.type)){const i=r.find(s=>typeof s=="object"&&"type"in s&&s.type);typeof i=="string"&&(t=Object.assign(Object.assign({},t),{type:i}))}return ho(r,e,t)}async function Uo(n){var e,t,r,i,s;let a=[];if(typeof n=="string"||ArrayBuffer.isView(n)||n instanceof ArrayBuffer)a.push(n);else if(Fd(n))a.push(n instanceof Blob?n:await n.arrayBuffer());else if(w_(n))try{for(var c=!0,u=kn(n),h;h=await u.next(),e=h.done,!e;c=!0){i=h.value,c=!1;const f=i;a.push(...await Uo(f))}}catch(f){t={error:f}}finally{try{!c&&!e&&(r=u.return)&&await r.call(u)}finally{if(t)throw t.error}}else{const f=(s=n==null?void 0:n.constructor)===null||s===void 0?void 0:s.name;throw new Error(`Unexpected data type: ${typeof n}${f?`; constructor: ${f}`:""}${S_(n)}`)}return a}function S_(n){return typeof n!="object"||n===null?"":`; props: [${Object.getOwnPropertyNames(n).map(t=>`"${t}"`).join(", ")}]`}/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */class Bd{constructor(e){this._client=e}}Bd._key=[];/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */function jd(n){return n.replace(/[^A-Za-z0-9\-._~!$&'()*+,;=:@]+/g,encodeURIComponent)}const Nu=Object.freeze(Object.create(null)),R_=(n=jd)=>(function(t,...r){if(t.length===1)return t[0];let i=!1;const s=[],a=t.reduce((f,p,g)=>{var y,P,R;/[?#]/.test(p)&&(i=!0);const A=r[g];let O=(i?encodeURIComponent:n)(""+A);return g!==r.length&&(A==null||typeof A=="object"&&A.toString===((R=Object.getPrototypeOf((P=Object.getPrototypeOf((y=A.hasOwnProperty)!==null&&y!==void 0?y:Nu))!==null&&P!==void 0?P:Nu))===null||R===void 0?void 0:R.toString))&&(O=A+"",s.push({start:f.length+p.length,length:O.length,error:`Value of type ${Object.prototype.toString.call(A).slice(8,-1)} is not a valid path parameter`})),f+p+(g===r.length?"":O)},""),c=a.split(/[?#]/,1)[0],u=new RegExp("(?<=^|\\/)(?:\\.|%2e){1,2}(?=\\/|$)","gi");let h;for(;(h=u.exec(c))!==null;)s.push({start:h.index,length:h[0].length,error:`Value "${h[0]}" can't be safely passed as a path parameter`});if(s.sort((f,p)=>f.start-p.start),s.length>0){let f=0;const p=s.reduce((g,y)=>{const P=" ".repeat(y.start-f),R="^".repeat(y.length);return f=y.start+y.length,g+P+R},"");throw new He(`Path parameters result in path with invalid segments:
${s.map(g=>g.error).join(`
`)}
${a}
${p}`)}return a}),Ii=R_(jd);/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */class Gd extends Bd{create(e,t){var r;const{api_version:i=this._client.apiVersion}=e,s=Wi(e,["api_version"]);if("model"in s&&"agent_config"in s)throw new He("Invalid request: specified `model` and `agent_config`. If specifying `model`, use `generation_config`.");if("agent"in s&&"generation_config"in s)throw new He("Invalid request: specified `agent` and `generation_config`. If specifying `agent`, use `agent_config`.");return this._client.post(Ii`/${i}/interactions`,Object.assign(Object.assign({body:s},t),{stream:(r=e.stream)!==null&&r!==void 0?r:!1}))}delete(e,t={},r){const{api_version:i=this._client.apiVersion}=t??{};return this._client.delete(Ii`/${i}/interactions/${e}`,r)}cancel(e,t={},r){const{api_version:i=this._client.apiVersion}=t??{};return this._client.post(Ii`/${i}/interactions/${e}/cancel`,r)}get(e,t={},r){var i;const s=t??{},{api_version:a=this._client.apiVersion}=s,c=Wi(s,["api_version"]);return this._client.get(Ii`/${a}/interactions/${e}`,Object.assign(Object.assign({query:c},r),{stream:(i=t==null?void 0:t.stream)!==null&&i!==void 0?i:!1}))}}Gd._key=Object.freeze(["interactions"]);class qd extends Gd{}/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */function P_(n){let e=0;for(const i of n)e+=i.length;const t=new Uint8Array(e);let r=0;for(const i of n)t.set(i,r),r+=i.length;return t}let Ti;function Ea(n){let e;return(Ti??(e=new globalThis.TextEncoder,Ti=e.encode.bind(e)))(n)}let wi;function Ou(n){let e;return(wi??(e=new globalThis.TextDecoder,wi=e.decode.bind(e)))(n)}/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */class ys{constructor(){this.buffer=new Uint8Array,this.carriageReturnIndex=null}decode(e){if(e==null)return[];const t=e instanceof ArrayBuffer?new Uint8Array(e):typeof e=="string"?Ea(e):e;this.buffer=P_([this.buffer,t]);const r=[];let i;for(;(i=C_(this.buffer,this.carriageReturnIndex))!=null;){if(i.carriage&&this.carriageReturnIndex==null){this.carriageReturnIndex=i.index;continue}if(this.carriageReturnIndex!=null&&(i.index!==this.carriageReturnIndex+1||i.carriage)){r.push(Ou(this.buffer.subarray(0,this.carriageReturnIndex-1))),this.buffer=this.buffer.subarray(this.carriageReturnIndex),this.carriageReturnIndex=null;continue}const s=this.carriageReturnIndex!==null?i.preceding-1:i.preceding,a=Ou(this.buffer.subarray(0,s));r.push(a),this.buffer=this.buffer.subarray(i.index),this.carriageReturnIndex=null}return r}flush(){return this.buffer.length?this.decode(`
`):[]}}ys.NEWLINE_CHARS=new Set([`
`,"\r"]);ys.NEWLINE_REGEXP=/\r\n|[\n\r]/g;function C_(n,e){for(let i=e??0;i<n.length;i++){if(n[i]===10)return{preceding:i,index:i+1,carriage:!1};if(n[i]===13)return{preceding:i,index:i+1,carriage:!0}}return null}function k_(n){for(let r=0;r<n.length-1;r++){if(n[r]===10&&n[r+1]===10||n[r]===13&&n[r+1]===13)return r+2;if(n[r]===13&&n[r+1]===10&&r+3<n.length&&n[r+2]===13&&n[r+3]===10)return r+4}return-1}/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */const Yi={off:0,error:200,warn:300,info:400,debug:500},Du=(n,e,t)=>{if(n){if(l_(Yi,n))return n;Oe(t).warn(`${e} was set to ${JSON.stringify(n)}, expected one of ${JSON.stringify(Object.keys(Yi))}`)}};function _r(){}function Ai(n,e,t){return!e||Yi[n]>Yi[t]?_r:e[n].bind(e)}const N_={error:_r,warn:_r,info:_r,debug:_r};let Lu=new WeakMap;function Oe(n){var e;const t=n.logger,r=(e=n.logLevel)!==null&&e!==void 0?e:"off";if(!t)return N_;const i=Lu.get(t);if(i&&i[0]===r)return i[1];const s={error:Ai("error",t,r),warn:Ai("warn",t,r),info:Ai("info",t,r),debug:Ai("debug",t,r)};return Lu.set(t,[r,s]),s}const nn=n=>(n.options&&(n.options=Object.assign({},n.options),delete n.options.headers),n.headers&&(n.headers=Object.fromEntries((n.headers instanceof Headers?[...n.headers]:Object.entries(n.headers)).map(([e,t])=>[e,e.toLowerCase()==="x-goog-api-key"||e.toLowerCase()==="authorization"||e.toLowerCase()==="cookie"||e.toLowerCase()==="set-cookie"?"***":t]))),"retryOfRequestLogID"in n&&(n.retryOfRequestLogID&&(n.retryOf=n.retryOfRequestLogID),delete n.retryOfRequestLogID),n);/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */class Pn{constructor(e,t,r){this.iterator=e,this.controller=t,this.client=r}static fromSSEResponse(e,t,r){let i=!1;const s=r?Oe(r):console;function a(){return Ar(this,arguments,function*(){var u,h,f,p;if(i)throw new He("Cannot iterate over a consumed stream, use `.tee()` to split the stream.");i=!0;let g=!1;try{try{for(var y=!0,P=kn(O_(e,t)),R;R=yield re(P.next()),u=R.done,!u;y=!0){p=R.value,y=!1;const A=p;if(!g)if(A.data.startsWith("[DONE]")){g=!0;continue}else try{yield yield re(JSON.parse(A.data))}catch(O){throw s.error("Could not parse message into JSON:",A.data),s.error("From chunk:",A.raw),O}}}catch(A){h={error:A}}finally{try{!y&&!u&&(f=P.return)&&(yield re(f.call(P)))}finally{if(h)throw h.error}}g=!0}catch(A){if(Do(A))return yield re(void 0);throw A}finally{g||t.abort()}})}return new Pn(a,t,r)}static fromReadableStream(e,t,r){let i=!1;function s(){return Ar(this,arguments,function*(){var u,h,f,p;const g=new ys,y=Ud(e);try{for(var P=!0,R=kn(y),A;A=yield re(R.next()),u=A.done,!u;P=!0){p=A.value,P=!1;const O=p;for(const C of g.decode(O))yield yield re(C)}}catch(O){h={error:O}}finally{try{!P&&!u&&(f=R.return)&&(yield re(f.call(R)))}finally{if(h)throw h.error}}for(const O of g.flush())yield yield re(O)})}function a(){return Ar(this,arguments,function*(){var u,h,f,p;if(i)throw new He("Cannot iterate over a consumed stream, use `.tee()` to split the stream.");i=!0;let g=!1;try{try{for(var y=!0,P=kn(s()),R;R=yield re(P.next()),u=R.done,!u;y=!0){p=R.value,y=!1;const A=p;g||A&&(yield yield re(JSON.parse(A)))}}catch(A){h={error:A}}finally{try{!y&&!u&&(f=P.return)&&(yield re(f.call(P)))}finally{if(h)throw h.error}}g=!0}catch(A){if(Do(A))return yield re(void 0);throw A}finally{g||t.abort()}})}return new Pn(a,t,r)}[Symbol.asyncIterator](){return this.iterator()}tee(){const e=[],t=[],r=this.iterator(),i=s=>({next:()=>{if(s.length===0){const a=r.next();e.push(a),t.push(a)}return s.shift()}});return[new Pn(()=>i(e),this.controller,this.client),new Pn(()=>i(t),this.controller,this.client)]}toReadableStream(){const e=this;let t;return Md({async start(){t=e[Symbol.asyncIterator]()},async pull(r){try{const{value:i,done:s}=await t.next();if(s)return r.close();const a=Ea(JSON.stringify(i)+`
`);r.enqueue(a)}catch(i){r.error(i)}},async cancel(){var r;await((r=t.return)===null||r===void 0?void 0:r.call(t))}})}}function O_(n,e){return Ar(this,arguments,function*(){var r,i,s,a;if(!n.body)throw e.abort(),typeof globalThis.navigator<"u"&&globalThis.navigator.product==="ReactNative"?new He("The default react-native fetch implementation does not support streaming. Please use expo/fetch: https://docs.expo.dev/versions/latest/sdk/expo/#expofetch-api"):new He("Attempted to iterate over a response with no body");const c=new L_,u=new ys,h=Ud(n.body);try{for(var f=!0,p=kn(D_(h)),g;g=yield re(p.next()),r=g.done,!r;f=!0){a=g.value,f=!1;const y=a;for(const P of u.decode(y)){const R=c.decode(P);R&&(yield yield re(R))}}}catch(y){i={error:y}}finally{try{!f&&!r&&(s=p.return)&&(yield re(s.call(p)))}finally{if(i)throw i.error}}for(const y of u.flush()){const P=c.decode(y);P&&(yield yield re(P))}})}function D_(n){return Ar(this,arguments,function*(){var t,r,i,s;let a=new Uint8Array;try{for(var c=!0,u=kn(n),h;h=yield re(u.next()),t=h.done,!t;c=!0){s=h.value,c=!1;const f=s;if(f==null)continue;const p=f instanceof ArrayBuffer?new Uint8Array(f):typeof f=="string"?Ea(f):f;let g=new Uint8Array(a.length+p.length);g.set(a),g.set(p,a.length),a=g;let y;for(;(y=k_(a))!==-1;)yield yield re(a.slice(0,y)),a=a.slice(y)}}catch(f){r={error:f}}finally{try{!c&&!t&&(i=u.return)&&(yield re(i.call(u)))}finally{if(r)throw r.error}}a.length>0&&(yield yield re(a))})}class L_{constructor(){this.event=null,this.data=[],this.chunks=[]}decode(e){if(e.endsWith("\r")&&(e=e.substring(0,e.length-1)),!e){if(!this.event&&!this.data.length)return null;const s={event:this.event,data:this.data.join(`
`),raw:this.chunks};return this.event=null,this.data=[],this.chunks=[],s}if(this.chunks.push(e),e.startsWith(":"))return null;let[t,r,i]=V_(e,":");return i.startsWith(" ")&&(i=i.substring(1)),t==="event"?this.event=i:t==="data"&&this.data.push(i),null}}function V_(n,e){const t=n.indexOf(e);return t!==-1?[n.substring(0,t),e,n.substring(t+e.length)]:[n,"",""]}/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */async function M_(n,e){const{response:t,requestLogID:r,retryOfRequestLogID:i,startTime:s}=e,a=await(async()=>{var c;if(e.options.stream)return Oe(n).debug("response",t.status,t.url,t.headers,t.body),e.options.__streamClass?e.options.__streamClass.fromSSEResponse(t,e.controller,n):Pn.fromSSEResponse(t,e.controller,n);if(t.status===204)return null;if(e.options.__binaryResponse)return t;const u=t.headers.get("content-type"),h=(c=u==null?void 0:u.split(";")[0])===null||c===void 0?void 0:c.trim();return(h==null?void 0:h.includes("application/json"))||(h==null?void 0:h.endsWith("+json"))?await t.json():await t.text()})();return Oe(n).debug(`[${r}] response parsed`,nn({retryOfRequestLogID:i,url:t.url,status:t.status,body:a,durationMs:Date.now()-s})),a}/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */class Ia extends Promise{constructor(e,t,r=M_){super(i=>{i(null)}),this.responsePromise=t,this.parseResponse=r,this.client=e}_thenUnwrap(e){return new Ia(this.client,this.responsePromise,async(t,r)=>e(await this.parseResponse(t,r),r))}asResponse(){return this.responsePromise.then(e=>e.response)}async withResponse(){const[e,t]=await Promise.all([this.parse(),this.asResponse()]);return{data:e,response:t}}parse(){return this.parsedPromise||(this.parsedPromise=this.responsePromise.then(e=>this.parseResponse(this.client,e))),this.parsedPromise}then(e,t){return this.parse().then(e,t)}catch(e){return this.parse().catch(e)}finally(e){return this.parse().finally(e)}}/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */const $d=Symbol("brand.privateNullableHeaders");function*U_(n){if(!n)return;if($d in n){const{values:r,nulls:i}=n;yield*r.entries();for(const s of i)yield[s,null];return}let e=!1,t;n instanceof Headers?t=n.entries():Pu(n)?t=n:(e=!0,t=Object.entries(n??{}));for(let r of t){const i=r[0];if(typeof i!="string")throw new TypeError("expected header name to be a string");const s=Pu(r[1])?r[1]:[r[1]];let a=!1;for(const c of s)c!==void 0&&(e&&!a&&(a=!0,yield[i,null]),yield[i,c])}}const gr=n=>{const e=new Headers,t=new Set;for(const r of n){const i=new Set;for(const[s,a]of U_(r)){const c=s.toLowerCase();i.has(c)||(e.delete(s),i.add(c)),a===null?(e.delete(s),t.add(c)):(e.append(s,a),t.delete(c))}}return{[$d]:!0,values:e,nulls:t}};/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */const fo=n=>{var e,t,r,i,s,a;if(typeof globalThis.process<"u")return(r=(t=(e=n_)===null||e===void 0?void 0:e[n])===null||t===void 0?void 0:t.trim())!==null&&r!==void 0?r:void 0;if(typeof globalThis.Deno<"u")return(a=(s=(i=globalThis.Deno.env)===null||i===void 0?void 0:i.get)===null||s===void 0?void 0:s.call(i,n))===null||a===void 0?void 0:a.trim()};/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */var Hd;class Es{constructor(e){var t,r,i,s,a,c,u,{baseURL:h=fo("GEMINI_NEXT_GEN_API_BASE_URL"),apiKey:f=(t=fo("GEMINI_API_KEY"))!==null&&t!==void 0?t:null,apiVersion:p="v1beta"}=e,g=Wi(e,["baseURL","apiKey","apiVersion"]);const y=Object.assign(Object.assign({apiKey:f,apiVersion:p},g),{baseURL:h||"https://generativelanguage.googleapis.com"});this.baseURL=y.baseURL,this.timeout=(r=y.timeout)!==null&&r!==void 0?r:Es.DEFAULT_TIMEOUT,this.logger=(i=y.logger)!==null&&i!==void 0?i:console;const P="warn";this.logLevel=P,this.logLevel=(a=(s=Du(y.logLevel,"ClientOptions.logLevel",this))!==null&&s!==void 0?s:Du(fo("GEMINI_NEXT_GEN_API_LOG"),"process.env['GEMINI_NEXT_GEN_API_LOG']",this))!==null&&a!==void 0?a:P,this.fetchOptions=y.fetchOptions,this.maxRetries=(c=y.maxRetries)!==null&&c!==void 0?c:2,this.fetch=(u=y.fetch)!==null&&u!==void 0?u:__(),this.encoder=I_,this._options=y,this.apiKey=f,this.apiVersion=p,this.clientAdapter=y.clientAdapter}withOptions(e){return new this.constructor(Object.assign(Object.assign(Object.assign({},this._options),{baseURL:this.baseURL,maxRetries:this.maxRetries,timeout:this.timeout,logger:this.logger,logLevel:this.logLevel,fetch:this.fetch,fetchOptions:this.fetchOptions,apiKey:this.apiKey,apiVersion:this.apiVersion}),e))}baseURLOverridden(){return this.baseURL!=="https://generativelanguage.googleapis.com"}defaultQuery(){return this._options.defaultQuery}validateHeaders({values:e,nulls:t}){if(!(e.has("authorization")||e.has("x-goog-api-key"))&&!(this.apiKey&&e.get("x-goog-api-key"))&&!t.has("x-goog-api-key"))throw new Error('Could not resolve authentication method. Expected the apiKey to be set. Or for the "x-goog-api-key" headers to be explicitly omitted')}async authHeaders(e){const t=gr([e.headers]);if(!(t.values.has("authorization")||t.values.has("x-goog-api-key"))){if(this.apiKey)return gr([{"x-goog-api-key":this.apiKey}]);if(this.clientAdapter.isVertexAI())return gr([await this.clientAdapter.getAuthHeaders()])}}stringifyQuery(e){return Object.entries(e).filter(([t,r])=>typeof r<"u").map(([t,r])=>{if(typeof r=="string"||typeof r=="number"||typeof r=="boolean")return`${encodeURIComponent(t)}=${encodeURIComponent(r)}`;if(r===null)return`${encodeURIComponent(t)}=`;throw new He(`Cannot stringify type ${typeof r}; Expected string, number, boolean, or null. If you need to pass nested query parameters, you can manually encode them, e.g. { query: { 'foo[key1]': value1, 'foo[key2]': value2 } }, and please open a GitHub issue requesting better support for your use case.`)}).join("&")}getUserAgent(){return`${this.constructor.name}/JS ${wn}`}defaultIdempotencyKey(){return`stainless-node-retry-${r_()}`}makeStatusError(e,t,r,i){return Ve.generate(e,t,r,i)}buildURL(e,t,r){const i=!this.baseURLOverridden()&&r||this.baseURL,s=s_(e)?new URL(e):new URL(i+(i.endsWith("/")&&e.startsWith("/")?e.slice(1):e)),a=this.defaultQuery();return c_(a)||(t=Object.assign(Object.assign({},a),t)),typeof t=="object"&&t&&!Array.isArray(t)&&(s.search=this.stringifyQuery(t)),s.toString()}async prepareOptions(e){if(this.clientAdapter&&this.clientAdapter.isVertexAI()&&!e.path.startsWith(`/${this.apiVersion}/projects/`)){const t=e.path.slice(this.apiVersion.length+1);e.path=`/${this.apiVersion}/projects/${this.clientAdapter.getProject()}/locations/${this.clientAdapter.getLocation()}${t}`}}async prepareRequest(e,{url:t,options:r}){}get(e,t){return this.methodRequest("get",e,t)}post(e,t){return this.methodRequest("post",e,t)}patch(e,t){return this.methodRequest("patch",e,t)}put(e,t){return this.methodRequest("put",e,t)}delete(e,t){return this.methodRequest("delete",e,t)}methodRequest(e,t,r){return this.request(Promise.resolve(r).then(i=>Object.assign({method:e,path:t},i)))}request(e,t=null){return new Ia(this,this.makeRequest(e,t,void 0))}async makeRequest(e,t,r){var i,s,a;const c=await e,u=(i=c.maxRetries)!==null&&i!==void 0?i:this.maxRetries;t==null&&(t=u),await this.prepareOptions(c);const{req:h,url:f,timeout:p}=await this.buildRequest(c,{retryCount:u-t});await this.prepareRequest(h,{url:f,options:c});const g="log_"+(Math.random()*(1<<24)|0).toString(16).padStart(6,"0"),y=r===void 0?"":`, retryOf: ${r}`,P=Date.now();if(Oe(this).debug(`[${g}] sending request`,nn({retryOfRequestLogID:r,method:c.method,url:f,options:c,headers:h.headers})),!((s=c.signal)===null||s===void 0)&&s.aborted)throw new Vo;const R=new AbortController,A=await this.fetchWithTimeout(f,h,p,R).catch(Lo),O=Date.now();if(A instanceof globalThis.Error){const N=`retrying, ${t} attempts remaining`;if(!((a=c.signal)===null||a===void 0)&&a.aborted)throw new Vo;const V=Do(A)||/timed? ?out/i.test(String(A)+("cause"in A?String(A.cause):""));if(t)return Oe(this).info(`[${g}] connection ${V?"timed out":"failed"} - ${N}`),Oe(this).debug(`[${g}] connection ${V?"timed out":"failed"} (${N})`,nn({retryOfRequestLogID:r,url:f,durationMs:O-P,message:A.message})),this.retryRequest(c,t,r??g);throw Oe(this).info(`[${g}] connection ${V?"timed out":"failed"} - error; no more retries left`),Oe(this).debug(`[${g}] connection ${V?"timed out":"failed"} (error; no more retries left)`,nn({retryOfRequestLogID:r,url:f,durationMs:O-P,message:A.message})),V?new Rd:new _s({cause:A})}const C=`[${g}${y}] ${h.method} ${f} ${A.ok?"succeeded":"failed"} with status ${A.status} in ${O-P}ms`;if(!A.ok){const N=await this.shouldRetry(A);if(t&&N){const E=`retrying, ${t} attempts remaining`;return await E_(A.body),Oe(this).info(`${C} - ${E}`),Oe(this).debug(`[${g}] response error (${E})`,nn({retryOfRequestLogID:r,url:A.url,status:A.status,headers:A.headers,durationMs:O-P})),this.retryRequest(c,t,r??g,A.headers)}const V=N?"error; no more retries left":"error; not retryable";Oe(this).info(`${C} - ${V}`);const B=await A.text().catch(E=>Lo(E).message),F=h_(B),T=F?void 0:B;throw Oe(this).debug(`[${g}] response error (${V})`,nn({retryOfRequestLogID:r,url:A.url,status:A.status,headers:A.headers,message:T,durationMs:Date.now()-P})),this.makeStatusError(A.status,F,T,A.headers)}return Oe(this).info(C),Oe(this).debug(`[${g}] response start`,nn({retryOfRequestLogID:r,url:A.url,status:A.status,headers:A.headers,durationMs:O-P})),{response:A,options:c,controller:R,requestLogID:g,retryOfRequestLogID:r,startTime:P}}async fetchWithTimeout(e,t,r,i){const s=t||{},{signal:a,method:c}=s,u=Wi(s,["signal","method"]);a&&a.addEventListener("abort",()=>i.abort());const h=setTimeout(()=>i.abort(),r),f=globalThis.ReadableStream&&u.body instanceof globalThis.ReadableStream||typeof u.body=="object"&&u.body!==null&&Symbol.asyncIterator in u.body,p=Object.assign(Object.assign(Object.assign({signal:i.signal},f?{duplex:"half"}:{}),{method:"GET"}),u);c&&(p.method=c.toUpperCase());try{return await this.fetch.call(void 0,e,p)}finally{clearTimeout(h)}}async shouldRetry(e){const t=e.headers.get("x-should-retry");return t==="true"?!0:t==="false"?!1:e.status===408||e.status===409||e.status===429||e.status>=500}async retryRequest(e,t,r,i){var s;let a;const c=i==null?void 0:i.get("retry-after-ms");if(c){const h=parseFloat(c);Number.isNaN(h)||(a=h)}const u=i==null?void 0:i.get("retry-after");if(u&&!a){const h=parseFloat(u);Number.isNaN(h)?a=Date.parse(u)-Date.now():a=h*1e3}if(!(a&&0<=a&&a<60*1e3)){const h=(s=e.maxRetries)!==null&&s!==void 0?s:this.maxRetries;a=this.calculateDefaultRetryTimeoutMillis(t,h)}return await d_(a),this.makeRequest(e,t-1,r)}calculateDefaultRetryTimeoutMillis(e,t){const s=t-e,a=Math.min(.5*Math.pow(2,s),8),c=1-Math.random()*.25;return a*c*1e3}async buildRequest(e,{retryCount:t=0}={}){var r,i,s;const a=Object.assign({},e),{method:c,path:u,query:h,defaultBaseURL:f}=a,p=this.buildURL(u,h,f);"timeout"in a&&u_("timeout",a.timeout),a.timeout=(r=a.timeout)!==null&&r!==void 0?r:this.timeout;const{bodyHeaders:g,body:y}=this.buildBody({options:a}),P=await this.buildHeaders({options:e,method:c,bodyHeaders:g,retryCount:t});return{req:Object.assign(Object.assign(Object.assign(Object.assign(Object.assign({method:c,headers:P},a.signal&&{signal:a.signal}),globalThis.ReadableStream&&y instanceof globalThis.ReadableStream&&{duplex:"half"}),y&&{body:y}),(i=this.fetchOptions)!==null&&i!==void 0?i:{}),(s=a.fetchOptions)!==null&&s!==void 0?s:{}),url:p,timeout:a.timeout}}async buildHeaders({options:e,method:t,bodyHeaders:r,retryCount:i}){let s={};this.idempotencyHeader&&t!=="get"&&(e.idempotencyKey||(e.idempotencyKey=this.defaultIdempotencyKey()),s[this.idempotencyHeader]=e.idempotencyKey);const a=await this.authHeaders(e);let c=gr([s,Object.assign(Object.assign({Accept:"application/json","User-Agent":this.getUserAgent(),"X-Stainless-Retry-Count":String(i)},e.timeout?{"X-Stainless-Timeout":String(Math.trunc(e.timeout/1e3))}:{}),g_()),this._options.defaultHeaders,r,e.headers,a]);return this.validateHeaders(c),c.values}buildBody({options:{body:e,headers:t}}){if(!e)return{bodyHeaders:void 0,body:void 0};const r=gr([t]);return ArrayBuffer.isView(e)||e instanceof ArrayBuffer||e instanceof DataView||typeof e=="string"&&r.values.has("content-type")||globalThis.Blob&&e instanceof globalThis.Blob||e instanceof FormData||e instanceof URLSearchParams||globalThis.ReadableStream&&e instanceof globalThis.ReadableStream?{bodyHeaders:void 0,body:e}:typeof e=="object"&&(Symbol.asyncIterator in e||Symbol.iterator in e&&"next"in e&&typeof e.next=="function")?{bodyHeaders:void 0,body:y_(e)}:this.encoder({body:e,headers:r})}}Es.DEFAULT_TIMEOUT=6e4;class ve extends Es{constructor(){super(...arguments),this.interactions=new qd(this)}}Hd=ve;ve.GeminiNextGenAPIClient=Hd;ve.GeminiNextGenAPIClientError=He;ve.APIError=Ve;ve.APIConnectionError=_s;ve.APIConnectionTimeoutError=Rd;ve.APIUserAbortError=Vo;ve.NotFoundError=Nd;ve.ConflictError=Od;ve.RateLimitError=Ld;ve.BadRequestError=Pd;ve.AuthenticationError=Cd;ve.InternalServerError=Vd;ve.PermissionDeniedError=kd;ve.UnprocessableEntityError=Dd;ve.toFile=v_;ve.Interactions=qd;function po(n,e){if(!e)return;const t=n[n.length-1];t&&t.type==="text"?t.value+=e:n.push({type:"text",value:e})}function x_(n){const e=n.trim();if(!e)return{type:"text",value:"{{}}"};const t=ga(e);if(t.quantity!==void 0&&Number.isFinite(t.quantity)){const i=t.unit?Be(t.unit):Be("piece"),s=i.id??t.unit,a=i.family??void 0;return{type:"amount",value:e,quantity:t.quantity,...s?{unit:s}:{},...a?{family:a}:{}}}const r=Be(e);return r.id&&r.family?{type:"amount",value:e,unit:r.id,family:r.family}:{type:"amount",value:e}}function An(n){const e=String(n??"");if(!e)return[];const t=[];let r=0;for(;r<e.length;){if(e[r]==="{"&&e[r+1]==="{"){const i=e.indexOf("}}",r+2);if(i===-1){po(t,e.slice(r));break}const s=e.slice(r+2,i);t.push(x_(s)),r=i+2;continue}if(e[r]==="*"){const i=e.indexOf("*",r+1),s=i===-1?"":e.slice(r+1,i);if(i===-1||!s.trim()||s.includes(`
`)){po(t,"*"),r+=1;continue}t.push({type:"cue",value:s}),r=i+1;continue}po(t,e[r]),r+=1}return t}function Nv(n){return n.map(e=>e.type==="amount"?`{{${e.value}}}`:e.type==="cue"?`*${e.value}*`:e.value).join("")}function F_(n,e){const t=_a(n),r=Td(t);if(!e)return r;const i=cg(e,t)||(e==="piece"?"":e);return i?`${r} ${i}`:r}function Ov(n,e){return!Number.isFinite(e)||e<=0?n.map(t=>({...t})):n.map(t=>{if(t.type!=="amount"||typeof t.quantity!="number")return{...t};const r=Math.round(t.quantity*e*1e4)/1e4;let i=t.unit,s=r;if(i&&(t.family==="volume"||t.family==="weight")){const u=ug(r,i);s=u.amount,i=u.unit}const a=_a(s);return{type:"amount",value:F_(a,i),quantity:a,...i?{unit:i}:{},...t.family?{family:t.family}:{}}})}$.OBJECT,$.STRING,$.NUMBER,$.NUMBER,$.NUMBER,$.ARRAY,$.STRING,$.ARRAY,$.STRING,$.ARRAY,$.STRING,$.ARRAY,$.OBJECT,$.STRING,$.ARRAY,$.OBJECT,$.STRING,$.STRING,$.NUMBER,$.STRING,$.STRING,$.STRING,$.STRING,$.BOOLEAN,$.ARRAY,$.OBJECT,$.STRING,$.ARRAY,$.OBJECT,$.STRING,$.STRING,$.STRING;const B_=new Set("sauce powder paste seed flake crumb dressing seasoning mix mixture spice herb meat extract sheet stick can jar box bag bottle package container piece cube strip chunk wedge half dough filling topping base blend rub water ball ring round top bottom".split(" ")),j_=new Set(["cheese","extract","leave"]),G_=new Set("powder broth stock sauce paste oil seed vinegar milk butter flour noodle cheese bouillon salt sugar syrup cream wrapper".split(" ")),q_=new Set("thigh breast leg wing drumstick loin tenderloin chop shoulder chuck roast steak fillet filet mince meat rib shank cutlet tender sausage patty link belly brisket round".split(" ")),Vu=new Set("chicken beef pork turkey lamb veal duck ham bacon salmon tuna cod shrimp prawn fish tofu sausage scallop halibut tilapia trout crab lobster steak".split(" ")),Mu=new Set("chopped minced diced sliced grated shredded crushed cubed halved quartered torn peeled melted softened chilled cold warm hot cooked uncooked dried fresh freshly finely thinly coarsely roughly large small medium extra heaping packed ground whole boneless skinless unsalted ripe".split(" ")),$_=new Set("another additional about approximately around roughly up least most extra more or first last remaining to every each per than only just other".split(" ")),H_=new Set("the a an your this that these those all both half some any no".split(" ")),z_=/\b(remaining|rest of the|rest of|leftover|reserved)\s+(\w+\s+){0,1}$/i,K_=/\b(pot|saucepan|pan|bowl|kettle)\s+of\s+(\w+\s+){0,2}$|\b(salted|boiling|simmering)\s+$/i,W_=/((?:\d+\s+)?\d+\/\d+|\d*[¼½¾⅓⅔⅛⅜⅝⅞]|\d+(?:\.\d+)?)\s*([a-z]+)?\.?\s+(?:of\s+)?(?:the\s+)?$/i;function zd(n){return n.normalize("NFD").replace(new RegExp("\\p{M}","gu"),"").toLowerCase()}function Nn(n){return(n.match(/[\p{L}\p{N}]+/gu)??[]).map(zd)}function Y_(n){var u;const e=String(n.name??"").replace(/\([^)]*\)/g," ").split(",")[0],t=new Map,r=(h,f)=>{if(h.length===0)return;const p=h.join(" "),g=t.get(p);(!g||g.rank<f)&&t.set(p,{words:h,rank:f})},i=(u=/\b(broth|stock)\s*$/i.exec(e))==null?void 0:u[1],s=e.split(/\s+(?:or|and\/or)\s+/i).map(h=>{const f=Nn(h).map(kt).join(" ");return i&&(f==="vegetable"||Vu.has(f))?`${h} ${i}`:h});for(const h of s){const p=Nn(h).map(kt);if(p.length===0)continue;r(p,2);let g=p;for(;g.length>1&&!p.join(" ").endsWith("cream cheese")&&(ag.has(g[g.length-1])||j_.has(g[g.length-1]));)g=g.slice(0,-1),r(g,2);for(let R=1;R<g.length;R++){const A=g.slice(R);A.length===1&&(B_.has(A[0])||A[0].length<3)||r(A,1)}const y=g[g.length-1],P=g.findIndex(R=>Vu.has(R));P>=0&&P<g.length-1&&q_.has(y)&&r([g[P]],1)}const a=Nn(s[0]??""),c=a[a.length-1]??"";return{patterns:[...t.values()],key:a.map(kt).join(" "),plural:kt(c)!==c,divided:/\bdivided\b/i.test(`${n.name} ${n.prep??""} ${n.note??""}`)}}function Q_(n){const e=[];return n.forEach((t,r)=>{if(t.type!=="amount")for(const i of t.value.matchAll(/[\p{L}\p{N}]+/gu)){const s=zd(i[0]),a=kt(s);e.push({word:a,plural:a!==s,segment:r,start:i.index,end:i.index+i[0].length})}}),e}function Uu(n,e,t){return e.segment===t.segment&&/^[\s-]+$/.test(n[e.segment].value.slice(e.end,t.start))}function Kd(n,e,t){if(typeof e!="number"||typeof n.quantity!="number")return!1;const r=Wd(e,t,n.unit);return r!==null&&Math.abs(r-n.quantity)<=n.quantity*.02}function Wd(n,e,t){const r=Be(e??"piece").id??e??"piece",i=Be(t??"piece").id??t??"piece";return r===i?n:ma(n,r,i)}function J_(n,e,t){const r=n[e].value.slice(0,t),i=n[e-1];if((i==null?void 0:i.type)==="amount"&&typeof i.quantity=="number"){const a=Nn(r),c=/^[\s\p{L}\p{N}-]*$/u.test(r),u=a[0]==="of",h=u?a.slice(1).filter(f=>f!=="the"):a;return c&&h.length<=3&&h.every(f=>Mu.has(f))?{amountSegment:e-1,quantity:i.quantity,unit:i.unit,removable:!u}:{removable:!1}}const s=W_.exec(r);if(s&&(!s[2]||Be(s[2]).id||Mu.has(s[2].toLowerCase()))){const a=ga(`${s[1]} ${s[2]??""}`.trim());if(typeof a.quantity=="number")return{quantity:a.quantity,unit:a.unit,removable:!1}}return{removable:!1}}function X_(n,e,t,r){const i=Q_(n),s=[];for(let u=0;u<i.length;u++)e.forEach((h,f)=>{for(const{words:p,rank:g}of h.patterns){const y=u+p.length;if(y>i.length||!p.every((O,C)=>i[u+C].word===O))continue;let P=!0;for(let O=u+1;O<y;O++)P&&(P=Uu(n,i[O-1],i[O]));if(!P)continue;const R=i[y];if(R&&G_.has(R.word)&&Uu(n,i[y-1],R))continue;let A=s.find(O=>O.from===u&&O.to===y);A||s.push(A={from:u,to:y,matches:new Map}),A.matches.set(f,Math.max(g,A.matches.get(f)??0))}});s.sort((u,h)=>h.to-h.from-(u.to-u.from)||u.from-h.from);const a=new Set,c=[];for(const u of s){let h=!0;for(let O=u.from;O<u.to;O++)h&&(h=!a.has(O));if(!h)continue;for(let O=u.from;O<u.to;O++)a.add(O);const f=i[u.from],p=i[u.to-1],g=n[f.segment].value.slice(0,f.start);if(p.word==="water"&&K_.test(g))continue;const y=J_(n,f.segment,f.start),P=Math.max(...u.matches.values());let R=[...u.matches].filter(([,O])=>O===P).map(([O])=>O);const A=O=>{const C=R.filter(O);C.length>0&&(R=C)};R.length>1&&A(O=>Kd(t[O],y.quantity,y.unit)),R.length>1&&A(O=>e[O].plural===p.plural),R.length>1&&R.every(O=>e[O].key===e[R[0]].key)&&(A(O=>!r.has(O)),R=R.slice(0,1)),R.length===1&&c.push({ingredient:R[0],segment:f.segment,start:f.start,end:p.end,rest:z_.test(g),...y})}return c.sort((u,h)=>u.segment-h.segment||u.start-h.start)}function Z_(n,e){var i;const t=n.map(s=>({...s}));for(const s of e){const a=((i=t[s-1])==null?void 0:i.value)??"",c=t[s+1],h=!a.trim()||/[.!?:]\s*$/.test(a)?"The ":H_.has(Nn(a).pop()??"")?"":"the ",f=a&&!/\s$/.test(a)?" ":"";t[s]={type:"text",value:`${f}${h}`},c&&(c.value=c.value.replace(/^\s+/,""))}const r=[];for(const s of t){const a=r[r.length-1];s.type==="text"&&(a==null?void 0:a.type)==="text"?a.value+=s.value:s.value&&r.push(s)}return r}function ey(n,e){if(!e.removable||e.amountSegment===void 0)return!1;const t=n[e.amountSegment-1];return t?t.type==="amount"||/[([/–—-]\s*$/.test(t.value)?!1:!$_.has(Nn(t.value).pop()??""):!0}function ty(n){let e=null;for(const{quantity:t,unit:r}of n){if(typeof t!="number")continue;if(!e){e={quantity:t,...r?{unit:r}:{}};continue}const i=Wd(t,r,e.unit);if(i===null)return null;e.quantity+=i}return e}function Dv(n,e){const t=n.map(Y_),r=new Set,i=e.map(u=>{const h=X_(u,t,n,r);for(const f of h)r.add(f.ingredient);return h}),s=new Set,a=new Set;for(const u of i.flat())typeof u.quantity=="number"&&s.add(u.ingredient),u.rest&&a.add(u.ingredient);const c=new Set;return e.map((u,h)=>{const f=new Map;for(const y of i[h])f.set(y.ingredient,[...f.get(y.ingredient)??[],y]);const p=[],g=new Set;for(const[y,P]of f){const R=!c.has(y);c.add(y);const A=P.filter(C=>typeof C.quantity=="number");if(A.length>0){const C=ty(A);if(!C)continue;const N=R&&Kd(n[y],C.quantity,C.unit);p.push(N?{ingredient:y,mode:"all"}:{ingredient:y,mode:"part",...C}),A.length===1&&ey(u,A[0])&&g.add(A[0].amountSegment);continue}if(P.some(C=>C.rest)&&!R){p.push({ingredient:y,mode:"rest"});continue}if(!R)continue;const O=s.has(y)||a.has(y)||t[y].divided;p.push({ingredient:y,mode:O?"some":"all"})}return{segments:g.size>0?Z_(u,g):u.map(y=>({...y})),uses:p}})}const xu={"¼":.25,"½":.5,"¾":.75,"⅓":1/3,"⅔":2/3,"⅛":.125,"⅜":.375,"⅝":.625,"⅞":.875},ny={one:"1",two:"2",three:"3",four:"4",five:"5",six:"6",seven:"7",eight:"8",nine:"9",ten:"10",eleven:"11",twelve:"12",fifteen:"15",twenty:"20",thirty:"30",forty:"40","forty-five":"45",fifty:"50",sixty:"60",ninety:"90"},Fu=String.raw`(?:\d+\s+\d+\/\d+|\d+\/\d+|\d*[¼½¾⅓⅔⅛⅜⅝⅞]|\d+(?:\.\d+)?)`;function Bu(n){return n.replace(/\b(?:half|1\/2|½) an? hour\b/gi,"30 minutes").replace(/\b(?:an?|one) hour and a half\b/gi,"90 minutes").replace(/\ban? (hour|minute|day|week)\b/gi,"1 $1").replace(/\b[a-z]+(?:-five)?\b/gi,e=>ny[e.toLowerCase()]??e)}function ju(n){const e=n.trim(),t=/^(\d+)\s+(\d+)\/(\d+)$/.exec(e);if(t)return Number(t[1])+Number(t[2])/Number(t[3]);const r=/^(\d+)\/(\d+)$/.exec(e);if(r)return Number(r[1])/Number(r[2]);const i=e[e.length-1];return i in xu?Number(e.slice(0,-1)||0)+xu[i]:Number(e)}const ry=new Set("this that these those with from into your them they will have been when then than the and for you can not but its it are was too also just very make makes made keep keeps sure step".split(" "));function Gu(n){return(n.toLowerCase().match(new RegExp("\\p{L}{3,}","gu"))??[]).filter(e=>!ry.has(e)).map(e=>e.replace(/(?:ing|edly|ed|ly|es|s|e)$/,"")).filter(e=>e.length>1)}function Lv(n,e){const t=[...new Set(Gu(n))];if(t.length===0)return!1;const r=new Set(Gu(e));if(t.filter(a=>r.has(a)).length/t.length<.7)return!1;const s=new Set([...Bu(e).matchAll(new RegExp(Fu,"g"))].map(([a])=>ju(a)));return[...Bu(n).matchAll(new RegExp(Fu,"g"))].every(([a])=>s.has(ju(a)))}function bi(n){return typeof n=="string"?n.trim():""}function iy(n){const e={};for(const[t,r]of Object.entries(n??{})){const i=bi(r==null?void 0:r.displayName);i&&(e[t]={...r,key:bi(r.key)||t,name:bi(r.name)||i.toLowerCase(),aisle:bi(r.aisle)||"Other",amountText:typeof r.amountText=="string"?r.amountText:"",sourceRecipeIds:Array.isArray(r.sourceRecipeIds)?r.sourceRecipeIds:[],sourceBreakdown:Array.isArray(r.sourceBreakdown)?r.sourceBreakdown:[],isPantryStaple:r.isPantryStaple===!0,pantrySweepReviewed:r.pantrySweepReviewed===!0,isPantrySkipped:r.isPantrySkipped===!0,isChecked:r.isChecked===!0,isManual:r.isManual===!0})}return e}new Set("a an of the or such as about plus more unsalted salted boneless skinless skin on bone in extra virgin lean organic ripe raw cooked uncooked frozen canned can jarred jar bag package bottle low sodium reduced lowfat nonfat fat full plain unsweetened all purpose ap good quality store bought homemade prepared cold hot warm thick thin cut bite sized size long short grain flat curly regular pure natural fine coarse cracked squeezed toasted sharp mild aged granulated heaping scant handful pinch your favorite".split(" "));new Set("pasta noodle cheese lettuce steak fillet filet seasoning bread mushroom squash pepper rice loaf".split(" "));new Set("salt pepper black white kosher sea table ground freshly fresh cracked coarse fine flaky and to taste each".split(" "));new Set("water ice cube cubed cold warm hot boiling lukewarm tap filtered pasta cooking reserved room temperature starchy".split(" "));const Vv="[?]";$.OBJECT,$.STRING,$.ARRAY,$.OBJECT,$.NUMBER,$.STRING,$.STRING;function vi(n){if(!Array.isArray(n)||n.length===0)return[];const e=new Set,t=[];for(const r of n){const i=typeof r=="string"?r.trim():"";if(!i)continue;const s=i.toLowerCase();e.has(s)||(e.add(s),t.push(i))}return t}function qu(n){if(typeof n=="string")return n.trim();if(n&&typeof n=="object"&&"name"in n){const e=n.name;return typeof e=="string"?e.trim():""}return""}function sy(n){var A,O,C;const e=n.cookingLayout,t=!!(e&&e.ingredientGroups.length>0&&e.stepPhases.length>0),r=[(A=n.images)==null?void 0:A[0],n.finishedImage,n.sourceImage].map(N=>typeof N=="string"?N.trim():"").find(Boolean),i=typeof(e==null?void 0:e.activeMinutes)=="number"&&Number.isFinite(e.activeMinutes)?e.activeMinutes:typeof n.prepTime=="number"&&Number.isFinite(n.prepTime)?n.prepTime:void 0,s=(typeof n.prepTime=="number"&&Number.isFinite(n.prepTime)?n.prepTime:0)+(typeof n.cookTime=="number"&&Number.isFinite(n.cookTime)?n.cookTime:0),a=typeof n.prepTime=="number"&&Number.isFinite(n.prepTime)||typeof n.cookTime=="number"&&Number.isFinite(n.cookTime),c=typeof(e==null?void 0:e.totalMinutes)=="number"&&Number.isFinite(e.totalMinutes)?e.totalMinutes:a?s:void 0,u=vi((O=e==null?void 0:e.equipment)!=null&&O.length?e.equipment:n.equipment),h=vi((C=e==null?void 0:e.tags)!=null&&C.length?e.tags:n.tags),f=t?e.ingredientGroups.flatMap(N=>Array.isArray(N==null?void 0:N.items)?N.items.map(qu):[]):Array.isArray(n.ingredients)?n.ingredients.map(qu):[],p=vi(f.filter(Boolean).map(N=>N.toLowerCase())),g=vi(e==null?void 0:e.allergens),y=n.normalizationStatus??(t?"complete":"idle"),P=n.updatedAt??n.normalizedAt??n.createdAt??"",R=vd(n.protein);return{id:n.id,title:n.title,...n.thumbUrl?{thumbUrl:n.thumbUrl}:{},...r?{imageUrl:r}:{},protein:R,...i!==void 0?{activeMinutes:i}:{},...c!==void 0?{totalMinutes:c}:{},equipment:u,tags:h,ingredientNames:p,allergens:g,hasCookingLayout:t,normalizationStatus:y,updatedAt:P}}const Ee={type:$.STRING},xo={type:$.NUMBER},$u={type:$.BOOLEAN},sn=n=>({type:$.ARRAY,items:n}),Nt=(n,e)=>({type:$.OBJECT,properties:n,required:e,propertyOrdering:Object.keys(n)});Nt({isIncomplete:$u,makes:Nt({amount:Ee,of:Ee},["amount","of"]),handsOnMinutes:xo,totalMinutes:xo,parts:sn(Nt({label:Ee,items:sn(Nt({name:Ee,amount:Ee,weight:Ee,state:Ee,prep:Ee,note:Ee,isOptional:$u},["name","amount","state","prep"]))},["label","items"]))},["isIncomplete","parts"]);Nt({phases:sn(Nt({title:Ee,during:Ee,steps:sn(Nt({from:sn({type:$.INTEGER}),when:Ee,action:Ee,uses:sn(Nt({id:Ee,amount:Ee},["id"])),time:Ee,detail:Ee},["from","action","uses"]))},["title","steps"])),tools:sn(Ee),guessedMinutes:xo},["phases","tools","guessedMinutes"]);/**
 * @license
 * Copyright 2025 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const oy=()=>{};var Hu={};/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const Yd=function(n){const e=[];let t=0;for(let r=0;r<n.length;r++){let i=n.charCodeAt(r);i<128?e[t++]=i:i<2048?(e[t++]=i>>6|192,e[t++]=i&63|128):(i&64512)===55296&&r+1<n.length&&(n.charCodeAt(r+1)&64512)===56320?(i=65536+((i&1023)<<10)+(n.charCodeAt(++r)&1023),e[t++]=i>>18|240,e[t++]=i>>12&63|128,e[t++]=i>>6&63|128,e[t++]=i&63|128):(e[t++]=i>>12|224,e[t++]=i>>6&63|128,e[t++]=i&63|128)}return e},ay=function(n){const e=[];let t=0,r=0;for(;t<n.length;){const i=n[t++];if(i<128)e[r++]=String.fromCharCode(i);else if(i>191&&i<224){const s=n[t++];e[r++]=String.fromCharCode((i&31)<<6|s&63)}else if(i>239&&i<365){const s=n[t++],a=n[t++],c=n[t++],u=((i&7)<<18|(s&63)<<12|(a&63)<<6|c&63)-65536;e[r++]=String.fromCharCode(55296+(u>>10)),e[r++]=String.fromCharCode(56320+(u&1023))}else{const s=n[t++],a=n[t++];e[r++]=String.fromCharCode((i&15)<<12|(s&63)<<6|a&63)}}return e.join("")},Qd={byteToCharMap_:null,charToByteMap_:null,byteToCharMapWebSafe_:null,charToByteMapWebSafe_:null,ENCODED_VALS_BASE:"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789",get ENCODED_VALS(){return this.ENCODED_VALS_BASE+"+/="},get ENCODED_VALS_WEBSAFE(){return this.ENCODED_VALS_BASE+"-_."},HAS_NATIVE_SUPPORT:typeof atob=="function",encodeByteArray(n,e){if(!Array.isArray(n))throw Error("encodeByteArray takes an array as a parameter");this.init_();const t=e?this.byteToCharMapWebSafe_:this.byteToCharMap_,r=[];for(let i=0;i<n.length;i+=3){const s=n[i],a=i+1<n.length,c=a?n[i+1]:0,u=i+2<n.length,h=u?n[i+2]:0,f=s>>2,p=(s&3)<<4|c>>4;let g=(c&15)<<2|h>>6,y=h&63;u||(y=64,a||(g=64)),r.push(t[f],t[p],t[g],t[y])}return r.join("")},encodeString(n,e){return this.HAS_NATIVE_SUPPORT&&!e?btoa(n):this.encodeByteArray(Yd(n),e)},decodeString(n,e){return this.HAS_NATIVE_SUPPORT&&!e?atob(n):ay(this.decodeStringToByteArray(n,e))},decodeStringToByteArray(n,e){this.init_();const t=e?this.charToByteMapWebSafe_:this.charToByteMap_,r=[];for(let i=0;i<n.length;){const s=t[n.charAt(i++)],c=i<n.length?t[n.charAt(i)]:0;++i;const h=i<n.length?t[n.charAt(i)]:64;++i;const p=i<n.length?t[n.charAt(i)]:64;if(++i,s==null||c==null||h==null||p==null)throw new cy;const g=s<<2|c>>4;if(r.push(g),h!==64){const y=c<<4&240|h>>2;if(r.push(y),p!==64){const P=h<<6&192|p;r.push(P)}}}return r},init_(){if(!this.byteToCharMap_){this.byteToCharMap_={},this.charToByteMap_={},this.byteToCharMapWebSafe_={},this.charToByteMapWebSafe_={};for(let n=0;n<this.ENCODED_VALS.length;n++)this.byteToCharMap_[n]=this.ENCODED_VALS.charAt(n),this.charToByteMap_[this.byteToCharMap_[n]]=n,this.byteToCharMapWebSafe_[n]=this.ENCODED_VALS_WEBSAFE.charAt(n),this.charToByteMapWebSafe_[this.byteToCharMapWebSafe_[n]]=n,n>=this.ENCODED_VALS_BASE.length&&(this.charToByteMap_[this.ENCODED_VALS_WEBSAFE.charAt(n)]=n,this.charToByteMapWebSafe_[this.ENCODED_VALS.charAt(n)]=n)}}};class cy extends Error{constructor(){super(...arguments),this.name="DecodeBase64StringError"}}const ly=function(n){const e=Yd(n);return Qd.encodeByteArray(e,!0)},Qi=function(n){return ly(n).replace(/\./g,"")},Jd=function(n){try{return Qd.decodeString(n,!0)}catch(e){console.error("base64Decode failed: ",e)}return null};/**
 * @license
 * Copyright 2022 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function uy(){if(typeof self<"u")return self;if(typeof window<"u")return window;if(typeof global<"u")return global;throw new Error("Unable to locate global object.")}/**
 * @license
 * Copyright 2022 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const hy=()=>uy().__FIREBASE_DEFAULTS__,dy=()=>{if(typeof process>"u"||typeof Hu>"u")return;const n=Hu.__FIREBASE_DEFAULTS__;if(n)return JSON.parse(n)},fy=()=>{if(typeof document>"u")return;let n;try{n=document.cookie.match(/__FIREBASE_DEFAULTS__=([^;]+)/)}catch{return}const e=n&&Jd(n[1]);return e&&JSON.parse(e)},Is=()=>{try{return oy()||hy()||dy()||fy()}catch(n){console.info(`Unable to get __FIREBASE_DEFAULTS__ due to: ${n}`);return}},Xd=n=>{var e,t;return(t=(e=Is())==null?void 0:e.emulatorHosts)==null?void 0:t[n]},py=n=>{const e=Xd(n);if(!e)return;const t=e.lastIndexOf(":");if(t<=0||t+1===e.length)throw new Error(`Invalid host ${e} with no separate hostname and port!`);const r=parseInt(e.substring(t+1),10);return e[0]==="["?[e.substring(1,t-1),r]:[e.substring(0,t),r]},Zd=()=>{var n;return(n=Is())==null?void 0:n.config},ef=n=>{var e;return(e=Is())==null?void 0:e[`_${n}`]};/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class my{constructor(){this.reject=()=>{},this.resolve=()=>{},this.promise=new Promise((e,t)=>{this.resolve=e,this.reject=t})}wrapCallback(e){return(t,r)=>{t?this.reject(t):this.resolve(r),typeof e=="function"&&(this.promise.catch(()=>{}),e.length===1?e(t):e(t,r))}}}/**
 * @license
 * Copyright 2025 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function zn(n){try{return(n.startsWith("http://")||n.startsWith("https://")?new URL(n).hostname:n).endsWith(".cloudworkstations.dev")}catch{return!1}}async function tf(n){return(await fetch(n,{credentials:"include"})).ok}/**
 * @license
 * Copyright 2021 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function gy(n,e){if(n.uid)throw new Error('The "uid" field is no longer supported by mockUserToken. Please use "sub" instead for Firebase Auth User ID.');const t={alg:"none",type:"JWT"},r=e||"demo-project",i=n.iat||0,s=n.sub||n.user_id;if(!s)throw new Error("mockUserToken must contain 'sub' or 'user_id' field!");const a={iss:`https://securetoken.google.com/${r}`,aud:r,iat:i,exp:i+3600,auth_time:i,sub:s,user_id:s,firebase:{sign_in_provider:"custom",identities:{}},...n};return[Qi(JSON.stringify(t)),Qi(JSON.stringify(a)),""].join(".")}const br={};function _y(){const n={prod:[],emulator:[]};for(const e of Object.keys(br))br[e]?n.emulator.push(e):n.prod.push(e);return n}function yy(n){let e=document.getElementById(n),t=!1;return e||(e=document.createElement("div"),e.setAttribute("id",n),t=!0),{created:t,element:e}}let zu=!1;function nf(n,e){if(typeof window>"u"||typeof document>"u"||!zn(window.location.host)||br[n]===e||br[n]||zu)return;br[n]=e;function t(g){return`__firebase__banner__${g}`}const r="__firebase__banner",s=_y().prod.length>0;function a(){const g=document.getElementById(r);g&&g.remove()}function c(g){g.style.display="flex",g.style.background="#7faaf0",g.style.position="fixed",g.style.bottom="5px",g.style.left="5px",g.style.padding=".5em",g.style.borderRadius="5px",g.style.alignItems="center"}function u(g,y){g.setAttribute("width","24"),g.setAttribute("id",y),g.setAttribute("height","24"),g.setAttribute("viewBox","0 0 24 24"),g.setAttribute("fill","none"),g.style.marginLeft="-6px"}function h(){const g=document.createElement("span");return g.style.cursor="pointer",g.style.marginLeft="16px",g.style.fontSize="24px",g.innerHTML=" &times;",g.onclick=()=>{zu=!0,a()},g}function f(g,y){g.setAttribute("id",y),g.innerText="Learn more",g.href="https://firebase.google.com/docs/studio/preview-apps#preview-backend",g.setAttribute("target","__blank"),g.style.paddingLeft="5px",g.style.textDecoration="underline"}function p(){const g=yy(r),y=t("text"),P=document.getElementById(y)||document.createElement("span"),R=t("learnmore"),A=document.getElementById(R)||document.createElement("a"),O=t("preprendIcon"),C=document.getElementById(O)||document.createElementNS("http://www.w3.org/2000/svg","svg");if(g.created){const N=g.element;c(N),f(A,R);const V=h();u(C,O),N.append(C,P,A,V),document.body.appendChild(N)}s?(P.innerText="Preview backend disconnected.",C.innerHTML=`<g clip-path="url(#clip0_6013_33858)">
<path d="M4.8 17.6L12 5.6L19.2 17.6H4.8ZM6.91667 16.4H17.0833L12 7.93333L6.91667 16.4ZM12 15.6C12.1667 15.6 12.3056 15.5444 12.4167 15.4333C12.5389 15.3111 12.6 15.1667 12.6 15C12.6 14.8333 12.5389 14.6944 12.4167 14.5833C12.3056 14.4611 12.1667 14.4 12 14.4C11.8333 14.4 11.6889 14.4611 11.5667 14.5833C11.4556 14.6944 11.4 14.8333 11.4 15C11.4 15.1667 11.4556 15.3111 11.5667 15.4333C11.6889 15.5444 11.8333 15.6 12 15.6ZM11.4 13.6H12.6V10.4H11.4V13.6Z" fill="#212121"/>
</g>
<defs>
<clipPath id="clip0_6013_33858">
<rect width="24" height="24" fill="white"/>
</clipPath>
</defs>`):(C.innerHTML=`<g clip-path="url(#clip0_6083_34804)">
<path d="M11.4 15.2H12.6V11.2H11.4V15.2ZM12 10C12.1667 10 12.3056 9.94444 12.4167 9.83333C12.5389 9.71111 12.6 9.56667 12.6 9.4C12.6 9.23333 12.5389 9.09444 12.4167 8.98333C12.3056 8.86111 12.1667 8.8 12 8.8C11.8333 8.8 11.6889 8.86111 11.5667 8.98333C11.4556 9.09444 11.4 9.23333 11.4 9.4C11.4 9.56667 11.4556 9.71111 11.5667 9.83333C11.6889 9.94444 11.8333 10 12 10ZM12 18.4C11.1222 18.4 10.2944 18.2333 9.51667 17.9C8.73889 17.5667 8.05556 17.1111 7.46667 16.5333C6.88889 15.9444 6.43333 15.2611 6.1 14.4833C5.76667 13.7056 5.6 12.8778 5.6 12C5.6 11.1111 5.76667 10.2833 6.1 9.51667C6.43333 8.73889 6.88889 8.06111 7.46667 7.48333C8.05556 6.89444 8.73889 6.43333 9.51667 6.1C10.2944 5.76667 11.1222 5.6 12 5.6C12.8889 5.6 13.7167 5.76667 14.4833 6.1C15.2611 6.43333 15.9389 6.89444 16.5167 7.48333C17.1056 8.06111 17.5667 8.73889 17.9 9.51667C18.2333 10.2833 18.4 11.1111 18.4 12C18.4 12.8778 18.2333 13.7056 17.9 14.4833C17.5667 15.2611 17.1056 15.9444 16.5167 16.5333C15.9389 17.1111 15.2611 17.5667 14.4833 17.9C13.7167 18.2333 12.8889 18.4 12 18.4ZM12 17.2C13.4444 17.2 14.6722 16.6944 15.6833 15.6833C16.6944 14.6722 17.2 13.4444 17.2 12C17.2 10.5556 16.6944 9.32778 15.6833 8.31667C14.6722 7.30555 13.4444 6.8 12 6.8C10.5556 6.8 9.32778 7.30555 8.31667 8.31667C7.30556 9.32778 6.8 10.5556 6.8 12C6.8 13.4444 7.30556 14.6722 8.31667 15.6833C9.32778 16.6944 10.5556 17.2 12 17.2Z" fill="#212121"/>
</g>
<defs>
<clipPath id="clip0_6083_34804">
<rect width="24" height="24" fill="white"/>
</clipPath>
</defs>`,P.innerText="Preview backend running in this workspace."),P.setAttribute("id",y)}document.readyState==="loading"?window.addEventListener("DOMContentLoaded",p):p()}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function Ce(){return typeof navigator<"u"&&typeof navigator.userAgent=="string"?navigator.userAgent:""}function Ey(){return typeof window<"u"&&!!(window.cordova||window.phonegap||window.PhoneGap)&&/ios|iphone|ipod|ipad|android|blackberry|iemobile/i.test(Ce())}function Iy(){var e;const n=(e=Is())==null?void 0:e.forceEnvironment;if(n==="node")return!0;if(n==="browser")return!1;try{return Object.prototype.toString.call(global.process)==="[object process]"}catch{return!1}}function Ty(){return typeof navigator<"u"&&navigator.userAgent==="Cloudflare-Workers"}function wy(){const n=typeof chrome=="object"?chrome.runtime:typeof browser=="object"?browser.runtime:void 0;return typeof n=="object"&&n.id!==void 0}function Ay(){return typeof navigator=="object"&&navigator.product==="ReactNative"}function by(){const n=Ce();return n.indexOf("MSIE ")>=0||n.indexOf("Trident/")>=0}function vy(){return!Iy()&&!!navigator.userAgent&&navigator.userAgent.includes("Safari")&&!navigator.userAgent.includes("Chrome")}function Sy(){try{return typeof indexedDB=="object"}catch{return!1}}function Ry(){return new Promise((n,e)=>{try{let t=!0;const r="validate-browser-context-for-indexeddb-analytics-module",i=self.indexedDB.open(r);i.onsuccess=()=>{i.result.close(),t||self.indexedDB.deleteDatabase(r),n(!0)},i.onupgradeneeded=()=>{t=!1},i.onerror=()=>{var s;e(((s=i.error)==null?void 0:s.message)||"")}}catch(t){e(t)}})}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const Py="FirebaseError";class Et extends Error{constructor(e,t,r){super(t),this.code=e,this.customData=r,this.name=Py,Object.setPrototypeOf(this,Et.prototype),Error.captureStackTrace&&Error.captureStackTrace(this,Br.prototype.create)}}class Br{constructor(e,t,r){this.service=e,this.serviceName=t,this.errors=r}create(e,...t){const r=t[0]||{},i=`${this.service}/${e}`,s=this.errors[e],a=s?Cy(s,r):"Error",c=`${this.serviceName}: ${a} (${i}).`;return new Et(i,c,r)}}function Cy(n,e){return n.replace(ky,(t,r)=>{const i=e[r];return i!=null?String(i):`<${r}?>`})}const ky=/\{\$([^}]+)}/g;function Ny(n){for(const e in n)if(Object.prototype.hasOwnProperty.call(n,e))return!1;return!0}function cn(n,e){if(n===e)return!0;const t=Object.keys(n),r=Object.keys(e);for(const i of t){if(!r.includes(i))return!1;const s=n[i],a=e[i];if(Ku(s)&&Ku(a)){if(!cn(s,a))return!1}else if(s!==a)return!1}for(const i of r)if(!t.includes(i))return!1;return!0}function Ku(n){return n!==null&&typeof n=="object"}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function jr(n){const e=[];for(const[t,r]of Object.entries(n))Array.isArray(r)?r.forEach(i=>{e.push(encodeURIComponent(t)+"="+encodeURIComponent(i))}):e.push(encodeURIComponent(t)+"="+encodeURIComponent(r));return e.length?"&"+e.join("&"):""}function Oy(n,e){const t=new Dy(n,e);return t.subscribe.bind(t)}class Dy{constructor(e,t){this.observers=[],this.unsubscribes=[],this.observerCount=0,this.task=Promise.resolve(),this.finalized=!1,this.onNoObservers=t,this.task.then(()=>{e(this)}).catch(r=>{this.error(r)})}next(e){this.forEachObserver(t=>{t.next(e)})}error(e){this.forEachObserver(t=>{t.error(e)}),this.close(e)}complete(){this.forEachObserver(e=>{e.complete()}),this.close()}subscribe(e,t,r){let i;if(e===void 0&&t===void 0&&r===void 0)throw new Error("Missing Observer.");Ly(e,["next","error","complete"])?i=e:i={next:e,error:t,complete:r},i.next===void 0&&(i.next=mo),i.error===void 0&&(i.error=mo),i.complete===void 0&&(i.complete=mo);const s=this.unsubscribeOne.bind(this,this.observers.length);return this.finalized&&this.task.then(()=>{try{this.finalError?i.error(this.finalError):i.complete()}catch{}}),this.observers.push(i),s}unsubscribeOne(e){this.observers===void 0||this.observers[e]===void 0||(delete this.observers[e],this.observerCount-=1,this.observerCount===0&&this.onNoObservers!==void 0&&this.onNoObservers(this))}forEachObserver(e){if(!this.finalized)for(let t=0;t<this.observers.length;t++)this.sendOne(t,e)}sendOne(e,t){this.task.then(()=>{if(this.observers!==void 0&&this.observers[e]!==void 0)try{t(this.observers[e])}catch(r){typeof console<"u"&&console.error&&console.error(r)}})}close(e){this.finalized||(this.finalized=!0,e!==void 0&&(this.finalError=e),this.task.then(()=>{this.observers=void 0,this.onNoObservers=void 0}))}}function Ly(n,e){if(typeof n!="object"||n===null)return!1;for(const t of e)if(t in n&&typeof n[t]=="function")return!0;return!1}function mo(){}/**
 * @license
 * Copyright 2021 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function de(n){return n&&n._delegate?n._delegate:n}class ln{constructor(e,t,r){this.name=e,this.instanceFactory=t,this.type=r,this.multipleInstances=!1,this.serviceProps={},this.instantiationMode="LAZY",this.onInstanceCreated=null}setInstantiationMode(e){return this.instantiationMode=e,this}setMultipleInstances(e){return this.multipleInstances=e,this}setServiceProps(e){return this.serviceProps=e,this}setInstanceCreatedCallback(e){return this.onInstanceCreated=e,this}}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const rn="[DEFAULT]";/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Vy{constructor(e,t){this.name=e,this.container=t,this.component=null,this.instances=new Map,this.instancesDeferred=new Map,this.instancesOptions=new Map,this.onInitCallbacks=new Map}get(e){const t=this.normalizeInstanceIdentifier(e);if(!this.instancesDeferred.has(t)){const r=new my;if(this.instancesDeferred.set(t,r),this.isInitialized(t)||this.shouldAutoInitialize())try{const i=this.getOrInitializeService({instanceIdentifier:t});i&&r.resolve(i)}catch{}}return this.instancesDeferred.get(t).promise}getImmediate(e){const t=this.normalizeInstanceIdentifier(e==null?void 0:e.identifier),r=(e==null?void 0:e.optional)??!1;if(this.isInitialized(t)||this.shouldAutoInitialize())try{return this.getOrInitializeService({instanceIdentifier:t})}catch(i){if(r)return null;throw i}else{if(r)return null;throw Error(`Service ${this.name} is not available`)}}getComponent(){return this.component}setComponent(e){if(e.name!==this.name)throw Error(`Mismatching Component ${e.name} for Provider ${this.name}.`);if(this.component)throw Error(`Component for ${this.name} has already been provided`);if(this.component=e,!!this.shouldAutoInitialize()){if(Uy(e))try{this.getOrInitializeService({instanceIdentifier:rn})}catch{}for(const[t,r]of this.instancesDeferred.entries()){const i=this.normalizeInstanceIdentifier(t);try{const s=this.getOrInitializeService({instanceIdentifier:i});r.resolve(s)}catch{}}}}clearInstance(e=rn){this.instancesDeferred.delete(e),this.instancesOptions.delete(e),this.instances.delete(e)}async delete(){const e=Array.from(this.instances.values());await Promise.all([...e.filter(t=>"INTERNAL"in t).map(t=>t.INTERNAL.delete()),...e.filter(t=>"_delete"in t).map(t=>t._delete())])}isComponentSet(){return this.component!=null}isInitialized(e=rn){return this.instances.has(e)}getOptions(e=rn){return this.instancesOptions.get(e)||{}}initialize(e={}){const{options:t={}}=e,r=this.normalizeInstanceIdentifier(e.instanceIdentifier);if(this.isInitialized(r))throw Error(`${this.name}(${r}) has already been initialized`);if(!this.isComponentSet())throw Error(`Component ${this.name} has not been registered yet`);const i=this.getOrInitializeService({instanceIdentifier:r,options:t});for(const[s,a]of this.instancesDeferred.entries()){const c=this.normalizeInstanceIdentifier(s);r===c&&a.resolve(i)}return i}onInit(e,t){const r=this.normalizeInstanceIdentifier(t),i=this.onInitCallbacks.get(r)??new Set;i.add(e),this.onInitCallbacks.set(r,i);const s=this.instances.get(r);return s&&e(s,r),()=>{i.delete(e)}}invokeOnInitCallbacks(e,t){const r=this.onInitCallbacks.get(t);if(r)for(const i of r)try{i(e,t)}catch{}}getOrInitializeService({instanceIdentifier:e,options:t={}}){let r=this.instances.get(e);if(!r&&this.component&&(r=this.component.instanceFactory(this.container,{instanceIdentifier:My(e),options:t}),this.instances.set(e,r),this.instancesOptions.set(e,t),this.invokeOnInitCallbacks(r,e),this.component.onInstanceCreated))try{this.component.onInstanceCreated(this.container,e,r)}catch{}return r||null}normalizeInstanceIdentifier(e=rn){return this.component?this.component.multipleInstances?e:rn:e}shouldAutoInitialize(){return!!this.component&&this.component.instantiationMode!=="EXPLICIT"}}function My(n){return n===rn?void 0:n}function Uy(n){return n.instantiationMode==="EAGER"}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class xy{constructor(e){this.name=e,this.providers=new Map}addComponent(e){const t=this.getProvider(e.name);if(t.isComponentSet())throw new Error(`Component ${e.name} has already been registered with ${this.name}`);t.setComponent(e)}addOrOverwriteComponent(e){this.getProvider(e.name).isComponentSet()&&this.providers.delete(e.name),this.addComponent(e)}getProvider(e){if(this.providers.has(e))return this.providers.get(e);const t=new Vy(e,this);return this.providers.set(e,t),t}getProviders(){return Array.from(this.providers.values())}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */var W;(function(n){n[n.DEBUG=0]="DEBUG",n[n.VERBOSE=1]="VERBOSE",n[n.INFO=2]="INFO",n[n.WARN=3]="WARN",n[n.ERROR=4]="ERROR",n[n.SILENT=5]="SILENT"})(W||(W={}));const Fy={debug:W.DEBUG,verbose:W.VERBOSE,info:W.INFO,warn:W.WARN,error:W.ERROR,silent:W.SILENT},By=W.INFO,jy={[W.DEBUG]:"log",[W.VERBOSE]:"log",[W.INFO]:"info",[W.WARN]:"warn",[W.ERROR]:"error"},Gy=(n,e,...t)=>{if(e<n.logLevel)return;const r=new Date().toISOString(),i=jy[e];if(i)console[i](`[${r}]  ${n.name}:`,...t);else throw new Error(`Attempted to log a message with an invalid logType (value: ${e})`)};class Ta{constructor(e){this.name=e,this._logLevel=By,this._logHandler=Gy,this._userLogHandler=null}get logLevel(){return this._logLevel}set logLevel(e){if(!(e in W))throw new TypeError(`Invalid value "${e}" assigned to \`logLevel\``);this._logLevel=e}setLogLevel(e){this._logLevel=typeof e=="string"?Fy[e]:e}get logHandler(){return this._logHandler}set logHandler(e){if(typeof e!="function")throw new TypeError("Value assigned to `logHandler` must be a function");this._logHandler=e}get userLogHandler(){return this._userLogHandler}set userLogHandler(e){this._userLogHandler=e}debug(...e){this._userLogHandler&&this._userLogHandler(this,W.DEBUG,...e),this._logHandler(this,W.DEBUG,...e)}log(...e){this._userLogHandler&&this._userLogHandler(this,W.VERBOSE,...e),this._logHandler(this,W.VERBOSE,...e)}info(...e){this._userLogHandler&&this._userLogHandler(this,W.INFO,...e),this._logHandler(this,W.INFO,...e)}warn(...e){this._userLogHandler&&this._userLogHandler(this,W.WARN,...e),this._logHandler(this,W.WARN,...e)}error(...e){this._userLogHandler&&this._userLogHandler(this,W.ERROR,...e),this._logHandler(this,W.ERROR,...e)}}const qy=(n,e)=>e.some(t=>n instanceof t);let Wu,Yu;function $y(){return Wu||(Wu=[IDBDatabase,IDBObjectStore,IDBIndex,IDBCursor,IDBTransaction])}function Hy(){return Yu||(Yu=[IDBCursor.prototype.advance,IDBCursor.prototype.continue,IDBCursor.prototype.continuePrimaryKey])}const rf=new WeakMap,Fo=new WeakMap,sf=new WeakMap,go=new WeakMap,wa=new WeakMap;function zy(n){const e=new Promise((t,r)=>{const i=()=>{n.removeEventListener("success",s),n.removeEventListener("error",a)},s=()=>{t(Lt(n.result)),i()},a=()=>{r(n.error),i()};n.addEventListener("success",s),n.addEventListener("error",a)});return e.then(t=>{t instanceof IDBCursor&&rf.set(t,n)}).catch(()=>{}),wa.set(e,n),e}function Ky(n){if(Fo.has(n))return;const e=new Promise((t,r)=>{const i=()=>{n.removeEventListener("complete",s),n.removeEventListener("error",a),n.removeEventListener("abort",a)},s=()=>{t(),i()},a=()=>{r(n.error||new DOMException("AbortError","AbortError")),i()};n.addEventListener("complete",s),n.addEventListener("error",a),n.addEventListener("abort",a)});Fo.set(n,e)}let Bo={get(n,e,t){if(n instanceof IDBTransaction){if(e==="done")return Fo.get(n);if(e==="objectStoreNames")return n.objectStoreNames||sf.get(n);if(e==="store")return t.objectStoreNames[1]?void 0:t.objectStore(t.objectStoreNames[0])}return Lt(n[e])},set(n,e,t){return n[e]=t,!0},has(n,e){return n instanceof IDBTransaction&&(e==="done"||e==="store")?!0:e in n}};function Wy(n){Bo=n(Bo)}function Yy(n){return n===IDBDatabase.prototype.transaction&&!("objectStoreNames"in IDBTransaction.prototype)?function(e,...t){const r=n.call(_o(this),e,...t);return sf.set(r,e.sort?e.sort():[e]),Lt(r)}:Hy().includes(n)?function(...e){return n.apply(_o(this),e),Lt(rf.get(this))}:function(...e){return Lt(n.apply(_o(this),e))}}function Qy(n){return typeof n=="function"?Yy(n):(n instanceof IDBTransaction&&Ky(n),qy(n,$y())?new Proxy(n,Bo):n)}function Lt(n){if(n instanceof IDBRequest)return zy(n);if(go.has(n))return go.get(n);const e=Qy(n);return e!==n&&(go.set(n,e),wa.set(e,n)),e}const _o=n=>wa.get(n);function Jy(n,e,{blocked:t,upgrade:r,blocking:i,terminated:s}={}){const a=indexedDB.open(n,e),c=Lt(a);return r&&a.addEventListener("upgradeneeded",u=>{r(Lt(a.result),u.oldVersion,u.newVersion,Lt(a.transaction),u)}),t&&a.addEventListener("blocked",u=>t(u.oldVersion,u.newVersion,u)),c.then(u=>{s&&u.addEventListener("close",()=>s()),i&&u.addEventListener("versionchange",h=>i(h.oldVersion,h.newVersion,h))}).catch(()=>{}),c}const Xy=["get","getKey","getAll","getAllKeys","count"],Zy=["put","add","delete","clear"],yo=new Map;function Qu(n,e){if(!(n instanceof IDBDatabase&&!(e in n)&&typeof e=="string"))return;if(yo.get(e))return yo.get(e);const t=e.replace(/FromIndex$/,""),r=e!==t,i=Zy.includes(t);if(!(t in(r?IDBIndex:IDBObjectStore).prototype)||!(i||Xy.includes(t)))return;const s=async function(a,...c){const u=this.transaction(a,i?"readwrite":"readonly");let h=u.store;return r&&(h=h.index(c.shift())),(await Promise.all([h[t](...c),i&&u.done]))[0]};return yo.set(e,s),s}Wy(n=>({...n,get:(e,t,r)=>Qu(e,t)||n.get(e,t,r),has:(e,t)=>!!Qu(e,t)||n.has(e,t)}));/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class eE{constructor(e){this.container=e}getPlatformInfoString(){return this.container.getProviders().map(t=>{if(tE(t)){const r=t.getImmediate();return`${r.library}/${r.version}`}else return null}).filter(t=>t).join(" ")}}function tE(n){const e=n.getComponent();return(e==null?void 0:e.type)==="VERSION"}const jo="@firebase/app",Ju="0.14.6";/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const mt=new Ta("@firebase/app"),nE="@firebase/app-compat",rE="@firebase/analytics-compat",iE="@firebase/analytics",sE="@firebase/app-check-compat",oE="@firebase/app-check",aE="@firebase/auth",cE="@firebase/auth-compat",lE="@firebase/database",uE="@firebase/data-connect",hE="@firebase/database-compat",dE="@firebase/functions",fE="@firebase/functions-compat",pE="@firebase/installations",mE="@firebase/installations-compat",gE="@firebase/messaging",_E="@firebase/messaging-compat",yE="@firebase/performance",EE="@firebase/performance-compat",IE="@firebase/remote-config",TE="@firebase/remote-config-compat",wE="@firebase/storage",AE="@firebase/storage-compat",bE="@firebase/firestore",vE="@firebase/ai",SE="@firebase/firestore-compat",RE="firebase",PE="12.6.0";/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const Go="[DEFAULT]",CE={[jo]:"fire-core",[nE]:"fire-core-compat",[iE]:"fire-analytics",[rE]:"fire-analytics-compat",[oE]:"fire-app-check",[sE]:"fire-app-check-compat",[aE]:"fire-auth",[cE]:"fire-auth-compat",[lE]:"fire-rtdb",[uE]:"fire-data-connect",[hE]:"fire-rtdb-compat",[dE]:"fire-fn",[fE]:"fire-fn-compat",[pE]:"fire-iid",[mE]:"fire-iid-compat",[gE]:"fire-fcm",[_E]:"fire-fcm-compat",[yE]:"fire-perf",[EE]:"fire-perf-compat",[IE]:"fire-rc",[TE]:"fire-rc-compat",[wE]:"fire-gcs",[AE]:"fire-gcs-compat",[bE]:"fire-fst",[SE]:"fire-fst-compat",[vE]:"fire-vertex","fire-js":"fire-js",[RE]:"fire-js-all"};/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const Nr=new Map,kE=new Map,qo=new Map;function Xu(n,e){try{n.container.addComponent(e)}catch(t){mt.debug(`Component ${e.name} failed to register with FirebaseApp ${n.name}`,t)}}function Fn(n){const e=n.name;if(qo.has(e))return mt.debug(`There were multiple attempts to register component ${e}.`),!1;qo.set(e,n);for(const t of Nr.values())Xu(t,n);for(const t of kE.values())Xu(t,n);return!0}function Aa(n,e){const t=n.container.getProvider("heartbeat").getImmediate({optional:!0});return t&&t.triggerHeartbeat(),n.container.getProvider(e)}function qe(n){return n==null?!1:n.settings!==void 0}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const NE={"no-app":"No Firebase App '{$appName}' has been created - call initializeApp() first","bad-app-name":"Illegal App name: '{$appName}'","duplicate-app":"Firebase App named '{$appName}' already exists with different options or config","app-deleted":"Firebase App named '{$appName}' already deleted","server-app-deleted":"Firebase Server App has been deleted","no-options":"Need to provide options, when not being deployed to hosting via source.","invalid-app-argument":"firebase.{$appName}() takes either no argument or a Firebase App instance.","invalid-log-argument":"First argument to `onLog` must be null or a function.","idb-open":"Error thrown when opening IndexedDB. Original error: {$originalErrorMessage}.","idb-get":"Error thrown when reading from IndexedDB. Original error: {$originalErrorMessage}.","idb-set":"Error thrown when writing to IndexedDB. Original error: {$originalErrorMessage}.","idb-delete":"Error thrown when deleting from IndexedDB. Original error: {$originalErrorMessage}.","finalization-registry-not-supported":"FirebaseServerApp deleteOnDeref field defined but the JS runtime does not support FinalizationRegistry.","invalid-server-app-environment":"FirebaseServerApp is not for use in browser environments."},Vt=new Br("app","Firebase",NE);/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class OE{constructor(e,t,r){this._isDeleted=!1,this._options={...e},this._config={...t},this._name=t.name,this._automaticDataCollectionEnabled=t.automaticDataCollectionEnabled,this._container=r,this.container.addComponent(new ln("app",()=>this,"PUBLIC"))}get automaticDataCollectionEnabled(){return this.checkDestroyed(),this._automaticDataCollectionEnabled}set automaticDataCollectionEnabled(e){this.checkDestroyed(),this._automaticDataCollectionEnabled=e}get name(){return this.checkDestroyed(),this._name}get options(){return this.checkDestroyed(),this._options}get config(){return this.checkDestroyed(),this._config}get container(){return this._container}get isDeleted(){return this._isDeleted}set isDeleted(e){this._isDeleted=e}checkDestroyed(){if(this.isDeleted)throw Vt.create("app-deleted",{appName:this._name})}}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const Kn=PE;function ba(n,e={}){let t=n;typeof e!="object"&&(e={name:e});const r={name:Go,automaticDataCollectionEnabled:!0,...e},i=r.name;if(typeof i!="string"||!i)throw Vt.create("bad-app-name",{appName:String(i)});if(t||(t=Zd()),!t)throw Vt.create("no-options");const s=Nr.get(i);if(s){if(cn(t,s.options)&&cn(r,s.config))return s;throw Vt.create("duplicate-app",{appName:i})}const a=new xy(i);for(const u of qo.values())a.addComponent(u);const c=new OE(t,r,a);return Nr.set(i,c),c}function of(n=Go){const e=Nr.get(n);if(!e&&n===Go&&Zd())return ba();if(!e)throw Vt.create("no-app",{appName:n});return e}function af(){return Array.from(Nr.values())}function Mt(n,e,t){let r=CE[n]??n;t&&(r+=`-${t}`);const i=r.match(/\s|\//),s=e.match(/\s|\//);if(i||s){const a=[`Unable to register library "${r}" with version "${e}":`];i&&a.push(`library name "${r}" contains illegal characters (whitespace or "/")`),i&&s&&a.push("and"),s&&a.push(`version name "${e}" contains illegal characters (whitespace or "/")`),mt.warn(a.join(" "));return}Fn(new ln(`${r}-version`,()=>({library:r,version:e}),"VERSION"))}/**
 * @license
 * Copyright 2021 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const DE="firebase-heartbeat-database",LE=1,Or="firebase-heartbeat-store";let Eo=null;function cf(){return Eo||(Eo=Jy(DE,LE,{upgrade:(n,e)=>{switch(e){case 0:try{n.createObjectStore(Or)}catch(t){console.warn(t)}}}}).catch(n=>{throw Vt.create("idb-open",{originalErrorMessage:n.message})})),Eo}async function VE(n){try{const t=(await cf()).transaction(Or),r=await t.objectStore(Or).get(lf(n));return await t.done,r}catch(e){if(e instanceof Et)mt.warn(e.message);else{const t=Vt.create("idb-get",{originalErrorMessage:e==null?void 0:e.message});mt.warn(t.message)}}}async function Zu(n,e){try{const r=(await cf()).transaction(Or,"readwrite");await r.objectStore(Or).put(e,lf(n)),await r.done}catch(t){if(t instanceof Et)mt.warn(t.message);else{const r=Vt.create("idb-set",{originalErrorMessage:t==null?void 0:t.message});mt.warn(r.message)}}}function lf(n){return`${n.name}!${n.options.appId}`}/**
 * @license
 * Copyright 2021 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const ME=1024,UE=30;class xE{constructor(e){this.container=e,this._heartbeatsCache=null;const t=this.container.getProvider("app").getImmediate();this._storage=new BE(t),this._heartbeatsCachePromise=this._storage.read().then(r=>(this._heartbeatsCache=r,r))}async triggerHeartbeat(){var e,t;try{const i=this.container.getProvider("platform-logger").getImmediate().getPlatformInfoString(),s=eh();if(((e=this._heartbeatsCache)==null?void 0:e.heartbeats)==null&&(this._heartbeatsCache=await this._heartbeatsCachePromise,((t=this._heartbeatsCache)==null?void 0:t.heartbeats)==null)||this._heartbeatsCache.lastSentHeartbeatDate===s||this._heartbeatsCache.heartbeats.some(a=>a.date===s))return;if(this._heartbeatsCache.heartbeats.push({date:s,agent:i}),this._heartbeatsCache.heartbeats.length>UE){const a=jE(this._heartbeatsCache.heartbeats);this._heartbeatsCache.heartbeats.splice(a,1)}return this._storage.overwrite(this._heartbeatsCache)}catch(r){mt.warn(r)}}async getHeartbeatsHeader(){var e;try{if(this._heartbeatsCache===null&&await this._heartbeatsCachePromise,((e=this._heartbeatsCache)==null?void 0:e.heartbeats)==null||this._heartbeatsCache.heartbeats.length===0)return"";const t=eh(),{heartbeatsToSend:r,unsentEntries:i}=FE(this._heartbeatsCache.heartbeats),s=Qi(JSON.stringify({version:2,heartbeats:r}));return this._heartbeatsCache.lastSentHeartbeatDate=t,i.length>0?(this._heartbeatsCache.heartbeats=i,await this._storage.overwrite(this._heartbeatsCache)):(this._heartbeatsCache.heartbeats=[],this._storage.overwrite(this._heartbeatsCache)),s}catch(t){return mt.warn(t),""}}}function eh(){return new Date().toISOString().substring(0,10)}function FE(n,e=ME){const t=[];let r=n.slice();for(const i of n){const s=t.find(a=>a.agent===i.agent);if(s){if(s.dates.push(i.date),th(t)>e){s.dates.pop();break}}else if(t.push({agent:i.agent,dates:[i.date]}),th(t)>e){t.pop();break}r=r.slice(1)}return{heartbeatsToSend:t,unsentEntries:r}}class BE{constructor(e){this.app=e,this._canUseIndexedDBPromise=this.runIndexedDBEnvironmentCheck()}async runIndexedDBEnvironmentCheck(){return Sy()?Ry().then(()=>!0).catch(()=>!1):!1}async read(){if(await this._canUseIndexedDBPromise){const t=await VE(this.app);return t!=null&&t.heartbeats?t:{heartbeats:[]}}else return{heartbeats:[]}}async overwrite(e){if(await this._canUseIndexedDBPromise){const r=await this.read();return Zu(this.app,{lastSentHeartbeatDate:e.lastSentHeartbeatDate??r.lastSentHeartbeatDate,heartbeats:e.heartbeats})}else return}async add(e){if(await this._canUseIndexedDBPromise){const r=await this.read();return Zu(this.app,{lastSentHeartbeatDate:e.lastSentHeartbeatDate??r.lastSentHeartbeatDate,heartbeats:[...r.heartbeats,...e.heartbeats]})}else return}}function th(n){return Qi(JSON.stringify({version:2,heartbeats:n})).length}function jE(n){if(n.length===0)return-1;let e=0,t=n[0].date;for(let r=1;r<n.length;r++)n[r].date<t&&(t=n[r].date,e=r);return e}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function GE(n){Fn(new ln("platform-logger",e=>new eE(e),"PRIVATE")),Fn(new ln("heartbeat",e=>new xE(e),"PRIVATE")),Mt(jo,Ju,n),Mt(jo,Ju,"esm2020"),Mt("fire-js","")}GE("");function uf(){return{"dependent-sdk-initialized-before-auth":"Another Firebase SDK was initialized and is trying to use Auth before Auth is initialized. Please be sure to call `initializeAuth` or `getAuth` before starting any other Firebase SDK."}}const qE=uf,hf=new Br("auth","Firebase",uf());/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const Ji=new Ta("@firebase/auth");function $E(n,...e){Ji.logLevel<=W.WARN&&Ji.warn(`Auth (${Kn}): ${n}`,...e)}function Oi(n,...e){Ji.logLevel<=W.ERROR&&Ji.error(`Auth (${Kn}): ${n}`,...e)}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function st(n,...e){throw Sa(n,...e)}function Ke(n,...e){return Sa(n,...e)}function va(n,e,t){const r={...qE(),[e]:t};return new Br("auth","Firebase",r).create(e,{appName:n.name})}function Ut(n){return va(n,"operation-not-supported-in-this-environment","Operations that alter the current user are not supported in conjunction with FirebaseServerApp")}function HE(n,e,t){const r=t;if(!(e instanceof r))throw r.name!==e.constructor.name&&st(n,"argument-error"),va(n,"argument-error",`Type of ${e.constructor.name} does not match expected instance.Did you pass a reference from a different Auth SDK?`)}function Sa(n,...e){if(typeof n!="string"){const t=e[0],r=[...e.slice(1)];return r[0]&&(r[0].appName=n.name),n._errorFactory.create(t,...r)}return hf.create(n,...e)}function H(n,e,...t){if(!n)throw Sa(e,...t)}function ut(n){const e="INTERNAL ASSERTION FAILED: "+n;throw Oi(e),new Error(e)}function gt(n,e){n||ut(e)}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function $o(){var n;return typeof self<"u"&&((n=self.location)==null?void 0:n.href)||""}function zE(){return nh()==="http:"||nh()==="https:"}function nh(){var n;return typeof self<"u"&&((n=self.location)==null?void 0:n.protocol)||null}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function KE(){return typeof navigator<"u"&&navigator&&"onLine"in navigator&&typeof navigator.onLine=="boolean"&&(zE()||wy()||"connection"in navigator)?navigator.onLine:!0}function WE(){if(typeof navigator>"u")return null;const n=navigator;return n.languages&&n.languages[0]||n.language||null}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Gr{constructor(e,t){this.shortDelay=e,this.longDelay=t,gt(t>e,"Short delay should be less than long delay!"),this.isMobile=Ey()||Ay()}get(){return KE()?this.isMobile?this.longDelay:this.shortDelay:Math.min(5e3,this.shortDelay)}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function Ra(n,e){gt(n.emulator,"Emulator should always be set here");const{url:t}=n.emulator;return e?`${t}${e.startsWith("/")?e.slice(1):e}`:t}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class df{static initialize(e,t,r){this.fetchImpl=e,t&&(this.headersImpl=t),r&&(this.responseImpl=r)}static fetch(){if(this.fetchImpl)return this.fetchImpl;if(typeof self<"u"&&"fetch"in self)return self.fetch;if(typeof globalThis<"u"&&globalThis.fetch)return globalThis.fetch;if(typeof fetch<"u")return fetch;ut("Could not find fetch implementation, make sure you call FetchProvider.initialize() with an appropriate polyfill")}static headers(){if(this.headersImpl)return this.headersImpl;if(typeof self<"u"&&"Headers"in self)return self.Headers;if(typeof globalThis<"u"&&globalThis.Headers)return globalThis.Headers;if(typeof Headers<"u")return Headers;ut("Could not find Headers implementation, make sure you call FetchProvider.initialize() with an appropriate polyfill")}static response(){if(this.responseImpl)return this.responseImpl;if(typeof self<"u"&&"Response"in self)return self.Response;if(typeof globalThis<"u"&&globalThis.Response)return globalThis.Response;if(typeof Response<"u")return Response;ut("Could not find Response implementation, make sure you call FetchProvider.initialize() with an appropriate polyfill")}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const YE={CREDENTIAL_MISMATCH:"custom-token-mismatch",MISSING_CUSTOM_TOKEN:"internal-error",INVALID_IDENTIFIER:"invalid-email",MISSING_CONTINUE_URI:"internal-error",INVALID_PASSWORD:"wrong-password",MISSING_PASSWORD:"missing-password",INVALID_LOGIN_CREDENTIALS:"invalid-credential",EMAIL_EXISTS:"email-already-in-use",PASSWORD_LOGIN_DISABLED:"operation-not-allowed",INVALID_IDP_RESPONSE:"invalid-credential",INVALID_PENDING_TOKEN:"invalid-credential",FEDERATED_USER_ID_ALREADY_LINKED:"credential-already-in-use",MISSING_REQ_TYPE:"internal-error",EMAIL_NOT_FOUND:"user-not-found",RESET_PASSWORD_EXCEED_LIMIT:"too-many-requests",EXPIRED_OOB_CODE:"expired-action-code",INVALID_OOB_CODE:"invalid-action-code",MISSING_OOB_CODE:"internal-error",CREDENTIAL_TOO_OLD_LOGIN_AGAIN:"requires-recent-login",INVALID_ID_TOKEN:"invalid-user-token",TOKEN_EXPIRED:"user-token-expired",USER_NOT_FOUND:"user-token-expired",TOO_MANY_ATTEMPTS_TRY_LATER:"too-many-requests",PASSWORD_DOES_NOT_MEET_REQUIREMENTS:"password-does-not-meet-requirements",INVALID_CODE:"invalid-verification-code",INVALID_SESSION_INFO:"invalid-verification-id",INVALID_TEMPORARY_PROOF:"invalid-credential",MISSING_SESSION_INFO:"missing-verification-id",SESSION_EXPIRED:"code-expired",MISSING_ANDROID_PACKAGE_NAME:"missing-android-pkg-name",UNAUTHORIZED_DOMAIN:"unauthorized-continue-uri",INVALID_OAUTH_CLIENT_ID:"invalid-oauth-client-id",ADMIN_ONLY_OPERATION:"admin-restricted-operation",INVALID_MFA_PENDING_CREDENTIAL:"invalid-multi-factor-session",MFA_ENROLLMENT_NOT_FOUND:"multi-factor-info-not-found",MISSING_MFA_ENROLLMENT_ID:"missing-multi-factor-info",MISSING_MFA_PENDING_CREDENTIAL:"missing-multi-factor-session",SECOND_FACTOR_EXISTS:"second-factor-already-in-use",SECOND_FACTOR_LIMIT_EXCEEDED:"maximum-second-factor-count-exceeded",BLOCKING_FUNCTION_ERROR_RESPONSE:"internal-error",RECAPTCHA_NOT_ENABLED:"recaptcha-not-enabled",MISSING_RECAPTCHA_TOKEN:"missing-recaptcha-token",INVALID_RECAPTCHA_TOKEN:"invalid-recaptcha-token",INVALID_RECAPTCHA_ACTION:"invalid-recaptcha-action",MISSING_CLIENT_TYPE:"missing-client-type",MISSING_RECAPTCHA_VERSION:"missing-recaptcha-version",INVALID_RECAPTCHA_VERSION:"invalid-recaptcha-version",INVALID_REQ_TYPE:"invalid-req-type"};/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const QE=["/v1/accounts:signInWithCustomToken","/v1/accounts:signInWithEmailLink","/v1/accounts:signInWithIdp","/v1/accounts:signInWithPassword","/v1/accounts:signInWithPhoneNumber","/v1/token"],JE=new Gr(3e4,6e4);function Ts(n,e){return n.tenantId&&!e.tenantId?{...e,tenantId:n.tenantId}:e}async function Wn(n,e,t,r,i={}){return ff(n,i,async()=>{let s={},a={};r&&(e==="GET"?a=r:s={body:JSON.stringify(r)});const c=jr({key:n.config.apiKey,...a}).slice(1),u=await n._getAdditionalHeaders();u["Content-Type"]="application/json",n.languageCode&&(u["X-Firebase-Locale"]=n.languageCode);const h={method:e,headers:u,...s};return Ty()||(h.referrerPolicy="no-referrer"),n.emulatorConfig&&zn(n.emulatorConfig.host)&&(h.credentials="include"),df.fetch()(await mf(n,n.config.apiHost,t,c),h)})}async function ff(n,e,t){n._canInitEmulator=!1;const r={...YE,...e};try{const i=new XE(n),s=await Promise.race([t(),i.promise]);i.clearNetworkTimeout();const a=await s.json();if("needConfirmation"in a)throw Si(n,"account-exists-with-different-credential",a);if(s.ok&&!("errorMessage"in a))return a;{const c=s.ok?a.errorMessage:a.error.message,[u,h]=c.split(" : ");if(u==="FEDERATED_USER_ID_ALREADY_LINKED")throw Si(n,"credential-already-in-use",a);if(u==="EMAIL_EXISTS")throw Si(n,"email-already-in-use",a);if(u==="USER_DISABLED")throw Si(n,"user-disabled",a);const f=r[u]||u.toLowerCase().replace(/[_\s]+/g,"-");if(h)throw va(n,f,h);st(n,f)}}catch(i){if(i instanceof Et)throw i;st(n,"network-request-failed",{message:String(i)})}}async function pf(n,e,t,r,i={}){const s=await Wn(n,e,t,r,i);return"mfaPendingCredential"in s&&st(n,"multi-factor-auth-required",{_serverResponse:s}),s}async function mf(n,e,t,r){const i=`${e}${t}?${r}`,s=n,a=s.config.emulator?Ra(n.config,i):`${n.config.apiScheme}://${i}`;return QE.includes(t)&&(await s._persistenceManagerAvailable,s._getPersistenceType()==="COOKIE")?s._getPersistence()._getFinalTarget(a).toString():a}class XE{clearNetworkTimeout(){clearTimeout(this.timer)}constructor(e){this.auth=e,this.timer=null,this.promise=new Promise((t,r)=>{this.timer=setTimeout(()=>r(Ke(this.auth,"network-request-failed")),JE.get())})}}function Si(n,e,t){const r={appName:n.name};t.email&&(r.email=t.email),t.phoneNumber&&(r.phoneNumber=t.phoneNumber);const i=Ke(n,e,r);return i.customData._tokenResponse=t,i}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */async function ZE(n,e){return Wn(n,"POST","/v1/accounts:delete",e)}async function Xi(n,e){return Wn(n,"POST","/v1/accounts:lookup",e)}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function vr(n){if(n)try{const e=new Date(Number(n));if(!isNaN(e.getTime()))return e.toUTCString()}catch{}}async function eI(n,e=!1){const t=de(n),r=await t.getIdToken(e),i=Pa(r);H(i&&i.exp&&i.auth_time&&i.iat,t.auth,"internal-error");const s=typeof i.firebase=="object"?i.firebase:void 0,a=s==null?void 0:s.sign_in_provider;return{claims:i,token:r,authTime:vr(Io(i.auth_time)),issuedAtTime:vr(Io(i.iat)),expirationTime:vr(Io(i.exp)),signInProvider:a||null,signInSecondFactor:(s==null?void 0:s.sign_in_second_factor)||null}}function Io(n){return Number(n)*1e3}function Pa(n){const[e,t,r]=n.split(".");if(e===void 0||t===void 0||r===void 0)return Oi("JWT malformed, contained fewer than 3 sections"),null;try{const i=Jd(t);return i?JSON.parse(i):(Oi("Failed to decode base64 JWT payload"),null)}catch(i){return Oi("Caught error parsing JWT payload as JSON",i==null?void 0:i.toString()),null}}function rh(n){const e=Pa(n);return H(e,"internal-error"),H(typeof e.exp<"u","internal-error"),H(typeof e.iat<"u","internal-error"),Number(e.exp)-Number(e.iat)}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */async function Dr(n,e,t=!1){if(t)return e;try{return await e}catch(r){throw r instanceof Et&&tI(r)&&n.auth.currentUser===n&&await n.auth.signOut(),r}}function tI({code:n}){return n==="auth/user-disabled"||n==="auth/user-token-expired"}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class nI{constructor(e){this.user=e,this.isRunning=!1,this.timerId=null,this.errorBackoff=3e4}_start(){this.isRunning||(this.isRunning=!0,this.schedule())}_stop(){this.isRunning&&(this.isRunning=!1,this.timerId!==null&&clearTimeout(this.timerId))}getInterval(e){if(e){const t=this.errorBackoff;return this.errorBackoff=Math.min(this.errorBackoff*2,96e4),t}else{this.errorBackoff=3e4;const r=(this.user.stsTokenManager.expirationTime??0)-Date.now()-3e5;return Math.max(0,r)}}schedule(e=!1){if(!this.isRunning)return;const t=this.getInterval(e);this.timerId=setTimeout(async()=>{await this.iteration()},t)}async iteration(){try{await this.user.getIdToken(!0)}catch(e){(e==null?void 0:e.code)==="auth/network-request-failed"&&this.schedule(!0);return}this.schedule()}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Ho{constructor(e,t){this.createdAt=e,this.lastLoginAt=t,this._initializeTime()}_initializeTime(){this.lastSignInTime=vr(this.lastLoginAt),this.creationTime=vr(this.createdAt)}_copy(e){this.createdAt=e.createdAt,this.lastLoginAt=e.lastLoginAt,this._initializeTime()}toJSON(){return{createdAt:this.createdAt,lastLoginAt:this.lastLoginAt}}}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */async function Zi(n){var p;const e=n.auth,t=await n.getIdToken(),r=await Dr(n,Xi(e,{idToken:t}));H(r==null?void 0:r.users.length,e,"internal-error");const i=r.users[0];n._notifyReloadListener(i);const s=(p=i.providerUserInfo)!=null&&p.length?gf(i.providerUserInfo):[],a=iI(n.providerData,s),c=n.isAnonymous,u=!(n.email&&i.passwordHash)&&!(a!=null&&a.length),h=c?u:!1,f={uid:i.localId,displayName:i.displayName||null,photoURL:i.photoUrl||null,email:i.email||null,emailVerified:i.emailVerified||!1,phoneNumber:i.phoneNumber||null,tenantId:i.tenantId||null,providerData:a,metadata:new Ho(i.createdAt,i.lastLoginAt),isAnonymous:h};Object.assign(n,f)}async function rI(n){const e=de(n);await Zi(e),await e.auth._persistUserIfCurrent(e),e.auth._notifyListenersIfCurrent(e)}function iI(n,e){return[...n.filter(r=>!e.some(i=>i.providerId===r.providerId)),...e]}function gf(n){return n.map(({providerId:e,...t})=>({providerId:e,uid:t.rawId||"",displayName:t.displayName||null,email:t.email||null,phoneNumber:t.phoneNumber||null,photoURL:t.photoUrl||null}))}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */async function sI(n,e){const t=await ff(n,{},async()=>{const r=jr({grant_type:"refresh_token",refresh_token:e}).slice(1),{tokenApiHost:i,apiKey:s}=n.config,a=await mf(n,i,"/v1/token",`key=${s}`),c=await n._getAdditionalHeaders();c["Content-Type"]="application/x-www-form-urlencoded";const u={method:"POST",headers:c,body:r};return n.emulatorConfig&&zn(n.emulatorConfig.host)&&(u.credentials="include"),df.fetch()(a,u)});return{accessToken:t.access_token,expiresIn:t.expires_in,refreshToken:t.refresh_token}}async function oI(n,e){return Wn(n,"POST","/v2/accounts:revokeToken",Ts(n,e))}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class On{constructor(){this.refreshToken=null,this.accessToken=null,this.expirationTime=null}get isExpired(){return!this.expirationTime||Date.now()>this.expirationTime-3e4}updateFromServerResponse(e){H(e.idToken,"internal-error"),H(typeof e.idToken<"u","internal-error"),H(typeof e.refreshToken<"u","internal-error");const t="expiresIn"in e&&typeof e.expiresIn<"u"?Number(e.expiresIn):rh(e.idToken);this.updateTokensAndExpiration(e.idToken,e.refreshToken,t)}updateFromIdToken(e){H(e.length!==0,"internal-error");const t=rh(e);this.updateTokensAndExpiration(e,null,t)}async getToken(e,t=!1){return!t&&this.accessToken&&!this.isExpired?this.accessToken:(H(this.refreshToken,e,"user-token-expired"),this.refreshToken?(await this.refresh(e,this.refreshToken),this.accessToken):null)}clearRefreshToken(){this.refreshToken=null}async refresh(e,t){const{accessToken:r,refreshToken:i,expiresIn:s}=await sI(e,t);this.updateTokensAndExpiration(r,i,Number(s))}updateTokensAndExpiration(e,t,r){this.refreshToken=t||null,this.accessToken=e||null,this.expirationTime=Date.now()+r*1e3}static fromJSON(e,t){const{refreshToken:r,accessToken:i,expirationTime:s}=t,a=new On;return r&&(H(typeof r=="string","internal-error",{appName:e}),a.refreshToken=r),i&&(H(typeof i=="string","internal-error",{appName:e}),a.accessToken=i),s&&(H(typeof s=="number","internal-error",{appName:e}),a.expirationTime=s),a}toJSON(){return{refreshToken:this.refreshToken,accessToken:this.accessToken,expirationTime:this.expirationTime}}_assign(e){this.accessToken=e.accessToken,this.refreshToken=e.refreshToken,this.expirationTime=e.expirationTime}_clone(){return Object.assign(new On,this.toJSON())}_performRefresh(){return ut("not implemented")}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function St(n,e){H(typeof n=="string"||typeof n>"u","internal-error",{appName:e})}class ze{constructor({uid:e,auth:t,stsTokenManager:r,...i}){this.providerId="firebase",this.proactiveRefresh=new nI(this),this.reloadUserInfo=null,this.reloadListener=null,this.uid=e,this.auth=t,this.stsTokenManager=r,this.accessToken=r.accessToken,this.displayName=i.displayName||null,this.email=i.email||null,this.emailVerified=i.emailVerified||!1,this.phoneNumber=i.phoneNumber||null,this.photoURL=i.photoURL||null,this.isAnonymous=i.isAnonymous||!1,this.tenantId=i.tenantId||null,this.providerData=i.providerData?[...i.providerData]:[],this.metadata=new Ho(i.createdAt||void 0,i.lastLoginAt||void 0)}async getIdToken(e){const t=await Dr(this,this.stsTokenManager.getToken(this.auth,e));return H(t,this.auth,"internal-error"),this.accessToken!==t&&(this.accessToken=t,await this.auth._persistUserIfCurrent(this),this.auth._notifyListenersIfCurrent(this)),t}getIdTokenResult(e){return eI(this,e)}reload(){return rI(this)}_assign(e){this!==e&&(H(this.uid===e.uid,this.auth,"internal-error"),this.displayName=e.displayName,this.photoURL=e.photoURL,this.email=e.email,this.emailVerified=e.emailVerified,this.phoneNumber=e.phoneNumber,this.isAnonymous=e.isAnonymous,this.tenantId=e.tenantId,this.providerData=e.providerData.map(t=>({...t})),this.metadata._copy(e.metadata),this.stsTokenManager._assign(e.stsTokenManager))}_clone(e){const t=new ze({...this,auth:e,stsTokenManager:this.stsTokenManager._clone()});return t.metadata._copy(this.metadata),t}_onReload(e){H(!this.reloadListener,this.auth,"internal-error"),this.reloadListener=e,this.reloadUserInfo&&(this._notifyReloadListener(this.reloadUserInfo),this.reloadUserInfo=null)}_notifyReloadListener(e){this.reloadListener?this.reloadListener(e):this.reloadUserInfo=e}_startProactiveRefresh(){this.proactiveRefresh._start()}_stopProactiveRefresh(){this.proactiveRefresh._stop()}async _updateTokensIfNecessary(e,t=!1){let r=!1;e.idToken&&e.idToken!==this.stsTokenManager.accessToken&&(this.stsTokenManager.updateFromServerResponse(e),r=!0),t&&await Zi(this),await this.auth._persistUserIfCurrent(this),r&&this.auth._notifyListenersIfCurrent(this)}async delete(){if(qe(this.auth.app))return Promise.reject(Ut(this.auth));const e=await this.getIdToken();return await Dr(this,ZE(this.auth,{idToken:e})),this.stsTokenManager.clearRefreshToken(),this.auth.signOut()}toJSON(){return{uid:this.uid,email:this.email||void 0,emailVerified:this.emailVerified,displayName:this.displayName||void 0,isAnonymous:this.isAnonymous,photoURL:this.photoURL||void 0,phoneNumber:this.phoneNumber||void 0,tenantId:this.tenantId||void 0,providerData:this.providerData.map(e=>({...e})),stsTokenManager:this.stsTokenManager.toJSON(),_redirectEventId:this._redirectEventId,...this.metadata.toJSON(),apiKey:this.auth.config.apiKey,appName:this.auth.name}}get refreshToken(){return this.stsTokenManager.refreshToken||""}static _fromJSON(e,t){const r=t.displayName??void 0,i=t.email??void 0,s=t.phoneNumber??void 0,a=t.photoURL??void 0,c=t.tenantId??void 0,u=t._redirectEventId??void 0,h=t.createdAt??void 0,f=t.lastLoginAt??void 0,{uid:p,emailVerified:g,isAnonymous:y,providerData:P,stsTokenManager:R}=t;H(p&&R,e,"internal-error");const A=On.fromJSON(this.name,R);H(typeof p=="string",e,"internal-error"),St(r,e.name),St(i,e.name),H(typeof g=="boolean",e,"internal-error"),H(typeof y=="boolean",e,"internal-error"),St(s,e.name),St(a,e.name),St(c,e.name),St(u,e.name),St(h,e.name),St(f,e.name);const O=new ze({uid:p,auth:e,email:i,emailVerified:g,displayName:r,isAnonymous:y,photoURL:a,phoneNumber:s,tenantId:c,stsTokenManager:A,createdAt:h,lastLoginAt:f});return P&&Array.isArray(P)&&(O.providerData=P.map(C=>({...C}))),u&&(O._redirectEventId=u),O}static async _fromIdTokenResponse(e,t,r=!1){const i=new On;i.updateFromServerResponse(t);const s=new ze({uid:t.localId,auth:e,stsTokenManager:i,isAnonymous:r});return await Zi(s),s}static async _fromGetAccountInfoResponse(e,t,r){const i=t.users[0];H(i.localId!==void 0,"internal-error");const s=i.providerUserInfo!==void 0?gf(i.providerUserInfo):[],a=!(i.email&&i.passwordHash)&&!(s!=null&&s.length),c=new On;c.updateFromIdToken(r);const u=new ze({uid:i.localId,auth:e,stsTokenManager:c,isAnonymous:a}),h={uid:i.localId,displayName:i.displayName||null,photoURL:i.photoUrl||null,email:i.email||null,emailVerified:i.emailVerified||!1,phoneNumber:i.phoneNumber||null,tenantId:i.tenantId||null,providerData:s,metadata:new Ho(i.createdAt,i.lastLoginAt),isAnonymous:!(i.email&&i.passwordHash)&&!(s!=null&&s.length)};return Object.assign(u,h),u}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const ih=new Map;function ht(n){gt(n instanceof Function,"Expected a class definition");let e=ih.get(n);return e?(gt(e instanceof n,"Instance stored in cache mismatched with class"),e):(e=new n,ih.set(n,e),e)}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class _f{constructor(){this.type="NONE",this.storage={}}async _isAvailable(){return!0}async _set(e,t){this.storage[e]=t}async _get(e){const t=this.storage[e];return t===void 0?null:t}async _remove(e){delete this.storage[e]}_addListener(e,t){}_removeListener(e,t){}}_f.type="NONE";const sh=_f;/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function Di(n,e,t){return`firebase:${n}:${e}:${t}`}class Dn{constructor(e,t,r){this.persistence=e,this.auth=t,this.userKey=r;const{config:i,name:s}=this.auth;this.fullUserKey=Di(this.userKey,i.apiKey,s),this.fullPersistenceKey=Di("persistence",i.apiKey,s),this.boundEventHandler=t._onStorageEvent.bind(t),this.persistence._addListener(this.fullUserKey,this.boundEventHandler)}setCurrentUser(e){return this.persistence._set(this.fullUserKey,e.toJSON())}async getCurrentUser(){const e=await this.persistence._get(this.fullUserKey);if(!e)return null;if(typeof e=="string"){const t=await Xi(this.auth,{idToken:e}).catch(()=>{});return t?ze._fromGetAccountInfoResponse(this.auth,t,e):null}return ze._fromJSON(this.auth,e)}removeCurrentUser(){return this.persistence._remove(this.fullUserKey)}savePersistenceForRedirect(){return this.persistence._set(this.fullPersistenceKey,this.persistence.type)}async setPersistence(e){if(this.persistence===e)return;const t=await this.getCurrentUser();if(await this.removeCurrentUser(),this.persistence=e,t)return this.setCurrentUser(t)}delete(){this.persistence._removeListener(this.fullUserKey,this.boundEventHandler)}static async create(e,t,r="authUser"){if(!t.length)return new Dn(ht(sh),e,r);const i=(await Promise.all(t.map(async h=>{if(await h._isAvailable())return h}))).filter(h=>h);let s=i[0]||ht(sh);const a=Di(r,e.config.apiKey,e.name);let c=null;for(const h of t)try{const f=await h._get(a);if(f){let p;if(typeof f=="string"){const g=await Xi(e,{idToken:f}).catch(()=>{});if(!g)break;p=await ze._fromGetAccountInfoResponse(e,g,f)}else p=ze._fromJSON(e,f);h!==s&&(c=p),s=h;break}}catch{}const u=i.filter(h=>h._shouldAllowMigration);return!s._shouldAllowMigration||!u.length?new Dn(s,e,r):(s=u[0],c&&await s._set(a,c.toJSON()),await Promise.all(t.map(async h=>{if(h!==s)try{await h._remove(a)}catch{}})),new Dn(s,e,r))}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function oh(n){const e=n.toLowerCase();if(e.includes("opera/")||e.includes("opr/")||e.includes("opios/"))return"Opera";if(Tf(e))return"IEMobile";if(e.includes("msie")||e.includes("trident/"))return"IE";if(e.includes("edge/"))return"Edge";if(yf(e))return"Firefox";if(e.includes("silk/"))return"Silk";if(Af(e))return"Blackberry";if(bf(e))return"Webos";if(Ef(e))return"Safari";if((e.includes("chrome/")||If(e))&&!e.includes("edge/"))return"Chrome";if(wf(e))return"Android";{const t=/([a-zA-Z\d\.]+)\/[a-zA-Z\d\.]*$/,r=n.match(t);if((r==null?void 0:r.length)===2)return r[1]}return"Other"}function yf(n=Ce()){return/firefox\//i.test(n)}function Ef(n=Ce()){const e=n.toLowerCase();return e.includes("safari/")&&!e.includes("chrome/")&&!e.includes("crios/")&&!e.includes("android")}function If(n=Ce()){return/crios\//i.test(n)}function Tf(n=Ce()){return/iemobile/i.test(n)}function wf(n=Ce()){return/android/i.test(n)}function Af(n=Ce()){return/blackberry/i.test(n)}function bf(n=Ce()){return/webos/i.test(n)}function Ca(n=Ce()){return/iphone|ipad|ipod/i.test(n)||/macintosh/i.test(n)&&/mobile/i.test(n)}function aI(n=Ce()){var e;return Ca(n)&&!!((e=window.navigator)!=null&&e.standalone)}function cI(){return by()&&document.documentMode===10}function vf(n=Ce()){return Ca(n)||wf(n)||bf(n)||Af(n)||/windows phone/i.test(n)||Tf(n)}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function Sf(n,e=[]){let t;switch(n){case"Browser":t=oh(Ce());break;case"Worker":t=`${oh(Ce())}-${n}`;break;default:t=n}const r=e.length?e.join(","):"FirebaseCore-web";return`${t}/JsCore/${Kn}/${r}`}/**
 * @license
 * Copyright 2022 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class lI{constructor(e){this.auth=e,this.queue=[]}pushCallback(e,t){const r=s=>new Promise((a,c)=>{try{const u=e(s);a(u)}catch(u){c(u)}});r.onAbort=t,this.queue.push(r);const i=this.queue.length-1;return()=>{this.queue[i]=()=>Promise.resolve()}}async runMiddleware(e){if(this.auth.currentUser===e)return;const t=[];try{for(const r of this.queue)await r(e),r.onAbort&&t.push(r.onAbort)}catch(r){t.reverse();for(const i of t)try{i()}catch{}throw this.auth._errorFactory.create("login-blocked",{originalMessage:r==null?void 0:r.message})}}}/**
 * @license
 * Copyright 2023 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */async function uI(n,e={}){return Wn(n,"GET","/v2/passwordPolicy",Ts(n,e))}/**
 * @license
 * Copyright 2023 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const hI=6;class dI{constructor(e){var r;const t=e.customStrengthOptions;this.customStrengthOptions={},this.customStrengthOptions.minPasswordLength=t.minPasswordLength??hI,t.maxPasswordLength&&(this.customStrengthOptions.maxPasswordLength=t.maxPasswordLength),t.containsLowercaseCharacter!==void 0&&(this.customStrengthOptions.containsLowercaseLetter=t.containsLowercaseCharacter),t.containsUppercaseCharacter!==void 0&&(this.customStrengthOptions.containsUppercaseLetter=t.containsUppercaseCharacter),t.containsNumericCharacter!==void 0&&(this.customStrengthOptions.containsNumericCharacter=t.containsNumericCharacter),t.containsNonAlphanumericCharacter!==void 0&&(this.customStrengthOptions.containsNonAlphanumericCharacter=t.containsNonAlphanumericCharacter),this.enforcementState=e.enforcementState,this.enforcementState==="ENFORCEMENT_STATE_UNSPECIFIED"&&(this.enforcementState="OFF"),this.allowedNonAlphanumericCharacters=((r=e.allowedNonAlphanumericCharacters)==null?void 0:r.join(""))??"",this.forceUpgradeOnSignin=e.forceUpgradeOnSignin??!1,this.schemaVersion=e.schemaVersion}validatePassword(e){const t={isValid:!0,passwordPolicy:this};return this.validatePasswordLengthOptions(e,t),this.validatePasswordCharacterOptions(e,t),t.isValid&&(t.isValid=t.meetsMinPasswordLength??!0),t.isValid&&(t.isValid=t.meetsMaxPasswordLength??!0),t.isValid&&(t.isValid=t.containsLowercaseLetter??!0),t.isValid&&(t.isValid=t.containsUppercaseLetter??!0),t.isValid&&(t.isValid=t.containsNumericCharacter??!0),t.isValid&&(t.isValid=t.containsNonAlphanumericCharacter??!0),t}validatePasswordLengthOptions(e,t){const r=this.customStrengthOptions.minPasswordLength,i=this.customStrengthOptions.maxPasswordLength;r&&(t.meetsMinPasswordLength=e.length>=r),i&&(t.meetsMaxPasswordLength=e.length<=i)}validatePasswordCharacterOptions(e,t){this.updatePasswordCharacterOptionsStatuses(t,!1,!1,!1,!1);let r;for(let i=0;i<e.length;i++)r=e.charAt(i),this.updatePasswordCharacterOptionsStatuses(t,r>="a"&&r<="z",r>="A"&&r<="Z",r>="0"&&r<="9",this.allowedNonAlphanumericCharacters.includes(r))}updatePasswordCharacterOptionsStatuses(e,t,r,i,s){this.customStrengthOptions.containsLowercaseLetter&&(e.containsLowercaseLetter||(e.containsLowercaseLetter=t)),this.customStrengthOptions.containsUppercaseLetter&&(e.containsUppercaseLetter||(e.containsUppercaseLetter=r)),this.customStrengthOptions.containsNumericCharacter&&(e.containsNumericCharacter||(e.containsNumericCharacter=i)),this.customStrengthOptions.containsNonAlphanumericCharacter&&(e.containsNonAlphanumericCharacter||(e.containsNonAlphanumericCharacter=s))}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class fI{constructor(e,t,r,i){this.app=e,this.heartbeatServiceProvider=t,this.appCheckServiceProvider=r,this.config=i,this.currentUser=null,this.emulatorConfig=null,this.operations=Promise.resolve(),this.authStateSubscription=new ah(this),this.idTokenSubscription=new ah(this),this.beforeStateQueue=new lI(this),this.redirectUser=null,this.isProactiveRefreshEnabled=!1,this.EXPECTED_PASSWORD_POLICY_SCHEMA_VERSION=1,this._canInitEmulator=!0,this._isInitialized=!1,this._deleted=!1,this._initializationPromise=null,this._popupRedirectResolver=null,this._errorFactory=hf,this._agentRecaptchaConfig=null,this._tenantRecaptchaConfigs={},this._projectPasswordPolicy=null,this._tenantPasswordPolicies={},this._resolvePersistenceManagerAvailable=void 0,this.lastNotifiedUid=void 0,this.languageCode=null,this.tenantId=null,this.settings={appVerificationDisabledForTesting:!1},this.frameworks=[],this.name=e.name,this.clientVersion=i.sdkClientVersion,this._persistenceManagerAvailable=new Promise(s=>this._resolvePersistenceManagerAvailable=s)}_initializeWithPersistence(e,t){return t&&(this._popupRedirectResolver=ht(t)),this._initializationPromise=this.queue(async()=>{var r,i,s;if(!this._deleted&&(this.persistenceManager=await Dn.create(this,e),(r=this._resolvePersistenceManagerAvailable)==null||r.call(this),!this._deleted)){if((i=this._popupRedirectResolver)!=null&&i._shouldInitProactively)try{await this._popupRedirectResolver._initialize(this)}catch{}await this.initializeCurrentUser(t),this.lastNotifiedUid=((s=this.currentUser)==null?void 0:s.uid)||null,!this._deleted&&(this._isInitialized=!0)}}),this._initializationPromise}async _onStorageEvent(){if(this._deleted)return;const e=await this.assertedPersistence.getCurrentUser();if(!(!this.currentUser&&!e)){if(this.currentUser&&e&&this.currentUser.uid===e.uid){this._currentUser._assign(e),await this.currentUser.getIdToken();return}await this._updateCurrentUser(e,!0)}}async initializeCurrentUserFromIdToken(e){try{const t=await Xi(this,{idToken:e}),r=await ze._fromGetAccountInfoResponse(this,t,e);await this.directlySetCurrentUser(r)}catch(t){console.warn("FirebaseServerApp could not login user with provided authIdToken: ",t),await this.directlySetCurrentUser(null)}}async initializeCurrentUser(e){var s;if(qe(this.app)){const a=this.app.settings.authIdToken;return a?new Promise(c=>{setTimeout(()=>this.initializeCurrentUserFromIdToken(a).then(c,c))}):this.directlySetCurrentUser(null)}const t=await this.assertedPersistence.getCurrentUser();let r=t,i=!1;if(e&&this.config.authDomain){await this.getOrInitRedirectPersistenceManager();const a=(s=this.redirectUser)==null?void 0:s._redirectEventId,c=r==null?void 0:r._redirectEventId,u=await this.tryRedirectSignIn(e);(!a||a===c)&&(u!=null&&u.user)&&(r=u.user,i=!0)}if(!r)return this.directlySetCurrentUser(null);if(!r._redirectEventId){if(i)try{await this.beforeStateQueue.runMiddleware(r)}catch(a){r=t,this._popupRedirectResolver._overrideRedirectResult(this,()=>Promise.reject(a))}return r?this.reloadAndSetCurrentUserOrClear(r):this.directlySetCurrentUser(null)}return H(this._popupRedirectResolver,this,"argument-error"),await this.getOrInitRedirectPersistenceManager(),this.redirectUser&&this.redirectUser._redirectEventId===r._redirectEventId?this.directlySetCurrentUser(r):this.reloadAndSetCurrentUserOrClear(r)}async tryRedirectSignIn(e){let t=null;try{t=await this._popupRedirectResolver._completeRedirectFn(this,e,!0)}catch{await this._setRedirectUser(null)}return t}async reloadAndSetCurrentUserOrClear(e){try{await Zi(e)}catch(t){if((t==null?void 0:t.code)!=="auth/network-request-failed")return this.directlySetCurrentUser(null)}return this.directlySetCurrentUser(e)}useDeviceLanguage(){this.languageCode=WE()}async _delete(){this._deleted=!0}async updateCurrentUser(e){if(qe(this.app))return Promise.reject(Ut(this));const t=e?de(e):null;return t&&H(t.auth.config.apiKey===this.config.apiKey,this,"invalid-user-token"),this._updateCurrentUser(t&&t._clone(this))}async _updateCurrentUser(e,t=!1){if(!this._deleted)return e&&H(this.tenantId===e.tenantId,this,"tenant-id-mismatch"),t||await this.beforeStateQueue.runMiddleware(e),this.queue(async()=>{await this.directlySetCurrentUser(e),this.notifyAuthListeners()})}async signOut(){return qe(this.app)?Promise.reject(Ut(this)):(await this.beforeStateQueue.runMiddleware(null),(this.redirectPersistenceManager||this._popupRedirectResolver)&&await this._setRedirectUser(null),this._updateCurrentUser(null,!0))}setPersistence(e){return qe(this.app)?Promise.reject(Ut(this)):this.queue(async()=>{await this.assertedPersistence.setPersistence(ht(e))})}_getRecaptchaConfig(){return this.tenantId==null?this._agentRecaptchaConfig:this._tenantRecaptchaConfigs[this.tenantId]}async validatePassword(e){this._getPasswordPolicyInternal()||await this._updatePasswordPolicy();const t=this._getPasswordPolicyInternal();return t.schemaVersion!==this.EXPECTED_PASSWORD_POLICY_SCHEMA_VERSION?Promise.reject(this._errorFactory.create("unsupported-password-policy-schema-version",{})):t.validatePassword(e)}_getPasswordPolicyInternal(){return this.tenantId===null?this._projectPasswordPolicy:this._tenantPasswordPolicies[this.tenantId]}async _updatePasswordPolicy(){const e=await uI(this),t=new dI(e);this.tenantId===null?this._projectPasswordPolicy=t:this._tenantPasswordPolicies[this.tenantId]=t}_getPersistenceType(){return this.assertedPersistence.persistence.type}_getPersistence(){return this.assertedPersistence.persistence}_updateErrorMap(e){this._errorFactory=new Br("auth","Firebase",e())}onAuthStateChanged(e,t,r){return this.registerStateListener(this.authStateSubscription,e,t,r)}beforeAuthStateChanged(e,t){return this.beforeStateQueue.pushCallback(e,t)}onIdTokenChanged(e,t,r){return this.registerStateListener(this.idTokenSubscription,e,t,r)}authStateReady(){return new Promise((e,t)=>{if(this.currentUser)e();else{const r=this.onAuthStateChanged(()=>{r(),e()},t)}})}async revokeAccessToken(e){if(this.currentUser){const t=await this.currentUser.getIdToken(),r={providerId:"apple.com",tokenType:"ACCESS_TOKEN",token:e,idToken:t};this.tenantId!=null&&(r.tenantId=this.tenantId),await oI(this,r)}}toJSON(){var e;return{apiKey:this.config.apiKey,authDomain:this.config.authDomain,appName:this.name,currentUser:(e=this._currentUser)==null?void 0:e.toJSON()}}async _setRedirectUser(e,t){const r=await this.getOrInitRedirectPersistenceManager(t);return e===null?r.removeCurrentUser():r.setCurrentUser(e)}async getOrInitRedirectPersistenceManager(e){if(!this.redirectPersistenceManager){const t=e&&ht(e)||this._popupRedirectResolver;H(t,this,"argument-error"),this.redirectPersistenceManager=await Dn.create(this,[ht(t._redirectPersistence)],"redirectUser"),this.redirectUser=await this.redirectPersistenceManager.getCurrentUser()}return this.redirectPersistenceManager}async _redirectUserForId(e){var t,r;return this._isInitialized&&await this.queue(async()=>{}),((t=this._currentUser)==null?void 0:t._redirectEventId)===e?this._currentUser:((r=this.redirectUser)==null?void 0:r._redirectEventId)===e?this.redirectUser:null}async _persistUserIfCurrent(e){if(e===this.currentUser)return this.queue(async()=>this.directlySetCurrentUser(e))}_notifyListenersIfCurrent(e){e===this.currentUser&&this.notifyAuthListeners()}_key(){return`${this.config.authDomain}:${this.config.apiKey}:${this.name}`}_startProactiveRefresh(){this.isProactiveRefreshEnabled=!0,this.currentUser&&this._currentUser._startProactiveRefresh()}_stopProactiveRefresh(){this.isProactiveRefreshEnabled=!1,this.currentUser&&this._currentUser._stopProactiveRefresh()}get _currentUser(){return this.currentUser}notifyAuthListeners(){var t;if(!this._isInitialized)return;this.idTokenSubscription.next(this.currentUser);const e=((t=this.currentUser)==null?void 0:t.uid)??null;this.lastNotifiedUid!==e&&(this.lastNotifiedUid=e,this.authStateSubscription.next(this.currentUser))}registerStateListener(e,t,r,i){if(this._deleted)return()=>{};const s=typeof t=="function"?t:t.next.bind(t);let a=!1;const c=this._isInitialized?Promise.resolve():this._initializationPromise;if(H(c,this,"internal-error"),c.then(()=>{a||s(this.currentUser)}),typeof t=="function"){const u=e.addObserver(t,r,i);return()=>{a=!0,u()}}else{const u=e.addObserver(t);return()=>{a=!0,u()}}}async directlySetCurrentUser(e){this.currentUser&&this.currentUser!==e&&this._currentUser._stopProactiveRefresh(),e&&this.isProactiveRefreshEnabled&&e._startProactiveRefresh(),this.currentUser=e,e?await this.assertedPersistence.setCurrentUser(e):await this.assertedPersistence.removeCurrentUser()}queue(e){return this.operations=this.operations.then(e,e),this.operations}get assertedPersistence(){return H(this.persistenceManager,this,"internal-error"),this.persistenceManager}_logFramework(e){!e||this.frameworks.includes(e)||(this.frameworks.push(e),this.frameworks.sort(),this.clientVersion=Sf(this.config.clientPlatform,this._getFrameworks()))}_getFrameworks(){return this.frameworks}async _getAdditionalHeaders(){var i;const e={"X-Client-Version":this.clientVersion};this.app.options.appId&&(e["X-Firebase-gmpid"]=this.app.options.appId);const t=await((i=this.heartbeatServiceProvider.getImmediate({optional:!0}))==null?void 0:i.getHeartbeatsHeader());t&&(e["X-Firebase-Client"]=t);const r=await this._getAppCheckToken();return r&&(e["X-Firebase-AppCheck"]=r),e}async _getAppCheckToken(){var t;if(qe(this.app)&&this.app.settings.appCheckToken)return this.app.settings.appCheckToken;const e=await((t=this.appCheckServiceProvider.getImmediate({optional:!0}))==null?void 0:t.getToken());return e!=null&&e.error&&$E(`Error while retrieving App Check token: ${e.error}`),e==null?void 0:e.token}}function qr(n){return de(n)}class ah{constructor(e){this.auth=e,this.observer=null,this.addObserver=Oy(t=>this.observer=t)}get next(){return H(this.observer,this.auth,"internal-error"),this.observer.next.bind(this.observer)}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */let ka={async loadJS(){throw new Error("Unable to load external scripts")},recaptchaV2Script:"",recaptchaEnterpriseScript:"",gapiScript:""};function pI(n){ka=n}function mI(n){return ka.loadJS(n)}function gI(){return ka.gapiScript}function _I(n){return`__${n}${Math.floor(Math.random()*1e6)}`}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function yI(n,e){const t=Aa(n,"auth");if(t.isInitialized()){const i=t.getImmediate(),s=t.getOptions();if(cn(s,e??{}))return i;st(i,"already-initialized")}return t.initialize({options:e})}function EI(n,e){const t=(e==null?void 0:e.persistence)||[],r=(Array.isArray(t)?t:[t]).map(ht);e!=null&&e.errorMap&&n._updateErrorMap(e.errorMap),n._initializeWithPersistence(r,e==null?void 0:e.popupRedirectResolver)}function II(n,e,t){const r=qr(n);H(/^https?:\/\//.test(e),r,"invalid-emulator-scheme");const i=!1,s=Rf(e),{host:a,port:c}=TI(e),u=c===null?"":`:${c}`,h={url:`${s}//${a}${u}/`},f=Object.freeze({host:a,port:c,protocol:s.replace(":",""),options:Object.freeze({disableWarnings:i})});if(!r._canInitEmulator){H(r.config.emulator&&r.emulatorConfig,r,"emulator-config-failed"),H(cn(h,r.config.emulator)&&cn(f,r.emulatorConfig),r,"emulator-config-failed");return}r.config.emulator=h,r.emulatorConfig=f,r.settings.appVerificationDisabledForTesting=!0,zn(a)?(tf(`${s}//${a}${u}`),nf("Auth",!0)):wI()}function Rf(n){const e=n.indexOf(":");return e<0?"":n.substr(0,e+1)}function TI(n){const e=Rf(n),t=/(\/\/)?([^?#/]+)/.exec(n.substr(e.length));if(!t)return{host:"",port:null};const r=t[2].split("@").pop()||"",i=/^(\[[^\]]+\])(:|$)/.exec(r);if(i){const s=i[1];return{host:s,port:ch(r.substr(s.length+1))}}else{const[s,a]=r.split(":");return{host:s,port:ch(a)}}}function ch(n){if(!n)return null;const e=Number(n);return isNaN(e)?null:e}function wI(){function n(){const e=document.createElement("p"),t=e.style;e.innerText="Running in emulator mode. Do not use with production credentials.",t.position="fixed",t.width="100%",t.backgroundColor="#ffffff",t.border=".1em solid #000000",t.color="#b50000",t.bottom="0px",t.left="0px",t.margin="0px",t.zIndex="10000",t.textAlign="center",e.classList.add("firebase-emulator-warning"),document.body.appendChild(e)}typeof console<"u"&&typeof console.info=="function"&&console.info("WARNING: You are using the Auth Emulator, which is intended for local testing only.  Do not use with production credentials."),typeof window<"u"&&typeof document<"u"&&(document.readyState==="loading"?window.addEventListener("DOMContentLoaded",n):n())}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Pf{constructor(e,t){this.providerId=e,this.signInMethod=t}toJSON(){return ut("not implemented")}_getIdTokenResponse(e){return ut("not implemented")}_linkToIdToken(e,t){return ut("not implemented")}_getReauthenticationResolver(e){return ut("not implemented")}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */async function Ln(n,e){return pf(n,"POST","/v1/accounts:signInWithIdp",Ts(n,e))}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const AI="http://localhost";class un extends Pf{constructor(){super(...arguments),this.pendingToken=null}static _fromParams(e){const t=new un(e.providerId,e.signInMethod);return e.idToken||e.accessToken?(e.idToken&&(t.idToken=e.idToken),e.accessToken&&(t.accessToken=e.accessToken),e.nonce&&!e.pendingToken&&(t.nonce=e.nonce),e.pendingToken&&(t.pendingToken=e.pendingToken)):e.oauthToken&&e.oauthTokenSecret?(t.accessToken=e.oauthToken,t.secret=e.oauthTokenSecret):st("argument-error"),t}toJSON(){return{idToken:this.idToken,accessToken:this.accessToken,secret:this.secret,nonce:this.nonce,pendingToken:this.pendingToken,providerId:this.providerId,signInMethod:this.signInMethod}}static fromJSON(e){const t=typeof e=="string"?JSON.parse(e):e,{providerId:r,signInMethod:i,...s}=t;if(!r||!i)return null;const a=new un(r,i);return a.idToken=s.idToken||void 0,a.accessToken=s.accessToken||void 0,a.secret=s.secret,a.nonce=s.nonce,a.pendingToken=s.pendingToken||null,a}_getIdTokenResponse(e){const t=this.buildRequest();return Ln(e,t)}_linkToIdToken(e,t){const r=this.buildRequest();return r.idToken=t,Ln(e,r)}_getReauthenticationResolver(e){const t=this.buildRequest();return t.autoCreate=!1,Ln(e,t)}buildRequest(){const e={requestUri:AI,returnSecureToken:!0};if(this.pendingToken)e.pendingToken=this.pendingToken;else{const t={};this.idToken&&(t.id_token=this.idToken),this.accessToken&&(t.access_token=this.accessToken),this.secret&&(t.oauth_token_secret=this.secret),t.providerId=this.providerId,this.nonce&&!this.pendingToken&&(t.nonce=this.nonce),e.postBody=jr(t)}return e}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Na{constructor(e){this.providerId=e,this.defaultLanguageCode=null,this.customParameters={}}setDefaultLanguage(e){this.defaultLanguageCode=e}setCustomParameters(e){return this.customParameters=e,this}getCustomParameters(){return this.customParameters}}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class $r extends Na{constructor(){super(...arguments),this.scopes=[]}addScope(e){return this.scopes.includes(e)||this.scopes.push(e),this}getScopes(){return[...this.scopes]}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Rt extends $r{constructor(){super("facebook.com")}static credential(e){return un._fromParams({providerId:Rt.PROVIDER_ID,signInMethod:Rt.FACEBOOK_SIGN_IN_METHOD,accessToken:e})}static credentialFromResult(e){return Rt.credentialFromTaggedObject(e)}static credentialFromError(e){return Rt.credentialFromTaggedObject(e.customData||{})}static credentialFromTaggedObject({_tokenResponse:e}){if(!e||!("oauthAccessToken"in e)||!e.oauthAccessToken)return null;try{return Rt.credential(e.oauthAccessToken)}catch{return null}}}Rt.FACEBOOK_SIGN_IN_METHOD="facebook.com";Rt.PROVIDER_ID="facebook.com";/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class ct extends $r{constructor(){super("google.com"),this.addScope("profile")}static credential(e,t){return un._fromParams({providerId:ct.PROVIDER_ID,signInMethod:ct.GOOGLE_SIGN_IN_METHOD,idToken:e,accessToken:t})}static credentialFromResult(e){return ct.credentialFromTaggedObject(e)}static credentialFromError(e){return ct.credentialFromTaggedObject(e.customData||{})}static credentialFromTaggedObject({_tokenResponse:e}){if(!e)return null;const{oauthIdToken:t,oauthAccessToken:r}=e;if(!t&&!r)return null;try{return ct.credential(t,r)}catch{return null}}}ct.GOOGLE_SIGN_IN_METHOD="google.com";ct.PROVIDER_ID="google.com";/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Pt extends $r{constructor(){super("github.com")}static credential(e){return un._fromParams({providerId:Pt.PROVIDER_ID,signInMethod:Pt.GITHUB_SIGN_IN_METHOD,accessToken:e})}static credentialFromResult(e){return Pt.credentialFromTaggedObject(e)}static credentialFromError(e){return Pt.credentialFromTaggedObject(e.customData||{})}static credentialFromTaggedObject({_tokenResponse:e}){if(!e||!("oauthAccessToken"in e)||!e.oauthAccessToken)return null;try{return Pt.credential(e.oauthAccessToken)}catch{return null}}}Pt.GITHUB_SIGN_IN_METHOD="github.com";Pt.PROVIDER_ID="github.com";/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Ct extends $r{constructor(){super("twitter.com")}static credential(e,t){return un._fromParams({providerId:Ct.PROVIDER_ID,signInMethod:Ct.TWITTER_SIGN_IN_METHOD,oauthToken:e,oauthTokenSecret:t})}static credentialFromResult(e){return Ct.credentialFromTaggedObject(e)}static credentialFromError(e){return Ct.credentialFromTaggedObject(e.customData||{})}static credentialFromTaggedObject({_tokenResponse:e}){if(!e)return null;const{oauthAccessToken:t,oauthTokenSecret:r}=e;if(!t||!r)return null;try{return Ct.credential(t,r)}catch{return null}}}Ct.TWITTER_SIGN_IN_METHOD="twitter.com";Ct.PROVIDER_ID="twitter.com";/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class hn{constructor(e){this.user=e.user,this.providerId=e.providerId,this._tokenResponse=e._tokenResponse,this.operationType=e.operationType}static async _fromIdTokenResponse(e,t,r,i=!1){const s=await ze._fromIdTokenResponse(e,r,i),a=lh(r);return new hn({user:s,providerId:a,_tokenResponse:r,operationType:t})}static async _forOperation(e,t,r){await e._updateTokensIfNecessary(r,!0);const i=lh(r);return new hn({user:e,providerId:i,_tokenResponse:r,operationType:t})}}function lh(n){return n.providerId?n.providerId:"phoneNumber"in n?"phone":null}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class es extends Et{constructor(e,t,r,i){super(t.code,t.message),this.operationType=r,this.user=i,Object.setPrototypeOf(this,es.prototype),this.customData={appName:e.name,tenantId:e.tenantId??void 0,_serverResponse:t.customData._serverResponse,operationType:r}}static _fromErrorAndOperation(e,t,r,i){return new es(e,t,r,i)}}function Cf(n,e,t,r){return(e==="reauthenticate"?t._getReauthenticationResolver(n):t._getIdTokenResponse(n)).catch(s=>{throw s.code==="auth/multi-factor-auth-required"?es._fromErrorAndOperation(n,s,e,r):s})}async function bI(n,e,t=!1){const r=await Dr(n,e._linkToIdToken(n.auth,await n.getIdToken()),t);return hn._forOperation(n,"link",r)}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */async function vI(n,e,t=!1){const{auth:r}=n;if(qe(r.app))return Promise.reject(Ut(r));const i="reauthenticate";try{const s=await Dr(n,Cf(r,i,e,n),t);H(s.idToken,r,"internal-error");const a=Pa(s.idToken);H(a,r,"internal-error");const{sub:c}=a;return H(n.uid===c,r,"user-mismatch"),hn._forOperation(n,i,s)}catch(s){throw(s==null?void 0:s.code)==="auth/user-not-found"&&st(r,"user-mismatch"),s}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */async function SI(n,e,t=!1){if(qe(n.app))return Promise.reject(Ut(n));const r="signIn",i=await Cf(n,r,e),s=await hn._fromIdTokenResponse(n,r,i);return t||await n._updateCurrentUser(s.user),s}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */async function RI(n,e){return pf(n,"POST","/v1/accounts:signInWithCustomToken",Ts(n,e))}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */async function Mv(n,e){if(qe(n.app))return Promise.reject(Ut(n));const t=qr(n),r=await RI(t,{token:e,returnSecureToken:!0}),i=await hn._fromIdTokenResponse(t,"signIn",r);return await t._updateCurrentUser(i.user),i}function PI(n,e,t,r){return de(n).onIdTokenChanged(e,t,r)}function CI(n,e,t){return de(n).beforeAuthStateChanged(e,t)}function Uv(n,e,t,r){return de(n).onAuthStateChanged(e,t,r)}function xv(n){return de(n).signOut()}const ts="__sak";/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class kf{constructor(e,t){this.storageRetriever=e,this.type=t}_isAvailable(){try{return this.storage?(this.storage.setItem(ts,"1"),this.storage.removeItem(ts),Promise.resolve(!0)):Promise.resolve(!1)}catch{return Promise.resolve(!1)}}_set(e,t){return this.storage.setItem(e,JSON.stringify(t)),Promise.resolve()}_get(e){const t=this.storage.getItem(e);return Promise.resolve(t?JSON.parse(t):null)}_remove(e){return this.storage.removeItem(e),Promise.resolve()}get storage(){return this.storageRetriever()}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const kI=1e3,NI=10;class Nf extends kf{constructor(){super(()=>window.localStorage,"LOCAL"),this.boundEventHandler=(e,t)=>this.onStorageEvent(e,t),this.listeners={},this.localCache={},this.pollTimer=null,this.fallbackToPolling=vf(),this._shouldAllowMigration=!0}forAllChangedKeys(e){for(const t of Object.keys(this.listeners)){const r=this.storage.getItem(t),i=this.localCache[t];r!==i&&e(t,i,r)}}onStorageEvent(e,t=!1){if(!e.key){this.forAllChangedKeys((a,c,u)=>{this.notifyListeners(a,u)});return}const r=e.key;t?this.detachListener():this.stopPolling();const i=()=>{const a=this.storage.getItem(r);!t&&this.localCache[r]===a||this.notifyListeners(r,a)},s=this.storage.getItem(r);cI()&&s!==e.newValue&&e.newValue!==e.oldValue?setTimeout(i,NI):i()}notifyListeners(e,t){this.localCache[e]=t;const r=this.listeners[e];if(r)for(const i of Array.from(r))i(t&&JSON.parse(t))}startPolling(){this.stopPolling(),this.pollTimer=setInterval(()=>{this.forAllChangedKeys((e,t,r)=>{this.onStorageEvent(new StorageEvent("storage",{key:e,oldValue:t,newValue:r}),!0)})},kI)}stopPolling(){this.pollTimer&&(clearInterval(this.pollTimer),this.pollTimer=null)}attachListener(){window.addEventListener("storage",this.boundEventHandler)}detachListener(){window.removeEventListener("storage",this.boundEventHandler)}_addListener(e,t){Object.keys(this.listeners).length===0&&(this.fallbackToPolling?this.startPolling():this.attachListener()),this.listeners[e]||(this.listeners[e]=new Set,this.localCache[e]=this.storage.getItem(e)),this.listeners[e].add(t)}_removeListener(e,t){this.listeners[e]&&(this.listeners[e].delete(t),this.listeners[e].size===0&&delete this.listeners[e]),Object.keys(this.listeners).length===0&&(this.detachListener(),this.stopPolling())}async _set(e,t){await super._set(e,t),this.localCache[e]=JSON.stringify(t)}async _get(e){const t=await super._get(e);return this.localCache[e]=JSON.stringify(t),t}async _remove(e){await super._remove(e),delete this.localCache[e]}}Nf.type="LOCAL";const OI=Nf;/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Of extends kf{constructor(){super(()=>window.sessionStorage,"SESSION")}_addListener(e,t){}_removeListener(e,t){}}Of.type="SESSION";const Df=Of;/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function DI(n){return Promise.all(n.map(async e=>{try{return{fulfilled:!0,value:await e}}catch(t){return{fulfilled:!1,reason:t}}}))}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class ws{constructor(e){this.eventTarget=e,this.handlersMap={},this.boundEventHandler=this.handleEvent.bind(this)}static _getInstance(e){const t=this.receivers.find(i=>i.isListeningto(e));if(t)return t;const r=new ws(e);return this.receivers.push(r),r}isListeningto(e){return this.eventTarget===e}async handleEvent(e){const t=e,{eventId:r,eventType:i,data:s}=t.data,a=this.handlersMap[i];if(!(a!=null&&a.size))return;t.ports[0].postMessage({status:"ack",eventId:r,eventType:i});const c=Array.from(a).map(async h=>h(t.origin,s)),u=await DI(c);t.ports[0].postMessage({status:"done",eventId:r,eventType:i,response:u})}_subscribe(e,t){Object.keys(this.handlersMap).length===0&&this.eventTarget.addEventListener("message",this.boundEventHandler),this.handlersMap[e]||(this.handlersMap[e]=new Set),this.handlersMap[e].add(t)}_unsubscribe(e,t){this.handlersMap[e]&&t&&this.handlersMap[e].delete(t),(!t||this.handlersMap[e].size===0)&&delete this.handlersMap[e],Object.keys(this.handlersMap).length===0&&this.eventTarget.removeEventListener("message",this.boundEventHandler)}}ws.receivers=[];/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function Oa(n="",e=10){let t="";for(let r=0;r<e;r++)t+=Math.floor(Math.random()*10);return n+t}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class LI{constructor(e){this.target=e,this.handlers=new Set}removeMessageHandler(e){e.messageChannel&&(e.messageChannel.port1.removeEventListener("message",e.onMessage),e.messageChannel.port1.close()),this.handlers.delete(e)}async _send(e,t,r=50){const i=typeof MessageChannel<"u"?new MessageChannel:null;if(!i)throw new Error("connection_unavailable");let s,a;return new Promise((c,u)=>{const h=Oa("",20);i.port1.start();const f=setTimeout(()=>{u(new Error("unsupported_event"))},r);a={messageChannel:i,onMessage(p){const g=p;if(g.data.eventId===h)switch(g.data.status){case"ack":clearTimeout(f),s=setTimeout(()=>{u(new Error("timeout"))},3e3);break;case"done":clearTimeout(s),c(g.data.response);break;default:clearTimeout(f),clearTimeout(s),u(new Error("invalid_response"));break}}},this.handlers.add(a),i.port1.addEventListener("message",a.onMessage),this.target.postMessage({eventType:e,eventId:h,data:t},[i.port2])}).finally(()=>{a&&this.removeMessageHandler(a)})}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function et(){return window}function VI(n){et().location.href=n}/**
 * @license
 * Copyright 2020 Google LLC.
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function Lf(){return typeof et().WorkerGlobalScope<"u"&&typeof et().importScripts=="function"}async function MI(){if(!(navigator!=null&&navigator.serviceWorker))return null;try{return(await navigator.serviceWorker.ready).active}catch{return null}}function UI(){var n;return((n=navigator==null?void 0:navigator.serviceWorker)==null?void 0:n.controller)||null}function xI(){return Lf()?self:null}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const Vf="firebaseLocalStorageDb",FI=1,ns="firebaseLocalStorage",Mf="fbase_key";class Hr{constructor(e){this.request=e}toPromise(){return new Promise((e,t)=>{this.request.addEventListener("success",()=>{e(this.request.result)}),this.request.addEventListener("error",()=>{t(this.request.error)})})}}function As(n,e){return n.transaction([ns],e?"readwrite":"readonly").objectStore(ns)}function BI(){const n=indexedDB.deleteDatabase(Vf);return new Hr(n).toPromise()}function zo(){const n=indexedDB.open(Vf,FI);return new Promise((e,t)=>{n.addEventListener("error",()=>{t(n.error)}),n.addEventListener("upgradeneeded",()=>{const r=n.result;try{r.createObjectStore(ns,{keyPath:Mf})}catch(i){t(i)}}),n.addEventListener("success",async()=>{const r=n.result;r.objectStoreNames.contains(ns)?e(r):(r.close(),await BI(),e(await zo()))})})}async function uh(n,e,t){const r=As(n,!0).put({[Mf]:e,value:t});return new Hr(r).toPromise()}async function jI(n,e){const t=As(n,!1).get(e),r=await new Hr(t).toPromise();return r===void 0?null:r.value}function hh(n,e){const t=As(n,!0).delete(e);return new Hr(t).toPromise()}const GI=800,qI=3;class Uf{constructor(){this.type="LOCAL",this._shouldAllowMigration=!0,this.listeners={},this.localCache={},this.pollTimer=null,this.pendingWrites=0,this.receiver=null,this.sender=null,this.serviceWorkerReceiverAvailable=!1,this.activeServiceWorker=null,this._workerInitializationPromise=this.initializeServiceWorkerMessaging().then(()=>{},()=>{})}async _openDb(){return this.db?this.db:(this.db=await zo(),this.db)}async _withRetries(e){let t=0;for(;;)try{const r=await this._openDb();return await e(r)}catch(r){if(t++>qI)throw r;this.db&&(this.db.close(),this.db=void 0)}}async initializeServiceWorkerMessaging(){return Lf()?this.initializeReceiver():this.initializeSender()}async initializeReceiver(){this.receiver=ws._getInstance(xI()),this.receiver._subscribe("keyChanged",async(e,t)=>({keyProcessed:(await this._poll()).includes(t.key)})),this.receiver._subscribe("ping",async(e,t)=>["keyChanged"])}async initializeSender(){var t,r;if(this.activeServiceWorker=await MI(),!this.activeServiceWorker)return;this.sender=new LI(this.activeServiceWorker);const e=await this.sender._send("ping",{},800);e&&(t=e[0])!=null&&t.fulfilled&&(r=e[0])!=null&&r.value.includes("keyChanged")&&(this.serviceWorkerReceiverAvailable=!0)}async notifyServiceWorker(e){if(!(!this.sender||!this.activeServiceWorker||UI()!==this.activeServiceWorker))try{await this.sender._send("keyChanged",{key:e},this.serviceWorkerReceiverAvailable?800:50)}catch{}}async _isAvailable(){try{if(!indexedDB)return!1;const e=await zo();return await uh(e,ts,"1"),await hh(e,ts),!0}catch{}return!1}async _withPendingWrite(e){this.pendingWrites++;try{await e()}finally{this.pendingWrites--}}async _set(e,t){return this._withPendingWrite(async()=>(await this._withRetries(r=>uh(r,e,t)),this.localCache[e]=t,this.notifyServiceWorker(e)))}async _get(e){const t=await this._withRetries(r=>jI(r,e));return this.localCache[e]=t,t}async _remove(e){return this._withPendingWrite(async()=>(await this._withRetries(t=>hh(t,e)),delete this.localCache[e],this.notifyServiceWorker(e)))}async _poll(){const e=await this._withRetries(i=>{const s=As(i,!1).getAll();return new Hr(s).toPromise()});if(!e)return[];if(this.pendingWrites!==0)return[];const t=[],r=new Set;if(e.length!==0)for(const{fbase_key:i,value:s}of e)r.add(i),JSON.stringify(this.localCache[i])!==JSON.stringify(s)&&(this.notifyListeners(i,s),t.push(i));for(const i of Object.keys(this.localCache))this.localCache[i]&&!r.has(i)&&(this.notifyListeners(i,null),t.push(i));return t}notifyListeners(e,t){this.localCache[e]=t;const r=this.listeners[e];if(r)for(const i of Array.from(r))i(t)}startPolling(){this.stopPolling(),this.pollTimer=setInterval(async()=>this._poll(),GI)}stopPolling(){this.pollTimer&&(clearInterval(this.pollTimer),this.pollTimer=null)}_addListener(e,t){Object.keys(this.listeners).length===0&&this.startPolling(),this.listeners[e]||(this.listeners[e]=new Set,this._get(e)),this.listeners[e].add(t)}_removeListener(e,t){this.listeners[e]&&(this.listeners[e].delete(t),this.listeners[e].size===0&&delete this.listeners[e]),Object.keys(this.listeners).length===0&&this.stopPolling()}}Uf.type="LOCAL";const $I=Uf;new Gr(3e4,6e4);/**
 * @license
 * Copyright 2021 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function xf(n,e){return e?ht(e):(H(n._popupRedirectResolver,n,"argument-error"),n._popupRedirectResolver)}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Da extends Pf{constructor(e){super("custom","custom"),this.params=e}_getIdTokenResponse(e){return Ln(e,this._buildIdpRequest())}_linkToIdToken(e,t){return Ln(e,this._buildIdpRequest(t))}_getReauthenticationResolver(e){return Ln(e,this._buildIdpRequest())}_buildIdpRequest(e){const t={requestUri:this.params.requestUri,sessionId:this.params.sessionId,postBody:this.params.postBody,tenantId:this.params.tenantId,pendingToken:this.params.pendingToken,returnSecureToken:!0,returnIdpCredential:!0};return e&&(t.idToken=e),t}}function HI(n){return SI(n.auth,new Da(n),n.bypassAuthState)}function zI(n){const{auth:e,user:t}=n;return H(t,e,"internal-error"),vI(t,new Da(n),n.bypassAuthState)}async function KI(n){const{auth:e,user:t}=n;return H(t,e,"internal-error"),bI(t,new Da(n),n.bypassAuthState)}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Ff{constructor(e,t,r,i,s=!1){this.auth=e,this.resolver=r,this.user=i,this.bypassAuthState=s,this.pendingPromise=null,this.eventManager=null,this.filter=Array.isArray(t)?t:[t]}execute(){return new Promise(async(e,t)=>{this.pendingPromise={resolve:e,reject:t};try{this.eventManager=await this.resolver._initialize(this.auth),await this.onExecution(),this.eventManager.registerConsumer(this)}catch(r){this.reject(r)}})}async onAuthEvent(e){const{urlResponse:t,sessionId:r,postBody:i,tenantId:s,error:a,type:c}=e;if(a){this.reject(a);return}const u={auth:this.auth,requestUri:t,sessionId:r,tenantId:s||void 0,postBody:i||void 0,user:this.user,bypassAuthState:this.bypassAuthState};try{this.resolve(await this.getIdpTask(c)(u))}catch(h){this.reject(h)}}onError(e){this.reject(e)}getIdpTask(e){switch(e){case"signInViaPopup":case"signInViaRedirect":return HI;case"linkViaPopup":case"linkViaRedirect":return KI;case"reauthViaPopup":case"reauthViaRedirect":return zI;default:st(this.auth,"internal-error")}}resolve(e){gt(this.pendingPromise,"Pending promise was never set"),this.pendingPromise.resolve(e),this.unregisterAndCleanUp()}reject(e){gt(this.pendingPromise,"Pending promise was never set"),this.pendingPromise.reject(e),this.unregisterAndCleanUp()}unregisterAndCleanUp(){this.eventManager&&this.eventManager.unregisterConsumer(this),this.pendingPromise=null,this.cleanUp()}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const WI=new Gr(2e3,1e4);async function Fv(n,e,t){if(qe(n.app))return Promise.reject(Ke(n,"operation-not-supported-in-this-environment"));const r=qr(n);HE(n,e,Na);const i=xf(r,t);return new on(r,"signInViaPopup",e,i).executeNotNull()}class on extends Ff{constructor(e,t,r,i,s){super(e,t,i,s),this.provider=r,this.authWindow=null,this.pollId=null,on.currentPopupAction&&on.currentPopupAction.cancel(),on.currentPopupAction=this}async executeNotNull(){const e=await this.execute();return H(e,this.auth,"internal-error"),e}async onExecution(){gt(this.filter.length===1,"Popup operations only handle one event");const e=Oa();this.authWindow=await this.resolver._openPopup(this.auth,this.provider,this.filter[0],e),this.authWindow.associatedEvent=e,this.resolver._originValidation(this.auth).catch(t=>{this.reject(t)}),this.resolver._isIframeWebStorageSupported(this.auth,t=>{t||this.reject(Ke(this.auth,"web-storage-unsupported"))}),this.pollUserCancellation()}get eventId(){var e;return((e=this.authWindow)==null?void 0:e.associatedEvent)||null}cancel(){this.reject(Ke(this.auth,"cancelled-popup-request"))}cleanUp(){this.authWindow&&this.authWindow.close(),this.pollId&&window.clearTimeout(this.pollId),this.authWindow=null,this.pollId=null,on.currentPopupAction=null}pollUserCancellation(){const e=()=>{var t,r;if((r=(t=this.authWindow)==null?void 0:t.window)!=null&&r.closed){this.pollId=window.setTimeout(()=>{this.pollId=null,this.reject(Ke(this.auth,"popup-closed-by-user"))},8e3);return}this.pollId=window.setTimeout(e,WI.get())};e()}}on.currentPopupAction=null;/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const YI="pendingRedirect",Li=new Map;class QI extends Ff{constructor(e,t,r=!1){super(e,["signInViaRedirect","linkViaRedirect","reauthViaRedirect","unknown"],t,void 0,r),this.eventId=null}async execute(){let e=Li.get(this.auth._key());if(!e){try{const r=await JI(this.resolver,this.auth)?await super.execute():null;e=()=>Promise.resolve(r)}catch(t){e=()=>Promise.reject(t)}Li.set(this.auth._key(),e)}return this.bypassAuthState||Li.set(this.auth._key(),()=>Promise.resolve(null)),e()}async onAuthEvent(e){if(e.type==="signInViaRedirect")return super.onAuthEvent(e);if(e.type==="unknown"){this.resolve(null);return}if(e.eventId){const t=await this.auth._redirectUserForId(e.eventId);if(t)return this.user=t,super.onAuthEvent(e);this.resolve(null)}}async onExecution(){}cleanUp(){}}async function JI(n,e){const t=eT(e),r=ZI(n);if(!await r._isAvailable())return!1;const i=await r._get(t)==="true";return await r._remove(t),i}function XI(n,e){Li.set(n._key(),e)}function ZI(n){return ht(n._redirectPersistence)}function eT(n){return Di(YI,n.config.apiKey,n.name)}async function tT(n,e,t=!1){if(qe(n.app))return Promise.reject(Ut(n));const r=qr(n),i=xf(r,e),a=await new QI(r,i,t).execute();return a&&!t&&(delete a.user._redirectEventId,await r._persistUserIfCurrent(a.user),await r._setRedirectUser(null,e)),a}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const nT=600*1e3;class rT{constructor(e){this.auth=e,this.cachedEventUids=new Set,this.consumers=new Set,this.queuedRedirectEvent=null,this.hasHandledPotentialRedirect=!1,this.lastProcessedEventTime=Date.now()}registerConsumer(e){this.consumers.add(e),this.queuedRedirectEvent&&this.isEventForConsumer(this.queuedRedirectEvent,e)&&(this.sendToConsumer(this.queuedRedirectEvent,e),this.saveEventToCache(this.queuedRedirectEvent),this.queuedRedirectEvent=null)}unregisterConsumer(e){this.consumers.delete(e)}onEvent(e){if(this.hasEventBeenHandled(e))return!1;let t=!1;return this.consumers.forEach(r=>{this.isEventForConsumer(e,r)&&(t=!0,this.sendToConsumer(e,r),this.saveEventToCache(e))}),this.hasHandledPotentialRedirect||!iT(e)||(this.hasHandledPotentialRedirect=!0,t||(this.queuedRedirectEvent=e,t=!0)),t}sendToConsumer(e,t){var r;if(e.error&&!Bf(e)){const i=((r=e.error.code)==null?void 0:r.split("auth/")[1])||"internal-error";t.onError(Ke(this.auth,i))}else t.onAuthEvent(e)}isEventForConsumer(e,t){const r=t.eventId===null||!!e.eventId&&e.eventId===t.eventId;return t.filter.includes(e.type)&&r}hasEventBeenHandled(e){return Date.now()-this.lastProcessedEventTime>=nT&&this.cachedEventUids.clear(),this.cachedEventUids.has(dh(e))}saveEventToCache(e){this.cachedEventUids.add(dh(e)),this.lastProcessedEventTime=Date.now()}}function dh(n){return[n.type,n.eventId,n.sessionId,n.tenantId].filter(e=>e).join("-")}function Bf({type:n,error:e}){return n==="unknown"&&(e==null?void 0:e.code)==="auth/no-auth-event"}function iT(n){switch(n.type){case"signInViaRedirect":case"linkViaRedirect":case"reauthViaRedirect":return!0;case"unknown":return Bf(n);default:return!1}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */async function sT(n,e={}){return Wn(n,"GET","/v1/projects",e)}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const oT=/^\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}$/,aT=/^https?/;async function cT(n){if(n.config.emulator)return;const{authorizedDomains:e}=await sT(n);for(const t of e)try{if(lT(t))return}catch{}st(n,"unauthorized-domain")}function lT(n){const e=$o(),{protocol:t,hostname:r}=new URL(e);if(n.startsWith("chrome-extension://")){const a=new URL(n);return a.hostname===""&&r===""?t==="chrome-extension:"&&n.replace("chrome-extension://","")===e.replace("chrome-extension://",""):t==="chrome-extension:"&&a.hostname===r}if(!aT.test(t))return!1;if(oT.test(n))return r===n;const i=n.replace(/\./g,"\\.");return new RegExp("^(.+\\."+i+"|"+i+")$","i").test(r)}/**
 * @license
 * Copyright 2020 Google LLC.
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const uT=new Gr(3e4,6e4);function fh(){const n=et().___jsl;if(n!=null&&n.H){for(const e of Object.keys(n.H))if(n.H[e].r=n.H[e].r||[],n.H[e].L=n.H[e].L||[],n.H[e].r=[...n.H[e].L],n.CP)for(let t=0;t<n.CP.length;t++)n.CP[t]=null}}function hT(n){return new Promise((e,t)=>{var i,s,a;function r(){fh(),gapi.load("gapi.iframes",{callback:()=>{e(gapi.iframes.getContext())},ontimeout:()=>{fh(),t(Ke(n,"network-request-failed"))},timeout:uT.get()})}if((s=(i=et().gapi)==null?void 0:i.iframes)!=null&&s.Iframe)e(gapi.iframes.getContext());else if((a=et().gapi)!=null&&a.load)r();else{const c=_I("iframefcb");return et()[c]=()=>{gapi.load?r():t(Ke(n,"network-request-failed"))},mI(`${gI()}?onload=${c}`).catch(u=>t(u))}}).catch(e=>{throw Vi=null,e})}let Vi=null;function dT(n){return Vi=Vi||hT(n),Vi}/**
 * @license
 * Copyright 2020 Google LLC.
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const fT=new Gr(5e3,15e3),pT="__/auth/iframe",mT="emulator/auth/iframe",gT={style:{position:"absolute",top:"-100px",width:"1px",height:"1px"},"aria-hidden":"true",tabindex:"-1"},_T=new Map([["identitytoolkit.googleapis.com","p"],["staging-identitytoolkit.sandbox.googleapis.com","s"],["test-identitytoolkit.sandbox.googleapis.com","t"]]);function yT(n){const e=n.config;H(e.authDomain,n,"auth-domain-config-required");const t=e.emulator?Ra(e,mT):`https://${n.config.authDomain}/${pT}`,r={apiKey:e.apiKey,appName:n.name,v:Kn},i=_T.get(n.config.apiHost);i&&(r.eid=i);const s=n._getFrameworks();return s.length&&(r.fw=s.join(",")),`${t}?${jr(r).slice(1)}`}async function ET(n){const e=await dT(n),t=et().gapi;return H(t,n,"internal-error"),e.open({where:document.body,url:yT(n),messageHandlersFilter:t.iframes.CROSS_ORIGIN_IFRAMES_FILTER,attributes:gT,dontclear:!0},r=>new Promise(async(i,s)=>{await r.restyle({setHideOnLeave:!1});const a=Ke(n,"network-request-failed"),c=et().setTimeout(()=>{s(a)},fT.get());function u(){et().clearTimeout(c),i(r)}r.ping(u).then(u,()=>{s(a)})}))}/**
 * @license
 * Copyright 2020 Google LLC.
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const IT={location:"yes",resizable:"yes",statusbar:"yes",toolbar:"no"},TT=500,wT=600,AT="_blank",bT="http://localhost";class ph{constructor(e){this.window=e,this.associatedEvent=null}close(){if(this.window)try{this.window.close()}catch{}}}function vT(n,e,t,r=TT,i=wT){const s=Math.max((window.screen.availHeight-i)/2,0).toString(),a=Math.max((window.screen.availWidth-r)/2,0).toString();let c="";const u={...IT,width:r.toString(),height:i.toString(),top:s,left:a},h=Ce().toLowerCase();t&&(c=If(h)?AT:t),yf(h)&&(e=e||bT,u.scrollbars="yes");const f=Object.entries(u).reduce((g,[y,P])=>`${g}${y}=${P},`,"");if(aI(h)&&c!=="_self")return ST(e||"",c),new ph(null);const p=window.open(e||"",c,f);H(p,n,"popup-blocked");try{p.focus()}catch{}return new ph(p)}function ST(n,e){const t=document.createElement("a");t.href=n,t.target=e;const r=document.createEvent("MouseEvent");r.initMouseEvent("click",!0,!0,window,1,0,0,0,0,!1,!1,!1,!1,1,null),t.dispatchEvent(r)}/**
 * @license
 * Copyright 2021 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const RT="__/auth/handler",PT="emulator/auth/handler",CT=encodeURIComponent("fac");async function mh(n,e,t,r,i,s){H(n.config.authDomain,n,"auth-domain-config-required"),H(n.config.apiKey,n,"invalid-api-key");const a={apiKey:n.config.apiKey,appName:n.name,authType:t,redirectUrl:r,v:Kn,eventId:i};if(e instanceof Na){e.setDefaultLanguage(n.languageCode),a.providerId=e.providerId||"",Ny(e.getCustomParameters())||(a.customParameters=JSON.stringify(e.getCustomParameters()));for(const[f,p]of Object.entries({}))a[f]=p}if(e instanceof $r){const f=e.getScopes().filter(p=>p!=="");f.length>0&&(a.scopes=f.join(","))}n.tenantId&&(a.tid=n.tenantId);const c=a;for(const f of Object.keys(c))c[f]===void 0&&delete c[f];const u=await n._getAppCheckToken(),h=u?`#${CT}=${encodeURIComponent(u)}`:"";return`${kT(n)}?${jr(c).slice(1)}${h}`}function kT({config:n}){return n.emulator?Ra(n,PT):`https://${n.authDomain}/${RT}`}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const To="webStorageSupport";class NT{constructor(){this.eventManagers={},this.iframes={},this.originValidationPromises={},this._redirectPersistence=Df,this._completeRedirectFn=tT,this._overrideRedirectResult=XI}async _openPopup(e,t,r,i){var a;gt((a=this.eventManagers[e._key()])==null?void 0:a.manager,"_initialize() not called before _openPopup()");const s=await mh(e,t,r,$o(),i);return vT(e,s,Oa())}async _openRedirect(e,t,r,i){await this._originValidation(e);const s=await mh(e,t,r,$o(),i);return VI(s),new Promise(()=>{})}_initialize(e){const t=e._key();if(this.eventManagers[t]){const{manager:i,promise:s}=this.eventManagers[t];return i?Promise.resolve(i):(gt(s,"If manager is not set, promise should be"),s)}const r=this.initAndGetManager(e);return this.eventManagers[t]={promise:r},r.catch(()=>{delete this.eventManagers[t]}),r}async initAndGetManager(e){const t=await ET(e),r=new rT(e);return t.register("authEvent",i=>(H(i==null?void 0:i.authEvent,e,"invalid-auth-event"),{status:r.onEvent(i.authEvent)?"ACK":"ERROR"}),gapi.iframes.CROSS_ORIGIN_IFRAMES_FILTER),this.eventManagers[e._key()]={manager:r},this.iframes[e._key()]=t,r}_isIframeWebStorageSupported(e,t){this.iframes[e._key()].send(To,{type:To},i=>{var a;const s=(a=i==null?void 0:i[0])==null?void 0:a[To];s!==void 0&&t(!!s),st(e,"internal-error")},gapi.iframes.CROSS_ORIGIN_IFRAMES_FILTER)}_originValidation(e){const t=e._key();return this.originValidationPromises[t]||(this.originValidationPromises[t]=cT(e)),this.originValidationPromises[t]}get _shouldInitProactively(){return vf()||Ef()||Ca()}}const OT=NT;var gh="@firebase/auth",_h="1.12.0";/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class DT{constructor(e){this.auth=e,this.internalListeners=new Map}getUid(){var e;return this.assertAuthConfigured(),((e=this.auth.currentUser)==null?void 0:e.uid)||null}async getToken(e){return this.assertAuthConfigured(),await this.auth._initializationPromise,this.auth.currentUser?{accessToken:await this.auth.currentUser.getIdToken(e)}:null}addAuthTokenListener(e){if(this.assertAuthConfigured(),this.internalListeners.has(e))return;const t=this.auth.onIdTokenChanged(r=>{e((r==null?void 0:r.stsTokenManager.accessToken)||null)});this.internalListeners.set(e,t),this.updateProactiveRefresh()}removeAuthTokenListener(e){this.assertAuthConfigured();const t=this.internalListeners.get(e);t&&(this.internalListeners.delete(e),t(),this.updateProactiveRefresh())}assertAuthConfigured(){H(this.auth._initializationPromise,"dependent-sdk-initialized-before-auth")}updateProactiveRefresh(){this.internalListeners.size>0?this.auth._startProactiveRefresh():this.auth._stopProactiveRefresh()}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function LT(n){switch(n){case"Node":return"node";case"ReactNative":return"rn";case"Worker":return"webworker";case"Cordova":return"cordova";case"WebExtension":return"web-extension";default:return}}function VT(n){Fn(new ln("auth",(e,{options:t})=>{const r=e.getProvider("app").getImmediate(),i=e.getProvider("heartbeat"),s=e.getProvider("app-check-internal"),{apiKey:a,authDomain:c}=r.options;H(a&&!a.includes(":"),"invalid-api-key",{appName:r.name});const u={apiKey:a,authDomain:c,clientPlatform:n,apiHost:"identitytoolkit.googleapis.com",tokenApiHost:"securetoken.googleapis.com",apiScheme:"https",sdkClientVersion:Sf(n)},h=new fI(r,i,s,u);return EI(h,t),h},"PUBLIC").setInstantiationMode("EXPLICIT").setInstanceCreatedCallback((e,t,r)=>{e.getProvider("auth-internal").initialize()})),Fn(new ln("auth-internal",e=>{const t=qr(e.getProvider("auth").getImmediate());return(r=>new DT(r))(t)},"PRIVATE").setInstantiationMode("EXPLICIT")),Mt(gh,_h,LT(n)),Mt(gh,_h,"esm2020")}/**
 * @license
 * Copyright 2021 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const MT=300,UT=ef("authIdTokenMaxAge")||MT;let yh=null;const xT=n=>async e=>{const t=e&&await e.getIdTokenResult(),r=t&&(new Date().getTime()-Date.parse(t.issuedAtTime))/1e3;if(r&&r>UT)return;const i=t==null?void 0:t.token;yh!==i&&(yh=i,await fetch(n,{method:i?"POST":"DELETE",headers:i?{Authorization:`Bearer ${i}`}:{}}))};function jf(n=of()){const e=Aa(n,"auth");if(e.isInitialized())return e.getImmediate();const t=yI(n,{popupRedirectResolver:OT,persistence:[$I,OI,Df]}),r=ef("authTokenSyncURL");if(r&&typeof isSecureContext=="boolean"&&isSecureContext){const s=new URL(r,location.origin);if(location.origin===s.origin){const a=xT(s.toString());CI(t,a,()=>a(t.currentUser)),PI(t,c=>a(c))}}const i=Xd("auth");return i&&II(t,`http://${i}`),t}function FT(){var n;return((n=document.getElementsByTagName("head"))==null?void 0:n[0])??document}pI({loadJS(n){return new Promise((e,t)=>{const r=document.createElement("script");r.setAttribute("src",n),r.onload=e,r.onerror=i=>{const s=Ke("internal-error");s.customData=i,t(s)},r.type="text/javascript",r.charset="UTF-8",FT().appendChild(r)})},gapiScript:"https://apis.google.com/js/api.js",recaptchaV2Script:"https://www.google.com/recaptcha/api.js",recaptchaEnterpriseScript:"https://www.google.com/recaptcha/enterprise.js?render="});VT("Browser");var BT="firebase",jT="12.7.0";/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */Mt(BT,jT,"app");var Eh=typeof globalThis<"u"?globalThis:typeof window<"u"?window:typeof global<"u"?global:typeof self<"u"?self:{};/** @license
Copyright The Closure Library Authors.
SPDX-License-Identifier: Apache-2.0
*/var xt,Gf;(function(){var n;/** @license

 Copyright The Closure Library Authors.
 SPDX-License-Identifier: Apache-2.0
*/function e(T,_){function E(){}E.prototype=_.prototype,T.F=_.prototype,T.prototype=new E,T.prototype.constructor=T,T.D=function(b,w,v){for(var I=Array(arguments.length-2),ge=2;ge<arguments.length;ge++)I[ge-2]=arguments[ge];return _.prototype[w].apply(b,I)}}function t(){this.blockSize=-1}function r(){this.blockSize=-1,this.blockSize=64,this.g=Array(4),this.C=Array(this.blockSize),this.o=this.h=0,this.u()}e(r,t),r.prototype.u=function(){this.g[0]=1732584193,this.g[1]=4023233417,this.g[2]=2562383102,this.g[3]=271733878,this.o=this.h=0};function i(T,_,E){E||(E=0);const b=Array(16);if(typeof _=="string")for(var w=0;w<16;++w)b[w]=_.charCodeAt(E++)|_.charCodeAt(E++)<<8|_.charCodeAt(E++)<<16|_.charCodeAt(E++)<<24;else for(w=0;w<16;++w)b[w]=_[E++]|_[E++]<<8|_[E++]<<16|_[E++]<<24;_=T.g[0],E=T.g[1],w=T.g[2];let v=T.g[3],I;I=_+(v^E&(w^v))+b[0]+3614090360&4294967295,_=E+(I<<7&4294967295|I>>>25),I=v+(w^_&(E^w))+b[1]+3905402710&4294967295,v=_+(I<<12&4294967295|I>>>20),I=w+(E^v&(_^E))+b[2]+606105819&4294967295,w=v+(I<<17&4294967295|I>>>15),I=E+(_^w&(v^_))+b[3]+3250441966&4294967295,E=w+(I<<22&4294967295|I>>>10),I=_+(v^E&(w^v))+b[4]+4118548399&4294967295,_=E+(I<<7&4294967295|I>>>25),I=v+(w^_&(E^w))+b[5]+1200080426&4294967295,v=_+(I<<12&4294967295|I>>>20),I=w+(E^v&(_^E))+b[6]+2821735955&4294967295,w=v+(I<<17&4294967295|I>>>15),I=E+(_^w&(v^_))+b[7]+4249261313&4294967295,E=w+(I<<22&4294967295|I>>>10),I=_+(v^E&(w^v))+b[8]+1770035416&4294967295,_=E+(I<<7&4294967295|I>>>25),I=v+(w^_&(E^w))+b[9]+2336552879&4294967295,v=_+(I<<12&4294967295|I>>>20),I=w+(E^v&(_^E))+b[10]+4294925233&4294967295,w=v+(I<<17&4294967295|I>>>15),I=E+(_^w&(v^_))+b[11]+2304563134&4294967295,E=w+(I<<22&4294967295|I>>>10),I=_+(v^E&(w^v))+b[12]+1804603682&4294967295,_=E+(I<<7&4294967295|I>>>25),I=v+(w^_&(E^w))+b[13]+4254626195&4294967295,v=_+(I<<12&4294967295|I>>>20),I=w+(E^v&(_^E))+b[14]+2792965006&4294967295,w=v+(I<<17&4294967295|I>>>15),I=E+(_^w&(v^_))+b[15]+1236535329&4294967295,E=w+(I<<22&4294967295|I>>>10),I=_+(w^v&(E^w))+b[1]+4129170786&4294967295,_=E+(I<<5&4294967295|I>>>27),I=v+(E^w&(_^E))+b[6]+3225465664&4294967295,v=_+(I<<9&4294967295|I>>>23),I=w+(_^E&(v^_))+b[11]+643717713&4294967295,w=v+(I<<14&4294967295|I>>>18),I=E+(v^_&(w^v))+b[0]+3921069994&4294967295,E=w+(I<<20&4294967295|I>>>12),I=_+(w^v&(E^w))+b[5]+3593408605&4294967295,_=E+(I<<5&4294967295|I>>>27),I=v+(E^w&(_^E))+b[10]+38016083&4294967295,v=_+(I<<9&4294967295|I>>>23),I=w+(_^E&(v^_))+b[15]+3634488961&4294967295,w=v+(I<<14&4294967295|I>>>18),I=E+(v^_&(w^v))+b[4]+3889429448&4294967295,E=w+(I<<20&4294967295|I>>>12),I=_+(w^v&(E^w))+b[9]+568446438&4294967295,_=E+(I<<5&4294967295|I>>>27),I=v+(E^w&(_^E))+b[14]+3275163606&4294967295,v=_+(I<<9&4294967295|I>>>23),I=w+(_^E&(v^_))+b[3]+4107603335&4294967295,w=v+(I<<14&4294967295|I>>>18),I=E+(v^_&(w^v))+b[8]+1163531501&4294967295,E=w+(I<<20&4294967295|I>>>12),I=_+(w^v&(E^w))+b[13]+2850285829&4294967295,_=E+(I<<5&4294967295|I>>>27),I=v+(E^w&(_^E))+b[2]+4243563512&4294967295,v=_+(I<<9&4294967295|I>>>23),I=w+(_^E&(v^_))+b[7]+1735328473&4294967295,w=v+(I<<14&4294967295|I>>>18),I=E+(v^_&(w^v))+b[12]+2368359562&4294967295,E=w+(I<<20&4294967295|I>>>12),I=_+(E^w^v)+b[5]+4294588738&4294967295,_=E+(I<<4&4294967295|I>>>28),I=v+(_^E^w)+b[8]+2272392833&4294967295,v=_+(I<<11&4294967295|I>>>21),I=w+(v^_^E)+b[11]+1839030562&4294967295,w=v+(I<<16&4294967295|I>>>16),I=E+(w^v^_)+b[14]+4259657740&4294967295,E=w+(I<<23&4294967295|I>>>9),I=_+(E^w^v)+b[1]+2763975236&4294967295,_=E+(I<<4&4294967295|I>>>28),I=v+(_^E^w)+b[4]+1272893353&4294967295,v=_+(I<<11&4294967295|I>>>21),I=w+(v^_^E)+b[7]+4139469664&4294967295,w=v+(I<<16&4294967295|I>>>16),I=E+(w^v^_)+b[10]+3200236656&4294967295,E=w+(I<<23&4294967295|I>>>9),I=_+(E^w^v)+b[13]+681279174&4294967295,_=E+(I<<4&4294967295|I>>>28),I=v+(_^E^w)+b[0]+3936430074&4294967295,v=_+(I<<11&4294967295|I>>>21),I=w+(v^_^E)+b[3]+3572445317&4294967295,w=v+(I<<16&4294967295|I>>>16),I=E+(w^v^_)+b[6]+76029189&4294967295,E=w+(I<<23&4294967295|I>>>9),I=_+(E^w^v)+b[9]+3654602809&4294967295,_=E+(I<<4&4294967295|I>>>28),I=v+(_^E^w)+b[12]+3873151461&4294967295,v=_+(I<<11&4294967295|I>>>21),I=w+(v^_^E)+b[15]+530742520&4294967295,w=v+(I<<16&4294967295|I>>>16),I=E+(w^v^_)+b[2]+3299628645&4294967295,E=w+(I<<23&4294967295|I>>>9),I=_+(w^(E|~v))+b[0]+4096336452&4294967295,_=E+(I<<6&4294967295|I>>>26),I=v+(E^(_|~w))+b[7]+1126891415&4294967295,v=_+(I<<10&4294967295|I>>>22),I=w+(_^(v|~E))+b[14]+2878612391&4294967295,w=v+(I<<15&4294967295|I>>>17),I=E+(v^(w|~_))+b[5]+4237533241&4294967295,E=w+(I<<21&4294967295|I>>>11),I=_+(w^(E|~v))+b[12]+1700485571&4294967295,_=E+(I<<6&4294967295|I>>>26),I=v+(E^(_|~w))+b[3]+2399980690&4294967295,v=_+(I<<10&4294967295|I>>>22),I=w+(_^(v|~E))+b[10]+4293915773&4294967295,w=v+(I<<15&4294967295|I>>>17),I=E+(v^(w|~_))+b[1]+2240044497&4294967295,E=w+(I<<21&4294967295|I>>>11),I=_+(w^(E|~v))+b[8]+1873313359&4294967295,_=E+(I<<6&4294967295|I>>>26),I=v+(E^(_|~w))+b[15]+4264355552&4294967295,v=_+(I<<10&4294967295|I>>>22),I=w+(_^(v|~E))+b[6]+2734768916&4294967295,w=v+(I<<15&4294967295|I>>>17),I=E+(v^(w|~_))+b[13]+1309151649&4294967295,E=w+(I<<21&4294967295|I>>>11),I=_+(w^(E|~v))+b[4]+4149444226&4294967295,_=E+(I<<6&4294967295|I>>>26),I=v+(E^(_|~w))+b[11]+3174756917&4294967295,v=_+(I<<10&4294967295|I>>>22),I=w+(_^(v|~E))+b[2]+718787259&4294967295,w=v+(I<<15&4294967295|I>>>17),I=E+(v^(w|~_))+b[9]+3951481745&4294967295,T.g[0]=T.g[0]+_&4294967295,T.g[1]=T.g[1]+(w+(I<<21&4294967295|I>>>11))&4294967295,T.g[2]=T.g[2]+w&4294967295,T.g[3]=T.g[3]+v&4294967295}r.prototype.v=function(T,_){_===void 0&&(_=T.length);const E=_-this.blockSize,b=this.C;let w=this.h,v=0;for(;v<_;){if(w==0)for(;v<=E;)i(this,T,v),v+=this.blockSize;if(typeof T=="string"){for(;v<_;)if(b[w++]=T.charCodeAt(v++),w==this.blockSize){i(this,b),w=0;break}}else for(;v<_;)if(b[w++]=T[v++],w==this.blockSize){i(this,b),w=0;break}}this.h=w,this.o+=_},r.prototype.A=function(){var T=Array((this.h<56?this.blockSize:this.blockSize*2)-this.h);T[0]=128;for(var _=1;_<T.length-8;++_)T[_]=0;_=this.o*8;for(var E=T.length-8;E<T.length;++E)T[E]=_&255,_/=256;for(this.v(T),T=Array(16),_=0,E=0;E<4;++E)for(let b=0;b<32;b+=8)T[_++]=this.g[E]>>>b&255;return T};function s(T,_){var E=c;return Object.prototype.hasOwnProperty.call(E,T)?E[T]:E[T]=_(T)}function a(T,_){this.h=_;const E=[];let b=!0;for(let w=T.length-1;w>=0;w--){const v=T[w]|0;b&&v==_||(E[w]=v,b=!1)}this.g=E}var c={};function u(T){return-128<=T&&T<128?s(T,function(_){return new a([_|0],_<0?-1:0)}):new a([T|0],T<0?-1:0)}function h(T){if(isNaN(T)||!isFinite(T))return p;if(T<0)return A(h(-T));const _=[];let E=1;for(let b=0;T>=E;b++)_[b]=T/E|0,E*=4294967296;return new a(_,0)}function f(T,_){if(T.length==0)throw Error("number format error: empty string");if(_=_||10,_<2||36<_)throw Error("radix out of range: "+_);if(T.charAt(0)=="-")return A(f(T.substring(1),_));if(T.indexOf("-")>=0)throw Error('number format error: interior "-" character');const E=h(Math.pow(_,8));let b=p;for(let v=0;v<T.length;v+=8){var w=Math.min(8,T.length-v);const I=parseInt(T.substring(v,v+w),_);w<8?(w=h(Math.pow(_,w)),b=b.j(w).add(h(I))):(b=b.j(E),b=b.add(h(I)))}return b}var p=u(0),g=u(1),y=u(16777216);n=a.prototype,n.m=function(){if(R(this))return-A(this).m();let T=0,_=1;for(let E=0;E<this.g.length;E++){const b=this.i(E);T+=(b>=0?b:4294967296+b)*_,_*=4294967296}return T},n.toString=function(T){if(T=T||10,T<2||36<T)throw Error("radix out of range: "+T);if(P(this))return"0";if(R(this))return"-"+A(this).toString(T);const _=h(Math.pow(T,6));var E=this;let b="";for(;;){const w=V(E,_).g;E=O(E,w.j(_));let v=((E.g.length>0?E.g[0]:E.h)>>>0).toString(T);if(E=w,P(E))return v+b;for(;v.length<6;)v="0"+v;b=v+b}},n.i=function(T){return T<0?0:T<this.g.length?this.g[T]:this.h};function P(T){if(T.h!=0)return!1;for(let _=0;_<T.g.length;_++)if(T.g[_]!=0)return!1;return!0}function R(T){return T.h==-1}n.l=function(T){return T=O(this,T),R(T)?-1:P(T)?0:1};function A(T){const _=T.g.length,E=[];for(let b=0;b<_;b++)E[b]=~T.g[b];return new a(E,~T.h).add(g)}n.abs=function(){return R(this)?A(this):this},n.add=function(T){const _=Math.max(this.g.length,T.g.length),E=[];let b=0;for(let w=0;w<=_;w++){let v=b+(this.i(w)&65535)+(T.i(w)&65535),I=(v>>>16)+(this.i(w)>>>16)+(T.i(w)>>>16);b=I>>>16,v&=65535,I&=65535,E[w]=I<<16|v}return new a(E,E[E.length-1]&-2147483648?-1:0)};function O(T,_){return T.add(A(_))}n.j=function(T){if(P(this)||P(T))return p;if(R(this))return R(T)?A(this).j(A(T)):A(A(this).j(T));if(R(T))return A(this.j(A(T)));if(this.l(y)<0&&T.l(y)<0)return h(this.m()*T.m());const _=this.g.length+T.g.length,E=[];for(var b=0;b<2*_;b++)E[b]=0;for(b=0;b<this.g.length;b++)for(let w=0;w<T.g.length;w++){const v=this.i(b)>>>16,I=this.i(b)&65535,ge=T.i(w)>>>16,Qe=T.i(w)&65535;E[2*b+2*w]+=I*Qe,C(E,2*b+2*w),E[2*b+2*w+1]+=v*Qe,C(E,2*b+2*w+1),E[2*b+2*w+1]+=I*ge,C(E,2*b+2*w+1),E[2*b+2*w+2]+=v*ge,C(E,2*b+2*w+2)}for(T=0;T<_;T++)E[T]=E[2*T+1]<<16|E[2*T];for(T=_;T<2*_;T++)E[T]=0;return new a(E,0)};function C(T,_){for(;(T[_]&65535)!=T[_];)T[_+1]+=T[_]>>>16,T[_]&=65535,_++}function N(T,_){this.g=T,this.h=_}function V(T,_){if(P(_))throw Error("division by zero");if(P(T))return new N(p,p);if(R(T))return _=V(A(T),_),new N(A(_.g),A(_.h));if(R(_))return _=V(T,A(_)),new N(A(_.g),_.h);if(T.g.length>30){if(R(T)||R(_))throw Error("slowDivide_ only works with positive integers.");for(var E=g,b=_;b.l(T)<=0;)E=B(E),b=B(b);var w=F(E,1),v=F(b,1);for(b=F(b,2),E=F(E,2);!P(b);){var I=v.add(b);I.l(T)<=0&&(w=w.add(E),v=I),b=F(b,1),E=F(E,1)}return _=O(T,w.j(_)),new N(w,_)}for(w=p;T.l(_)>=0;){for(E=Math.max(1,Math.floor(T.m()/_.m())),b=Math.ceil(Math.log(E)/Math.LN2),b=b<=48?1:Math.pow(2,b-48),v=h(E),I=v.j(_);R(I)||I.l(T)>0;)E-=b,v=h(E),I=v.j(_);P(v)&&(v=g),w=w.add(v),T=O(T,I)}return new N(w,T)}n.B=function(T){return V(this,T).h},n.and=function(T){const _=Math.max(this.g.length,T.g.length),E=[];for(let b=0;b<_;b++)E[b]=this.i(b)&T.i(b);return new a(E,this.h&T.h)},n.or=function(T){const _=Math.max(this.g.length,T.g.length),E=[];for(let b=0;b<_;b++)E[b]=this.i(b)|T.i(b);return new a(E,this.h|T.h)},n.xor=function(T){const _=Math.max(this.g.length,T.g.length),E=[];for(let b=0;b<_;b++)E[b]=this.i(b)^T.i(b);return new a(E,this.h^T.h)};function B(T){const _=T.g.length+1,E=[];for(let b=0;b<_;b++)E[b]=T.i(b)<<1|T.i(b-1)>>>31;return new a(E,T.h)}function F(T,_){const E=_>>5;_%=32;const b=T.g.length-E,w=[];for(let v=0;v<b;v++)w[v]=_>0?T.i(v+E)>>>_|T.i(v+E+1)<<32-_:T.i(v+E);return new a(w,T.h)}r.prototype.digest=r.prototype.A,r.prototype.reset=r.prototype.u,r.prototype.update=r.prototype.v,Gf=r,a.prototype.add=a.prototype.add,a.prototype.multiply=a.prototype.j,a.prototype.modulo=a.prototype.B,a.prototype.compare=a.prototype.l,a.prototype.toNumber=a.prototype.m,a.prototype.toString=a.prototype.toString,a.prototype.getBits=a.prototype.i,a.fromNumber=h,a.fromString=f,xt=a}).apply(typeof Eh<"u"?Eh:typeof self<"u"?self:typeof window<"u"?window:{});var Ri=typeof globalThis<"u"?globalThis:typeof window<"u"?window:typeof global<"u"?global:typeof self<"u"?self:{};/** @license
Copyright The Closure Library Authors.
SPDX-License-Identifier: Apache-2.0
*/var qf,yr,$f,Mi,Ko,Hf,zf,Kf;(function(){var n,e=Object.defineProperty;function t(o){o=[typeof globalThis=="object"&&globalThis,o,typeof window=="object"&&window,typeof self=="object"&&self,typeof Ri=="object"&&Ri];for(var l=0;l<o.length;++l){var d=o[l];if(d&&d.Math==Math)return d}throw Error("Cannot find global object")}var r=t(this);function i(o,l){if(l)e:{var d=r;o=o.split(".");for(var m=0;m<o.length-1;m++){var S=o[m];if(!(S in d))break e;d=d[S]}o=o[o.length-1],m=d[o],l=l(m),l!=m&&l!=null&&e(d,o,{configurable:!0,writable:!0,value:l})}}i("Symbol.dispose",function(o){return o||Symbol("Symbol.dispose")}),i("Array.prototype.values",function(o){return o||function(){return this[Symbol.iterator]()}}),i("Object.entries",function(o){return o||function(l){var d=[],m;for(m in l)Object.prototype.hasOwnProperty.call(l,m)&&d.push([m,l[m]]);return d}});/** @license

 Copyright The Closure Library Authors.
 SPDX-License-Identifier: Apache-2.0
*/var s=s||{},a=this||self;function c(o){var l=typeof o;return l=="object"&&o!=null||l=="function"}function u(o,l,d){return o.call.apply(o.bind,arguments)}function h(o,l,d){return h=u,h.apply(null,arguments)}function f(o,l){var d=Array.prototype.slice.call(arguments,1);return function(){var m=d.slice();return m.push.apply(m,arguments),o.apply(this,m)}}function p(o,l){function d(){}d.prototype=l.prototype,o.Z=l.prototype,o.prototype=new d,o.prototype.constructor=o,o.Ob=function(m,S,k){for(var M=Array(arguments.length-2),K=2;K<arguments.length;K++)M[K-2]=arguments[K];return l.prototype[S].apply(m,M)}}var g=typeof AsyncContext<"u"&&typeof AsyncContext.Snapshot=="function"?o=>o&&AsyncContext.Snapshot.wrap(o):o=>o;function y(o){const l=o.length;if(l>0){const d=Array(l);for(let m=0;m<l;m++)d[m]=o[m];return d}return[]}function P(o,l){for(let m=1;m<arguments.length;m++){const S=arguments[m];var d=typeof S;if(d=d!="object"?d:S?Array.isArray(S)?"array":d:"null",d=="array"||d=="object"&&typeof S.length=="number"){d=o.length||0;const k=S.length||0;o.length=d+k;for(let M=0;M<k;M++)o[d+M]=S[M]}else o.push(S)}}class R{constructor(l,d){this.i=l,this.j=d,this.h=0,this.g=null}get(){let l;return this.h>0?(this.h--,l=this.g,this.g=l.next,l.next=null):l=this.i(),l}}function A(o){a.setTimeout(()=>{throw o},0)}function O(){var o=T;let l=null;return o.g&&(l=o.g,o.g=o.g.next,o.g||(o.h=null),l.next=null),l}class C{constructor(){this.h=this.g=null}add(l,d){const m=N.get();m.set(l,d),this.h?this.h.next=m:this.g=m,this.h=m}}var N=new R(()=>new V,o=>o.reset());class V{constructor(){this.next=this.g=this.h=null}set(l,d){this.h=l,this.g=d,this.next=null}reset(){this.next=this.g=this.h=null}}let B,F=!1,T=new C,_=()=>{const o=Promise.resolve(void 0);B=()=>{o.then(E)}};function E(){for(var o;o=O();){try{o.h.call(o.g)}catch(d){A(d)}var l=N;l.j(o),l.h<100&&(l.h++,o.next=l.g,l.g=o)}F=!1}function b(){this.u=this.u,this.C=this.C}b.prototype.u=!1,b.prototype.dispose=function(){this.u||(this.u=!0,this.N())},b.prototype[Symbol.dispose]=function(){this.dispose()},b.prototype.N=function(){if(this.C)for(;this.C.length;)this.C.shift()()};function w(o,l){this.type=o,this.g=this.target=l,this.defaultPrevented=!1}w.prototype.h=function(){this.defaultPrevented=!0};var v=(function(){if(!a.addEventListener||!Object.defineProperty)return!1;var o=!1,l=Object.defineProperty({},"passive",{get:function(){o=!0}});try{const d=()=>{};a.addEventListener("test",d,l),a.removeEventListener("test",d,l)}catch{}return o})();function I(o){return/^[\s\xa0]*$/.test(o)}function ge(o,l){w.call(this,o?o.type:""),this.relatedTarget=this.g=this.target=null,this.button=this.screenY=this.screenX=this.clientY=this.clientX=0,this.key="",this.metaKey=this.shiftKey=this.altKey=this.ctrlKey=!1,this.state=null,this.pointerId=0,this.pointerType="",this.i=null,o&&this.init(o,l)}p(ge,w),ge.prototype.init=function(o,l){const d=this.type=o.type,m=o.changedTouches&&o.changedTouches.length?o.changedTouches[0]:null;this.target=o.target||o.srcElement,this.g=l,l=o.relatedTarget,l||(d=="mouseover"?l=o.fromElement:d=="mouseout"&&(l=o.toElement)),this.relatedTarget=l,m?(this.clientX=m.clientX!==void 0?m.clientX:m.pageX,this.clientY=m.clientY!==void 0?m.clientY:m.pageY,this.screenX=m.screenX||0,this.screenY=m.screenY||0):(this.clientX=o.clientX!==void 0?o.clientX:o.pageX,this.clientY=o.clientY!==void 0?o.clientY:o.pageY,this.screenX=o.screenX||0,this.screenY=o.screenY||0),this.button=o.button,this.key=o.key||"",this.ctrlKey=o.ctrlKey,this.altKey=o.altKey,this.shiftKey=o.shiftKey,this.metaKey=o.metaKey,this.pointerId=o.pointerId||0,this.pointerType=o.pointerType,this.state=o.state,this.i=o,o.defaultPrevented&&ge.Z.h.call(this)},ge.prototype.h=function(){ge.Z.h.call(this);const o=this.i;o.preventDefault?o.preventDefault():o.returnValue=!1};var Qe="closure_listenable_"+(Math.random()*1e6|0),ti=0;function km(o,l,d,m,S){this.listener=o,this.proxy=null,this.src=l,this.type=d,this.capture=!!m,this.ha=S,this.key=++ti,this.da=this.fa=!1}function ni(o){o.da=!0,o.listener=null,o.proxy=null,o.src=null,o.ha=null}function ri(o,l,d){for(const m in o)l.call(d,o[m],m,o)}function Nm(o,l){for(const d in o)l.call(void 0,o[d],d,o)}function gc(o){const l={};for(const d in o)l[d]=o[d];return l}const _c="constructor hasOwnProperty isPrototypeOf propertyIsEnumerable toLocaleString toString valueOf".split(" ");function yc(o,l){let d,m;for(let S=1;S<arguments.length;S++){m=arguments[S];for(d in m)o[d]=m[d];for(let k=0;k<_c.length;k++)d=_c[k],Object.prototype.hasOwnProperty.call(m,d)&&(o[d]=m[d])}}function ii(o){this.src=o,this.g={},this.h=0}ii.prototype.add=function(o,l,d,m,S){const k=o.toString();o=this.g[k],o||(o=this.g[k]=[],this.h++);const M=js(o,l,m,S);return M>-1?(l=o[M],d||(l.fa=!1)):(l=new km(l,this.src,k,!!m,S),l.fa=d,o.push(l)),l};function Bs(o,l){const d=l.type;if(d in o.g){var m=o.g[d],S=Array.prototype.indexOf.call(m,l,void 0),k;(k=S>=0)&&Array.prototype.splice.call(m,S,1),k&&(ni(l),o.g[d].length==0&&(delete o.g[d],o.h--))}}function js(o,l,d,m){for(let S=0;S<o.length;++S){const k=o[S];if(!k.da&&k.listener==l&&k.capture==!!d&&k.ha==m)return S}return-1}var Gs="closure_lm_"+(Math.random()*1e6|0),qs={};function Ec(o,l,d,m,S){if(Array.isArray(l)){for(let k=0;k<l.length;k++)Ec(o,l[k],d,m,S);return null}return d=wc(d),o&&o[Qe]?o.J(l,d,c(m)?!!m.capture:!1,S):Om(o,l,d,!1,m,S)}function Om(o,l,d,m,S,k){if(!l)throw Error("Invalid event type");const M=c(S)?!!S.capture:!!S;let K=Hs(o);if(K||(o[Gs]=K=new ii(o)),d=K.add(l,d,m,M,k),d.proxy)return d;if(m=Dm(),d.proxy=m,m.src=o,m.listener=d,o.addEventListener)v||(S=M),S===void 0&&(S=!1),o.addEventListener(l.toString(),m,S);else if(o.attachEvent)o.attachEvent(Tc(l.toString()),m);else if(o.addListener&&o.removeListener)o.addListener(m);else throw Error("addEventListener and attachEvent are unavailable.");return d}function Dm(){function o(d){return l.call(o.src,o.listener,d)}const l=Lm;return o}function Ic(o,l,d,m,S){if(Array.isArray(l))for(var k=0;k<l.length;k++)Ic(o,l[k],d,m,S);else m=c(m)?!!m.capture:!!m,d=wc(d),o&&o[Qe]?(o=o.i,k=String(l).toString(),k in o.g&&(l=o.g[k],d=js(l,d,m,S),d>-1&&(ni(l[d]),Array.prototype.splice.call(l,d,1),l.length==0&&(delete o.g[k],o.h--)))):o&&(o=Hs(o))&&(l=o.g[l.toString()],o=-1,l&&(o=js(l,d,m,S)),(d=o>-1?l[o]:null)&&$s(d))}function $s(o){if(typeof o!="number"&&o&&!o.da){var l=o.src;if(l&&l[Qe])Bs(l.i,o);else{var d=o.type,m=o.proxy;l.removeEventListener?l.removeEventListener(d,m,o.capture):l.detachEvent?l.detachEvent(Tc(d),m):l.addListener&&l.removeListener&&l.removeListener(m),(d=Hs(l))?(Bs(d,o),d.h==0&&(d.src=null,l[Gs]=null)):ni(o)}}}function Tc(o){return o in qs?qs[o]:qs[o]="on"+o}function Lm(o,l){if(o.da)o=!0;else{l=new ge(l,this);const d=o.listener,m=o.ha||o.src;o.fa&&$s(o),o=d.call(m,l)}return o}function Hs(o){return o=o[Gs],o instanceof ii?o:null}var zs="__closure_events_fn_"+(Math.random()*1e9>>>0);function wc(o){return typeof o=="function"?o:(o[zs]||(o[zs]=function(l){return o.handleEvent(l)}),o[zs])}function Se(){b.call(this),this.i=new ii(this),this.M=this,this.G=null}p(Se,b),Se.prototype[Qe]=!0,Se.prototype.removeEventListener=function(o,l,d,m){Ic(this,o,l,d,m)};function ke(o,l){var d,m=o.G;if(m)for(d=[];m;m=m.G)d.push(m);if(o=o.M,m=l.type||l,typeof l=="string")l=new w(l,o);else if(l instanceof w)l.target=l.target||o;else{var S=l;l=new w(m,o),yc(l,S)}S=!0;let k,M;if(d)for(M=d.length-1;M>=0;M--)k=l.g=d[M],S=si(k,m,!0,l)&&S;if(k=l.g=o,S=si(k,m,!0,l)&&S,S=si(k,m,!1,l)&&S,d)for(M=0;M<d.length;M++)k=l.g=d[M],S=si(k,m,!1,l)&&S}Se.prototype.N=function(){if(Se.Z.N.call(this),this.i){var o=this.i;for(const l in o.g){const d=o.g[l];for(let m=0;m<d.length;m++)ni(d[m]);delete o.g[l],o.h--}}this.G=null},Se.prototype.J=function(o,l,d,m){return this.i.add(String(o),l,!1,d,m)},Se.prototype.K=function(o,l,d,m){return this.i.add(String(o),l,!0,d,m)};function si(o,l,d,m){if(l=o.i.g[String(l)],!l)return!0;l=l.concat();let S=!0;for(let k=0;k<l.length;++k){const M=l[k];if(M&&!M.da&&M.capture==d){const K=M.listener,fe=M.ha||M.src;M.fa&&Bs(o.i,M),S=K.call(fe,m)!==!1&&S}}return S&&!m.defaultPrevented}function Vm(o,l){if(typeof o!="function")if(o&&typeof o.handleEvent=="function")o=h(o.handleEvent,o);else throw Error("Invalid listener argument");return Number(l)>2147483647?-1:a.setTimeout(o,l||0)}function Ac(o){o.g=Vm(()=>{o.g=null,o.i&&(o.i=!1,Ac(o))},o.l);const l=o.h;o.h=null,o.m.apply(null,l)}class Mm extends b{constructor(l,d){super(),this.m=l,this.l=d,this.h=null,this.i=!1,this.g=null}j(l){this.h=arguments,this.g?this.i=!0:Ac(this)}N(){super.N(),this.g&&(a.clearTimeout(this.g),this.g=null,this.i=!1,this.h=null)}}function er(o){b.call(this),this.h=o,this.g={}}p(er,b);var bc=[];function vc(o){ri(o.g,function(l,d){this.g.hasOwnProperty(d)&&$s(l)},o),o.g={}}er.prototype.N=function(){er.Z.N.call(this),vc(this)},er.prototype.handleEvent=function(){throw Error("EventHandler.handleEvent not implemented")};var Ks=a.JSON.stringify,Um=a.JSON.parse,xm=class{stringify(o){return a.JSON.stringify(o,void 0)}parse(o){return a.JSON.parse(o,void 0)}};function Sc(){}function Rc(){}var tr={OPEN:"a",hb:"b",ERROR:"c",tb:"d"};function Ws(){w.call(this,"d")}p(Ws,w);function Ys(){w.call(this,"c")}p(Ys,w);var Yt={},Pc=null;function oi(){return Pc=Pc||new Se}Yt.Ia="serverreachability";function Cc(o){w.call(this,Yt.Ia,o)}p(Cc,w);function nr(o){const l=oi();ke(l,new Cc(l))}Yt.STAT_EVENT="statevent";function kc(o,l){w.call(this,Yt.STAT_EVENT,o),this.stat=l}p(kc,w);function Ne(o){const l=oi();ke(l,new kc(l,o))}Yt.Ja="timingevent";function Nc(o,l){w.call(this,Yt.Ja,o),this.size=l}p(Nc,w);function rr(o,l){if(typeof o!="function")throw Error("Fn must not be null and must be a function");return a.setTimeout(function(){o()},l)}function ir(){this.g=!0}ir.prototype.ua=function(){this.g=!1};function Fm(o,l,d,m,S,k){o.info(function(){if(o.g)if(k){var M="",K=k.split("&");for(let ee=0;ee<K.length;ee++){var fe=K[ee].split("=");if(fe.length>1){const _e=fe[0];fe=fe[1];const Xe=_e.split("_");M=Xe.length>=2&&Xe[1]=="type"?M+(_e+"="+fe+"&"):M+(_e+"=redacted&")}}}else M=null;else M=k;return"XMLHTTP REQ ("+m+") [attempt "+S+"]: "+l+`
`+d+`
`+M})}function Bm(o,l,d,m,S,k,M){o.info(function(){return"XMLHTTP RESP ("+m+") [ attempt "+S+"]: "+l+`
`+d+`
`+k+" "+M})}function _n(o,l,d,m){o.info(function(){return"XMLHTTP TEXT ("+l+"): "+Gm(o,d)+(m?" "+m:"")})}function jm(o,l){o.info(function(){return"TIMEOUT: "+l})}ir.prototype.info=function(){};function Gm(o,l){if(!o.g)return l;if(!l)return null;try{const k=JSON.parse(l);if(k){for(o=0;o<k.length;o++)if(Array.isArray(k[o])){var d=k[o];if(!(d.length<2)){var m=d[1];if(Array.isArray(m)&&!(m.length<1)){var S=m[0];if(S!="noop"&&S!="stop"&&S!="close")for(let M=1;M<m.length;M++)m[M]=""}}}}return Ks(k)}catch{return l}}var ai={NO_ERROR:0,cb:1,qb:2,pb:3,kb:4,ob:5,rb:6,Ga:7,TIMEOUT:8,ub:9},Oc={ib:"complete",Fb:"success",ERROR:"error",Ga:"abort",xb:"ready",yb:"readystatechange",TIMEOUT:"timeout",sb:"incrementaldata",wb:"progress",lb:"downloadprogress",Nb:"uploadprogress"},Dc;function Qs(){}p(Qs,Sc),Qs.prototype.g=function(){return new XMLHttpRequest},Dc=new Qs;function sr(o){return encodeURIComponent(String(o))}function qm(o){var l=1;o=o.split(":");const d=[];for(;l>0&&o.length;)d.push(o.shift()),l--;return o.length&&d.push(o.join(":")),d}function It(o,l,d,m){this.j=o,this.i=l,this.l=d,this.S=m||1,this.V=new er(this),this.H=45e3,this.J=null,this.o=!1,this.u=this.B=this.A=this.M=this.F=this.T=this.D=null,this.G=[],this.g=null,this.C=0,this.m=this.v=null,this.X=-1,this.K=!1,this.P=0,this.O=null,this.W=this.L=this.U=this.R=!1,this.h=new Lc}function Lc(){this.i=null,this.g="",this.h=!1}var Vc={},Js={};function Xs(o,l,d){o.M=1,o.A=li(Je(l)),o.u=d,o.R=!0,Mc(o,null)}function Mc(o,l){o.F=Date.now(),ci(o),o.B=Je(o.A);var d=o.B,m=o.S;Array.isArray(m)||(m=[String(m)]),Yc(d.i,"t",m),o.C=0,d=o.j.L,o.h=new Lc,o.g=fl(o.j,d?l:null,!o.u),o.P>0&&(o.O=new Mm(h(o.Y,o,o.g),o.P)),l=o.V,d=o.g,m=o.ba;var S="readystatechange";Array.isArray(S)||(S&&(bc[0]=S.toString()),S=bc);for(let k=0;k<S.length;k++){const M=Ec(d,S[k],m||l.handleEvent,!1,l.h||l);if(!M)break;l.g[M.key]=M}l=o.J?gc(o.J):{},o.u?(o.v||(o.v="POST"),l["Content-Type"]="application/x-www-form-urlencoded",o.g.ea(o.B,o.v,o.u,l)):(o.v="GET",o.g.ea(o.B,o.v,null,l)),nr(),Fm(o.i,o.v,o.B,o.l,o.S,o.u)}It.prototype.ba=function(o){o=o.target;const l=this.O;l&&At(o)==3?l.j():this.Y(o)},It.prototype.Y=function(o){try{if(o==this.g)e:{const K=At(this.g),fe=this.g.ya(),ee=this.g.ca();if(!(K<3)&&(K!=3||this.g&&(this.h.h||this.g.la()||nl(this.g)))){this.K||K!=4||fe==7||(fe==8||ee<=0?nr(3):nr(2)),Zs(this);var l=this.g.ca();this.X=l;var d=$m(this);if(this.o=l==200,Bm(this.i,this.v,this.B,this.l,this.S,K,l),this.o){if(this.U&&!this.L){t:{if(this.g){var m,S=this.g;if((m=S.g?S.g.getResponseHeader("X-HTTP-Initial-Response"):null)&&!I(m)){var k=m;break t}}k=null}if(o=k)_n(this.i,this.l,o,"Initial handshake response via X-HTTP-Initial-Response"),this.L=!0,eo(this,o);else{this.o=!1,this.m=3,Ne(12),Qt(this),or(this);break e}}if(this.R){o=!0;let _e;for(;!this.K&&this.C<d.length;)if(_e=Hm(this,d),_e==Js){K==4&&(this.m=4,Ne(14),o=!1),_n(this.i,this.l,null,"[Incomplete Response]");break}else if(_e==Vc){this.m=4,Ne(15),_n(this.i,this.l,d,"[Invalid Chunk]"),o=!1;break}else _n(this.i,this.l,_e,null),eo(this,_e);if(Uc(this)&&this.C!=0&&(this.h.g=this.h.g.slice(this.C),this.C=0),K!=4||d.length!=0||this.h.h||(this.m=1,Ne(16),o=!1),this.o=this.o&&o,!o)_n(this.i,this.l,d,"[Invalid Chunked Response]"),Qt(this),or(this);else if(d.length>0&&!this.W){this.W=!0;var M=this.j;M.g==this&&M.aa&&!M.P&&(M.j.info("Great, no buffering proxy detected. Bytes received: "+d.length),co(M),M.P=!0,Ne(11))}}else _n(this.i,this.l,d,null),eo(this,d);K==4&&Qt(this),this.o&&!this.K&&(K==4?ll(this.j,this):(this.o=!1,ci(this)))}else sg(this.g),l==400&&d.indexOf("Unknown SID")>0?(this.m=3,Ne(12)):(this.m=0,Ne(13)),Qt(this),or(this)}}}catch{}finally{}};function $m(o){if(!Uc(o))return o.g.la();const l=nl(o.g);if(l==="")return"";let d="";const m=l.length,S=At(o.g)==4;if(!o.h.i){if(typeof TextDecoder>"u")return Qt(o),or(o),"";o.h.i=new a.TextDecoder}for(let k=0;k<m;k++)o.h.h=!0,d+=o.h.i.decode(l[k],{stream:!(S&&k==m-1)});return l.length=0,o.h.g+=d,o.C=0,o.h.g}function Uc(o){return o.g?o.v=="GET"&&o.M!=2&&o.j.Aa:!1}function Hm(o,l){var d=o.C,m=l.indexOf(`
`,d);return m==-1?Js:(d=Number(l.substring(d,m)),isNaN(d)?Vc:(m+=1,m+d>l.length?Js:(l=l.slice(m,m+d),o.C=m+d,l)))}It.prototype.cancel=function(){this.K=!0,Qt(this)};function ci(o){o.T=Date.now()+o.H,xc(o,o.H)}function xc(o,l){if(o.D!=null)throw Error("WatchDog timer not null");o.D=rr(h(o.aa,o),l)}function Zs(o){o.D&&(a.clearTimeout(o.D),o.D=null)}It.prototype.aa=function(){this.D=null;const o=Date.now();o-this.T>=0?(jm(this.i,this.B),this.M!=2&&(nr(),Ne(17)),Qt(this),this.m=2,or(this)):xc(this,this.T-o)};function or(o){o.j.I==0||o.K||ll(o.j,o)}function Qt(o){Zs(o);var l=o.O;l&&typeof l.dispose=="function"&&l.dispose(),o.O=null,vc(o.V),o.g&&(l=o.g,o.g=null,l.abort(),l.dispose())}function eo(o,l){try{var d=o.j;if(d.I!=0&&(d.g==o||to(d.h,o))){if(!o.L&&to(d.h,o)&&d.I==3){try{var m=d.Ba.g.parse(l)}catch{m=null}if(Array.isArray(m)&&m.length==3){var S=m;if(S[0]==0){e:if(!d.v){if(d.g)if(d.g.F+3e3<o.F)pi(d),di(d);else break e;ao(d),Ne(18)}}else d.xa=S[1],0<d.xa-d.K&&S[2]<37500&&d.F&&d.A==0&&!d.C&&(d.C=rr(h(d.Va,d),6e3));jc(d.h)<=1&&d.ta&&(d.ta=void 0)}else Xt(d,11)}else if((o.L||d.g==o)&&pi(d),!I(l))for(S=d.Ba.g.parse(l),l=0;l<S.length;l++){let ee=S[l];const _e=ee[0];if(!(_e<=d.K))if(d.K=_e,ee=ee[1],d.I==2)if(ee[0]=="c"){d.M=ee[1],d.ba=ee[2];const Xe=ee[3];Xe!=null&&(d.ka=Xe,d.j.info("VER="+d.ka));const Zt=ee[4];Zt!=null&&(d.za=Zt,d.j.info("SVER="+d.za));const bt=ee[5];bt!=null&&typeof bt=="number"&&bt>0&&(m=1.5*bt,d.O=m,d.j.info("backChannelRequestTimeoutMs_="+m)),m=d;const vt=o.g;if(vt){const gi=vt.g?vt.g.getResponseHeader("X-Client-Wire-Protocol"):null;if(gi){var k=m.h;k.g||gi.indexOf("spdy")==-1&&gi.indexOf("quic")==-1&&gi.indexOf("h2")==-1||(k.j=k.l,k.g=new Set,k.h&&(no(k,k.h),k.h=null))}if(m.G){const lo=vt.g?vt.g.getResponseHeader("X-HTTP-Session-Id"):null;lo&&(m.wa=lo,te(m.J,m.G,lo))}}d.I=3,d.l&&d.l.ra(),d.aa&&(d.T=Date.now()-o.F,d.j.info("Handshake RTT: "+d.T+"ms")),m=d;var M=o;if(m.na=dl(m,m.L?m.ba:null,m.W),M.L){Gc(m.h,M);var K=M,fe=m.O;fe&&(K.H=fe),K.D&&(Zs(K),ci(K)),m.g=M}else al(m);d.i.length>0&&fi(d)}else ee[0]!="stop"&&ee[0]!="close"||Xt(d,7);else d.I==3&&(ee[0]=="stop"||ee[0]=="close"?ee[0]=="stop"?Xt(d,7):oo(d):ee[0]!="noop"&&d.l&&d.l.qa(ee),d.A=0)}}nr(4)}catch{}}var zm=class{constructor(o,l){this.g=o,this.map=l}};function Fc(o){this.l=o||10,a.PerformanceNavigationTiming?(o=a.performance.getEntriesByType("navigation"),o=o.length>0&&(o[0].nextHopProtocol=="hq"||o[0].nextHopProtocol=="h2")):o=!!(a.chrome&&a.chrome.loadTimes&&a.chrome.loadTimes()&&a.chrome.loadTimes().wasFetchedViaSpdy),this.j=o?this.l:1,this.g=null,this.j>1&&(this.g=new Set),this.h=null,this.i=[]}function Bc(o){return o.h?!0:o.g?o.g.size>=o.j:!1}function jc(o){return o.h?1:o.g?o.g.size:0}function to(o,l){return o.h?o.h==l:o.g?o.g.has(l):!1}function no(o,l){o.g?o.g.add(l):o.h=l}function Gc(o,l){o.h&&o.h==l?o.h=null:o.g&&o.g.has(l)&&o.g.delete(l)}Fc.prototype.cancel=function(){if(this.i=qc(this),this.h)this.h.cancel(),this.h=null;else if(this.g&&this.g.size!==0){for(const o of this.g.values())o.cancel();this.g.clear()}};function qc(o){if(o.h!=null)return o.i.concat(o.h.G);if(o.g!=null&&o.g.size!==0){let l=o.i;for(const d of o.g.values())l=l.concat(d.G);return l}return y(o.i)}var $c=RegExp("^(?:([^:/?#.]+):)?(?://(?:([^\\\\/?#]*)@)?([^\\\\/?#]*?)(?::([0-9]+))?(?=[\\\\/?#]|$))?([^?#]+)?(?:\\?([^#]*))?(?:#([\\s\\S]*))?$");function Km(o,l){if(o){o=o.split("&");for(let d=0;d<o.length;d++){const m=o[d].indexOf("=");let S,k=null;m>=0?(S=o[d].substring(0,m),k=o[d].substring(m+1)):S=o[d],l(S,k?decodeURIComponent(k.replace(/\+/g," ")):"")}}}function Tt(o){this.g=this.o=this.j="",this.u=null,this.m=this.h="",this.l=!1;let l;o instanceof Tt?(this.l=o.l,ar(this,o.j),this.o=o.o,this.g=o.g,cr(this,o.u),this.h=o.h,ro(this,Qc(o.i)),this.m=o.m):o&&(l=String(o).match($c))?(this.l=!1,ar(this,l[1]||"",!0),this.o=lr(l[2]||""),this.g=lr(l[3]||"",!0),cr(this,l[4]),this.h=lr(l[5]||"",!0),ro(this,l[6]||"",!0),this.m=lr(l[7]||"")):(this.l=!1,this.i=new hr(null,this.l))}Tt.prototype.toString=function(){const o=[];var l=this.j;l&&o.push(ur(l,Hc,!0),":");var d=this.g;return(d||l=="file")&&(o.push("//"),(l=this.o)&&o.push(ur(l,Hc,!0),"@"),o.push(sr(d).replace(/%25([0-9a-fA-F]{2})/g,"%$1")),d=this.u,d!=null&&o.push(":",String(d))),(d=this.h)&&(this.g&&d.charAt(0)!="/"&&o.push("/"),o.push(ur(d,d.charAt(0)=="/"?Qm:Ym,!0))),(d=this.i.toString())&&o.push("?",d),(d=this.m)&&o.push("#",ur(d,Xm)),o.join("")},Tt.prototype.resolve=function(o){const l=Je(this);let d=!!o.j;d?ar(l,o.j):d=!!o.o,d?l.o=o.o:d=!!o.g,d?l.g=o.g:d=o.u!=null;var m=o.h;if(d)cr(l,o.u);else if(d=!!o.h){if(m.charAt(0)!="/")if(this.g&&!this.h)m="/"+m;else{var S=l.h.lastIndexOf("/");S!=-1&&(m=l.h.slice(0,S+1)+m)}if(S=m,S==".."||S==".")m="";else if(S.indexOf("./")!=-1||S.indexOf("/.")!=-1){m=S.lastIndexOf("/",0)==0,S=S.split("/");const k=[];for(let M=0;M<S.length;){const K=S[M++];K=="."?m&&M==S.length&&k.push(""):K==".."?((k.length>1||k.length==1&&k[0]!="")&&k.pop(),m&&M==S.length&&k.push("")):(k.push(K),m=!0)}m=k.join("/")}else m=S}return d?l.h=m:d=o.i.toString()!=="",d?ro(l,Qc(o.i)):d=!!o.m,d&&(l.m=o.m),l};function Je(o){return new Tt(o)}function ar(o,l,d){o.j=d?lr(l,!0):l,o.j&&(o.j=o.j.replace(/:$/,""))}function cr(o,l){if(l){if(l=Number(l),isNaN(l)||l<0)throw Error("Bad port number "+l);o.u=l}else o.u=null}function ro(o,l,d){l instanceof hr?(o.i=l,Zm(o.i,o.l)):(d||(l=ur(l,Jm)),o.i=new hr(l,o.l))}function te(o,l,d){o.i.set(l,d)}function li(o){return te(o,"zx",Math.floor(Math.random()*2147483648).toString(36)+Math.abs(Math.floor(Math.random()*2147483648)^Date.now()).toString(36)),o}function lr(o,l){return o?l?decodeURI(o.replace(/%25/g,"%2525")):decodeURIComponent(o):""}function ur(o,l,d){return typeof o=="string"?(o=encodeURI(o).replace(l,Wm),d&&(o=o.replace(/%25([0-9a-fA-F]{2})/g,"%$1")),o):null}function Wm(o){return o=o.charCodeAt(0),"%"+(o>>4&15).toString(16)+(o&15).toString(16)}var Hc=/[#\/\?@]/g,Ym=/[#\?:]/g,Qm=/[#\?]/g,Jm=/[#\?@]/g,Xm=/#/g;function hr(o,l){this.h=this.g=null,this.i=o||null,this.j=!!l}function Jt(o){o.g||(o.g=new Map,o.h=0,o.i&&Km(o.i,function(l,d){o.add(decodeURIComponent(l.replace(/\+/g," ")),d)}))}n=hr.prototype,n.add=function(o,l){Jt(this),this.i=null,o=yn(this,o);let d=this.g.get(o);return d||this.g.set(o,d=[]),d.push(l),this.h+=1,this};function zc(o,l){Jt(o),l=yn(o,l),o.g.has(l)&&(o.i=null,o.h-=o.g.get(l).length,o.g.delete(l))}function Kc(o,l){return Jt(o),l=yn(o,l),o.g.has(l)}n.forEach=function(o,l){Jt(this),this.g.forEach(function(d,m){d.forEach(function(S){o.call(l,S,m,this)},this)},this)};function Wc(o,l){Jt(o);let d=[];if(typeof l=="string")Kc(o,l)&&(d=d.concat(o.g.get(yn(o,l))));else for(o=Array.from(o.g.values()),l=0;l<o.length;l++)d=d.concat(o[l]);return d}n.set=function(o,l){return Jt(this),this.i=null,o=yn(this,o),Kc(this,o)&&(this.h-=this.g.get(o).length),this.g.set(o,[l]),this.h+=1,this},n.get=function(o,l){return o?(o=Wc(this,o),o.length>0?String(o[0]):l):l};function Yc(o,l,d){zc(o,l),d.length>0&&(o.i=null,o.g.set(yn(o,l),y(d)),o.h+=d.length)}n.toString=function(){if(this.i)return this.i;if(!this.g)return"";const o=[],l=Array.from(this.g.keys());for(let m=0;m<l.length;m++){var d=l[m];const S=sr(d);d=Wc(this,d);for(let k=0;k<d.length;k++){let M=S;d[k]!==""&&(M+="="+sr(d[k])),o.push(M)}}return this.i=o.join("&")};function Qc(o){const l=new hr;return l.i=o.i,o.g&&(l.g=new Map(o.g),l.h=o.h),l}function yn(o,l){return l=String(l),o.j&&(l=l.toLowerCase()),l}function Zm(o,l){l&&!o.j&&(Jt(o),o.i=null,o.g.forEach(function(d,m){const S=m.toLowerCase();m!=S&&(zc(this,m),Yc(this,S,d))},o)),o.j=l}function eg(o,l){const d=new ir;if(a.Image){const m=new Image;m.onload=f(wt,d,"TestLoadImage: loaded",!0,l,m),m.onerror=f(wt,d,"TestLoadImage: error",!1,l,m),m.onabort=f(wt,d,"TestLoadImage: abort",!1,l,m),m.ontimeout=f(wt,d,"TestLoadImage: timeout",!1,l,m),a.setTimeout(function(){m.ontimeout&&m.ontimeout()},1e4),m.src=o}else l(!1)}function tg(o,l){const d=new ir,m=new AbortController,S=setTimeout(()=>{m.abort(),wt(d,"TestPingServer: timeout",!1,l)},1e4);fetch(o,{signal:m.signal}).then(k=>{clearTimeout(S),k.ok?wt(d,"TestPingServer: ok",!0,l):wt(d,"TestPingServer: server error",!1,l)}).catch(()=>{clearTimeout(S),wt(d,"TestPingServer: error",!1,l)})}function wt(o,l,d,m,S){try{S&&(S.onload=null,S.onerror=null,S.onabort=null,S.ontimeout=null),m(d)}catch{}}function ng(){this.g=new xm}function io(o){this.i=o.Sb||null,this.h=o.ab||!1}p(io,Sc),io.prototype.g=function(){return new ui(this.i,this.h)};function ui(o,l){Se.call(this),this.H=o,this.o=l,this.m=void 0,this.status=this.readyState=0,this.responseType=this.responseText=this.response=this.statusText="",this.onreadystatechange=null,this.A=new Headers,this.h=null,this.F="GET",this.D="",this.g=!1,this.B=this.j=this.l=null,this.v=new AbortController}p(ui,Se),n=ui.prototype,n.open=function(o,l){if(this.readyState!=0)throw this.abort(),Error("Error reopening a connection");this.F=o,this.D=l,this.readyState=1,fr(this)},n.send=function(o){if(this.readyState!=1)throw this.abort(),Error("need to call open() first. ");if(this.v.signal.aborted)throw this.abort(),Error("Request was aborted.");this.g=!0;const l={headers:this.A,method:this.F,credentials:this.m,cache:void 0,signal:this.v.signal};o&&(l.body=o),(this.H||a).fetch(new Request(this.D,l)).then(this.Pa.bind(this),this.ga.bind(this))},n.abort=function(){this.response=this.responseText="",this.A=new Headers,this.status=0,this.v.abort(),this.j&&this.j.cancel("Request was aborted.").catch(()=>{}),this.readyState>=1&&this.g&&this.readyState!=4&&(this.g=!1,dr(this)),this.readyState=0},n.Pa=function(o){if(this.g&&(this.l=o,this.h||(this.status=this.l.status,this.statusText=this.l.statusText,this.h=o.headers,this.readyState=2,fr(this)),this.g&&(this.readyState=3,fr(this),this.g)))if(this.responseType==="arraybuffer")o.arrayBuffer().then(this.Na.bind(this),this.ga.bind(this));else if(typeof a.ReadableStream<"u"&&"body"in o){if(this.j=o.body.getReader(),this.o){if(this.responseType)throw Error('responseType must be empty for "streamBinaryChunks" mode responses.');this.response=[]}else this.response=this.responseText="",this.B=new TextDecoder;Jc(this)}else o.text().then(this.Oa.bind(this),this.ga.bind(this))};function Jc(o){o.j.read().then(o.Ma.bind(o)).catch(o.ga.bind(o))}n.Ma=function(o){if(this.g){if(this.o&&o.value)this.response.push(o.value);else if(!this.o){var l=o.value?o.value:new Uint8Array(0);(l=this.B.decode(l,{stream:!o.done}))&&(this.response=this.responseText+=l)}o.done?dr(this):fr(this),this.readyState==3&&Jc(this)}},n.Oa=function(o){this.g&&(this.response=this.responseText=o,dr(this))},n.Na=function(o){this.g&&(this.response=o,dr(this))},n.ga=function(){this.g&&dr(this)};function dr(o){o.readyState=4,o.l=null,o.j=null,o.B=null,fr(o)}n.setRequestHeader=function(o,l){this.A.append(o,l)},n.getResponseHeader=function(o){return this.h&&this.h.get(o.toLowerCase())||""},n.getAllResponseHeaders=function(){if(!this.h)return"";const o=[],l=this.h.entries();for(var d=l.next();!d.done;)d=d.value,o.push(d[0]+": "+d[1]),d=l.next();return o.join(`\r
`)};function fr(o){o.onreadystatechange&&o.onreadystatechange.call(o)}Object.defineProperty(ui.prototype,"withCredentials",{get:function(){return this.m==="include"},set:function(o){this.m=o?"include":"same-origin"}});function Xc(o){let l="";return ri(o,function(d,m){l+=m,l+=":",l+=d,l+=`\r
`}),l}function so(o,l,d){e:{for(m in d){var m=!1;break e}m=!0}m||(d=Xc(d),typeof o=="string"?d!=null&&sr(d):te(o,l,d))}function oe(o){Se.call(this),this.headers=new Map,this.L=o||null,this.h=!1,this.g=null,this.D="",this.o=0,this.l="",this.j=this.B=this.v=this.A=!1,this.m=null,this.F="",this.H=!1}p(oe,Se);var rg=/^https?$/i,ig=["POST","PUT"];n=oe.prototype,n.Fa=function(o){this.H=o},n.ea=function(o,l,d,m){if(this.g)throw Error("[goog.net.XhrIo] Object is active with another request="+this.D+"; newUri="+o);l=l?l.toUpperCase():"GET",this.D=o,this.l="",this.o=0,this.A=!1,this.h=!0,this.g=this.L?this.L.g():Dc.g(),this.g.onreadystatechange=g(h(this.Ca,this));try{this.B=!0,this.g.open(l,String(o),!0),this.B=!1}catch(k){Zc(this,k);return}if(o=d||"",d=new Map(this.headers),m)if(Object.getPrototypeOf(m)===Object.prototype)for(var S in m)d.set(S,m[S]);else if(typeof m.keys=="function"&&typeof m.get=="function")for(const k of m.keys())d.set(k,m.get(k));else throw Error("Unknown input type for opt_headers: "+String(m));m=Array.from(d.keys()).find(k=>k.toLowerCase()=="content-type"),S=a.FormData&&o instanceof a.FormData,!(Array.prototype.indexOf.call(ig,l,void 0)>=0)||m||S||d.set("Content-Type","application/x-www-form-urlencoded;charset=utf-8");for(const[k,M]of d)this.g.setRequestHeader(k,M);this.F&&(this.g.responseType=this.F),"withCredentials"in this.g&&this.g.withCredentials!==this.H&&(this.g.withCredentials=this.H);try{this.m&&(clearTimeout(this.m),this.m=null),this.v=!0,this.g.send(o),this.v=!1}catch(k){Zc(this,k)}};function Zc(o,l){o.h=!1,o.g&&(o.j=!0,o.g.abort(),o.j=!1),o.l=l,o.o=5,el(o),hi(o)}function el(o){o.A||(o.A=!0,ke(o,"complete"),ke(o,"error"))}n.abort=function(o){this.g&&this.h&&(this.h=!1,this.j=!0,this.g.abort(),this.j=!1,this.o=o||7,ke(this,"complete"),ke(this,"abort"),hi(this))},n.N=function(){this.g&&(this.h&&(this.h=!1,this.j=!0,this.g.abort(),this.j=!1),hi(this,!0)),oe.Z.N.call(this)},n.Ca=function(){this.u||(this.B||this.v||this.j?tl(this):this.Xa())},n.Xa=function(){tl(this)};function tl(o){if(o.h&&typeof s<"u"){if(o.v&&At(o)==4)setTimeout(o.Ca.bind(o),0);else if(ke(o,"readystatechange"),At(o)==4){o.h=!1;try{const k=o.ca();e:switch(k){case 200:case 201:case 202:case 204:case 206:case 304:case 1223:var l=!0;break e;default:l=!1}var d;if(!(d=l)){var m;if(m=k===0){let M=String(o.D).match($c)[1]||null;!M&&a.self&&a.self.location&&(M=a.self.location.protocol.slice(0,-1)),m=!rg.test(M?M.toLowerCase():"")}d=m}if(d)ke(o,"complete"),ke(o,"success");else{o.o=6;try{var S=At(o)>2?o.g.statusText:""}catch{S=""}o.l=S+" ["+o.ca()+"]",el(o)}}finally{hi(o)}}}}function hi(o,l){if(o.g){o.m&&(clearTimeout(o.m),o.m=null);const d=o.g;o.g=null,l||ke(o,"ready");try{d.onreadystatechange=null}catch{}}}n.isActive=function(){return!!this.g};function At(o){return o.g?o.g.readyState:0}n.ca=function(){try{return At(this)>2?this.g.status:-1}catch{return-1}},n.la=function(){try{return this.g?this.g.responseText:""}catch{return""}},n.La=function(o){if(this.g){var l=this.g.responseText;return o&&l.indexOf(o)==0&&(l=l.substring(o.length)),Um(l)}};function nl(o){try{if(!o.g)return null;if("response"in o.g)return o.g.response;switch(o.F){case"":case"text":return o.g.responseText;case"arraybuffer":if("mozResponseArrayBuffer"in o.g)return o.g.mozResponseArrayBuffer}return null}catch{return null}}function sg(o){const l={};o=(o.g&&At(o)>=2&&o.g.getAllResponseHeaders()||"").split(`\r
`);for(let m=0;m<o.length;m++){if(I(o[m]))continue;var d=qm(o[m]);const S=d[0];if(d=d[1],typeof d!="string")continue;d=d.trim();const k=l[S]||[];l[S]=k,k.push(d)}Nm(l,function(m){return m.join(", ")})}n.ya=function(){return this.o},n.Ha=function(){return typeof this.l=="string"?this.l:String(this.l)};function pr(o,l,d){return d&&d.internalChannelParams&&d.internalChannelParams[o]||l}function rl(o){this.za=0,this.i=[],this.j=new ir,this.ba=this.na=this.J=this.W=this.g=this.wa=this.G=this.H=this.u=this.U=this.o=null,this.Ya=this.V=0,this.Sa=pr("failFast",!1,o),this.F=this.C=this.v=this.m=this.l=null,this.X=!0,this.xa=this.K=-1,this.Y=this.A=this.D=0,this.Qa=pr("baseRetryDelayMs",5e3,o),this.Za=pr("retryDelaySeedMs",1e4,o),this.Ta=pr("forwardChannelMaxRetries",2,o),this.va=pr("forwardChannelRequestTimeoutMs",2e4,o),this.ma=o&&o.xmlHttpFactory||void 0,this.Ua=o&&o.Rb||void 0,this.Aa=o&&o.useFetchStreams||!1,this.O=void 0,this.L=o&&o.supportsCrossDomainXhr||!1,this.M="",this.h=new Fc(o&&o.concurrentRequestLimit),this.Ba=new ng,this.S=o&&o.fastHandshake||!1,this.R=o&&o.encodeInitMessageHeaders||!1,this.S&&this.R&&(this.R=!1),this.Ra=o&&o.Pb||!1,o&&o.ua&&this.j.ua(),o&&o.forceLongPolling&&(this.X=!1),this.aa=!this.S&&this.X&&o&&o.detectBufferingProxy||!1,this.ia=void 0,o&&o.longPollingTimeout&&o.longPollingTimeout>0&&(this.ia=o.longPollingTimeout),this.ta=void 0,this.T=0,this.P=!1,this.ja=this.B=null}n=rl.prototype,n.ka=8,n.I=1,n.connect=function(o,l,d,m){Ne(0),this.W=o,this.H=l||{},d&&m!==void 0&&(this.H.OSID=d,this.H.OAID=m),this.F=this.X,this.J=dl(this,null,this.W),fi(this)};function oo(o){if(il(o),o.I==3){var l=o.V++,d=Je(o.J);if(te(d,"SID",o.M),te(d,"RID",l),te(d,"TYPE","terminate"),mr(o,d),l=new It(o,o.j,l),l.M=2,l.A=li(Je(d)),d=!1,a.navigator&&a.navigator.sendBeacon)try{d=a.navigator.sendBeacon(l.A.toString(),"")}catch{}!d&&a.Image&&(new Image().src=l.A,d=!0),d||(l.g=fl(l.j,null),l.g.ea(l.A)),l.F=Date.now(),ci(l)}hl(o)}function di(o){o.g&&(co(o),o.g.cancel(),o.g=null)}function il(o){di(o),o.v&&(a.clearTimeout(o.v),o.v=null),pi(o),o.h.cancel(),o.m&&(typeof o.m=="number"&&a.clearTimeout(o.m),o.m=null)}function fi(o){if(!Bc(o.h)&&!o.m){o.m=!0;var l=o.Ea;B||_(),F||(B(),F=!0),T.add(l,o),o.D=0}}function og(o,l){return jc(o.h)>=o.h.j-(o.m?1:0)?!1:o.m?(o.i=l.G.concat(o.i),!0):o.I==1||o.I==2||o.D>=(o.Sa?0:o.Ta)?!1:(o.m=rr(h(o.Ea,o,l),ul(o,o.D)),o.D++,!0)}n.Ea=function(o){if(this.m)if(this.m=null,this.I==1){if(!o){this.V=Math.floor(Math.random()*1e5),o=this.V++;const S=new It(this,this.j,o);let k=this.o;if(this.U&&(k?(k=gc(k),yc(k,this.U)):k=this.U),this.u!==null||this.R||(S.J=k,k=null),this.S)e:{for(var l=0,d=0;d<this.i.length;d++){t:{var m=this.i[d];if("__data__"in m.map&&(m=m.map.__data__,typeof m=="string")){m=m.length;break t}m=void 0}if(m===void 0)break;if(l+=m,l>4096){l=d;break e}if(l===4096||d===this.i.length-1){l=d+1;break e}}l=1e3}else l=1e3;l=ol(this,S,l),d=Je(this.J),te(d,"RID",o),te(d,"CVER",22),this.G&&te(d,"X-HTTP-Session-Id",this.G),mr(this,d),k&&(this.R?l="headers="+sr(Xc(k))+"&"+l:this.u&&so(d,this.u,k)),no(this.h,S),this.Ra&&te(d,"TYPE","init"),this.S?(te(d,"$req",l),te(d,"SID","null"),S.U=!0,Xs(S,d,null)):Xs(S,d,l),this.I=2}}else this.I==3&&(o?sl(this,o):this.i.length==0||Bc(this.h)||sl(this))};function sl(o,l){var d;l?d=l.l:d=o.V++;const m=Je(o.J);te(m,"SID",o.M),te(m,"RID",d),te(m,"AID",o.K),mr(o,m),o.u&&o.o&&so(m,o.u,o.o),d=new It(o,o.j,d,o.D+1),o.u===null&&(d.J=o.o),l&&(o.i=l.G.concat(o.i)),l=ol(o,d,1e3),d.H=Math.round(o.va*.5)+Math.round(o.va*.5*Math.random()),no(o.h,d),Xs(d,m,l)}function mr(o,l){o.H&&ri(o.H,function(d,m){te(l,m,d)}),o.l&&ri({},function(d,m){te(l,m,d)})}function ol(o,l,d){d=Math.min(o.i.length,d);const m=o.l?h(o.l.Ka,o.l,o):null;e:{var S=o.i;let K=-1;for(;;){const fe=["count="+d];K==-1?d>0?(K=S[0].g,fe.push("ofs="+K)):K=0:fe.push("ofs="+K);let ee=!0;for(let _e=0;_e<d;_e++){var k=S[_e].g;const Xe=S[_e].map;if(k-=K,k<0)K=Math.max(0,S[_e].g-100),ee=!1;else try{k="req"+k+"_"||"";try{var M=Xe instanceof Map?Xe:Object.entries(Xe);for(const[Zt,bt]of M){let vt=bt;c(bt)&&(vt=Ks(bt)),fe.push(k+Zt+"="+encodeURIComponent(vt))}}catch(Zt){throw fe.push(k+"type="+encodeURIComponent("_badmap")),Zt}}catch{m&&m(Xe)}}if(ee){M=fe.join("&");break e}}M=void 0}return o=o.i.splice(0,d),l.G=o,M}function al(o){if(!o.g&&!o.v){o.Y=1;var l=o.Da;B||_(),F||(B(),F=!0),T.add(l,o),o.A=0}}function ao(o){return o.g||o.v||o.A>=3?!1:(o.Y++,o.v=rr(h(o.Da,o),ul(o,o.A)),o.A++,!0)}n.Da=function(){if(this.v=null,cl(this),this.aa&&!(this.P||this.g==null||this.T<=0)){var o=4*this.T;this.j.info("BP detection timer enabled: "+o),this.B=rr(h(this.Wa,this),o)}},n.Wa=function(){this.B&&(this.B=null,this.j.info("BP detection timeout reached."),this.j.info("Buffering proxy detected and switch to long-polling!"),this.F=!1,this.P=!0,Ne(10),di(this),cl(this))};function co(o){o.B!=null&&(a.clearTimeout(o.B),o.B=null)}function cl(o){o.g=new It(o,o.j,"rpc",o.Y),o.u===null&&(o.g.J=o.o),o.g.P=0;var l=Je(o.na);te(l,"RID","rpc"),te(l,"SID",o.M),te(l,"AID",o.K),te(l,"CI",o.F?"0":"1"),!o.F&&o.ia&&te(l,"TO",o.ia),te(l,"TYPE","xmlhttp"),mr(o,l),o.u&&o.o&&so(l,o.u,o.o),o.O&&(o.g.H=o.O);var d=o.g;o=o.ba,d.M=1,d.A=li(Je(l)),d.u=null,d.R=!0,Mc(d,o)}n.Va=function(){this.C!=null&&(this.C=null,di(this),ao(this),Ne(19))};function pi(o){o.C!=null&&(a.clearTimeout(o.C),o.C=null)}function ll(o,l){var d=null;if(o.g==l){pi(o),co(o),o.g=null;var m=2}else if(to(o.h,l))d=l.G,Gc(o.h,l),m=1;else return;if(o.I!=0){if(l.o)if(m==1){d=l.u?l.u.length:0,l=Date.now()-l.F;var S=o.D;m=oi(),ke(m,new Nc(m,d)),fi(o)}else al(o);else if(S=l.m,S==3||S==0&&l.X>0||!(m==1&&og(o,l)||m==2&&ao(o)))switch(d&&d.length>0&&(l=o.h,l.i=l.i.concat(d)),S){case 1:Xt(o,5);break;case 4:Xt(o,10);break;case 3:Xt(o,6);break;default:Xt(o,2)}}}function ul(o,l){let d=o.Qa+Math.floor(Math.random()*o.Za);return o.isActive()||(d*=2),d*l}function Xt(o,l){if(o.j.info("Error code "+l),l==2){var d=h(o.bb,o),m=o.Ua;const S=!m;m=new Tt(m||"//www.google.com/images/cleardot.gif"),a.location&&a.location.protocol=="http"||ar(m,"https"),li(m),S?eg(m.toString(),d):tg(m.toString(),d)}else Ne(2);o.I=0,o.l&&o.l.pa(l),hl(o),il(o)}n.bb=function(o){o?(this.j.info("Successfully pinged google.com"),Ne(2)):(this.j.info("Failed to ping google.com"),Ne(1))};function hl(o){if(o.I=0,o.ja=[],o.l){const l=qc(o.h);(l.length!=0||o.i.length!=0)&&(P(o.ja,l),P(o.ja,o.i),o.h.i.length=0,y(o.i),o.i.length=0),o.l.oa()}}function dl(o,l,d){var m=d instanceof Tt?Je(d):new Tt(d);if(m.g!="")l&&(m.g=l+"."+m.g),cr(m,m.u);else{var S=a.location;m=S.protocol,l=l?l+"."+S.hostname:S.hostname,S=+S.port;const k=new Tt(null);m&&ar(k,m),l&&(k.g=l),S&&cr(k,S),d&&(k.h=d),m=k}return d=o.G,l=o.wa,d&&l&&te(m,d,l),te(m,"VER",o.ka),mr(o,m),m}function fl(o,l,d){if(l&&!o.L)throw Error("Can't create secondary domain capable XhrIo object.");return l=o.Aa&&!o.ma?new oe(new io({ab:d})):new oe(o.ma),l.Fa(o.L),l}n.isActive=function(){return!!this.l&&this.l.isActive(this)};function pl(){}n=pl.prototype,n.ra=function(){},n.qa=function(){},n.pa=function(){},n.oa=function(){},n.isActive=function(){return!0},n.Ka=function(){};function mi(){}mi.prototype.g=function(o,l){return new Ue(o,l)};function Ue(o,l){Se.call(this),this.g=new rl(l),this.l=o,this.h=l&&l.messageUrlParams||null,o=l&&l.messageHeaders||null,l&&l.clientProtocolHeaderRequired&&(o?o["X-Client-Protocol"]="webchannel":o={"X-Client-Protocol":"webchannel"}),this.g.o=o,o=l&&l.initMessageHeaders||null,l&&l.messageContentType&&(o?o["X-WebChannel-Content-Type"]=l.messageContentType:o={"X-WebChannel-Content-Type":l.messageContentType}),l&&l.sa&&(o?o["X-WebChannel-Client-Profile"]=l.sa:o={"X-WebChannel-Client-Profile":l.sa}),this.g.U=o,(o=l&&l.Qb)&&!I(o)&&(this.g.u=o),this.A=l&&l.supportsCrossDomainXhr||!1,this.v=l&&l.sendRawJson||!1,(l=l&&l.httpSessionIdParam)&&!I(l)&&(this.g.G=l,o=this.h,o!==null&&l in o&&(o=this.h,l in o&&delete o[l])),this.j=new En(this)}p(Ue,Se),Ue.prototype.m=function(){this.g.l=this.j,this.A&&(this.g.L=!0),this.g.connect(this.l,this.h||void 0)},Ue.prototype.close=function(){oo(this.g)},Ue.prototype.o=function(o){var l=this.g;if(typeof o=="string"){var d={};d.__data__=o,o=d}else this.v&&(d={},d.__data__=Ks(o),o=d);l.i.push(new zm(l.Ya++,o)),l.I==3&&fi(l)},Ue.prototype.N=function(){this.g.l=null,delete this.j,oo(this.g),delete this.g,Ue.Z.N.call(this)};function ml(o){Ws.call(this),o.__headers__&&(this.headers=o.__headers__,this.statusCode=o.__status__,delete o.__headers__,delete o.__status__);var l=o.__sm__;if(l){e:{for(const d in l){o=d;break e}o=void 0}(this.i=o)&&(o=this.i,l=l!==null&&o in l?l[o]:void 0),this.data=l}else this.data=o}p(ml,Ws);function gl(){Ys.call(this),this.status=1}p(gl,Ys);function En(o){this.g=o}p(En,pl),En.prototype.ra=function(){ke(this.g,"a")},En.prototype.qa=function(o){ke(this.g,new ml(o))},En.prototype.pa=function(o){ke(this.g,new gl)},En.prototype.oa=function(){ke(this.g,"b")},mi.prototype.createWebChannel=mi.prototype.g,Ue.prototype.send=Ue.prototype.o,Ue.prototype.open=Ue.prototype.m,Ue.prototype.close=Ue.prototype.close,Kf=function(){return new mi},zf=function(){return oi()},Hf=Yt,Ko={jb:0,mb:1,nb:2,Hb:3,Mb:4,Jb:5,Kb:6,Ib:7,Gb:8,Lb:9,PROXY:10,NOPROXY:11,Eb:12,Ab:13,Bb:14,zb:15,Cb:16,Db:17,fb:18,eb:19,gb:20},ai.NO_ERROR=0,ai.TIMEOUT=8,ai.HTTP_ERROR=6,Mi=ai,Oc.COMPLETE="complete",$f=Oc,Rc.EventType=tr,tr.OPEN="a",tr.CLOSE="b",tr.ERROR="c",tr.MESSAGE="d",Se.prototype.listen=Se.prototype.J,yr=Rc,oe.prototype.listenOnce=oe.prototype.K,oe.prototype.getLastError=oe.prototype.Ha,oe.prototype.getLastErrorCode=oe.prototype.ya,oe.prototype.getStatus=oe.prototype.ca,oe.prototype.getResponseJson=oe.prototype.La,oe.prototype.getResponseText=oe.prototype.la,oe.prototype.send=oe.prototype.ea,oe.prototype.setWithCredentials=oe.prototype.Fa,qf=oe}).apply(typeof Ri<"u"?Ri:typeof self<"u"?self:typeof window<"u"?window:{});const Ih="@firebase/firestore",Th="4.9.3";/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Pe{constructor(e){this.uid=e}isAuthenticated(){return this.uid!=null}toKey(){return this.isAuthenticated()?"uid:"+this.uid:"anonymous-user"}isEqual(e){return e.uid===this.uid}}Pe.UNAUTHENTICATED=new Pe(null),Pe.GOOGLE_CREDENTIALS=new Pe("google-credentials-uid"),Pe.FIRST_PARTY=new Pe("first-party-uid"),Pe.MOCK_USER=new Pe("mock-user");/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */let Yn="12.7.0";/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const dn=new Ta("@firebase/firestore");function bn(){return dn.logLevel}function x(n,...e){if(dn.logLevel<=W.DEBUG){const t=e.map(La);dn.debug(`Firestore (${Yn}): ${n}`,...t)}}function _t(n,...e){if(dn.logLevel<=W.ERROR){const t=e.map(La);dn.error(`Firestore (${Yn}): ${n}`,...t)}}function Bn(n,...e){if(dn.logLevel<=W.WARN){const t=e.map(La);dn.warn(`Firestore (${Yn}): ${n}`,...t)}}function La(n){if(typeof n=="string")return n;try{/**
* @license
* Copyright 2020 Google LLC
*
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
*   http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
*/return(function(t){return JSON.stringify(t)})(n)}catch{return n}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function G(n,e,t){let r="Unexpected state";typeof e=="string"?r=e:t=e,Wf(n,r,t)}function Wf(n,e,t){let r=`FIRESTORE (${Yn}) INTERNAL ASSERTION FAILED: ${e} (ID: ${n.toString(16)})`;if(t!==void 0)try{r+=" CONTEXT: "+JSON.stringify(t)}catch{r+=" CONTEXT: "+t}throw _t(r),new Error(r)}function X(n,e,t,r){let i="Unexpected state";typeof t=="string"?i=t:r=t,n||Wf(e,i,r)}function z(n,e){return n}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const D={OK:"ok",CANCELLED:"cancelled",UNKNOWN:"unknown",INVALID_ARGUMENT:"invalid-argument",DEADLINE_EXCEEDED:"deadline-exceeded",NOT_FOUND:"not-found",ALREADY_EXISTS:"already-exists",PERMISSION_DENIED:"permission-denied",UNAUTHENTICATED:"unauthenticated",RESOURCE_EXHAUSTED:"resource-exhausted",FAILED_PRECONDITION:"failed-precondition",ABORTED:"aborted",OUT_OF_RANGE:"out-of-range",UNIMPLEMENTED:"unimplemented",INTERNAL:"internal",UNAVAILABLE:"unavailable",DATA_LOSS:"data-loss"};class U extends Et{constructor(e,t){super(e,t),this.code=e,this.message=t,this.toString=()=>`${this.name}: [code=${this.code}]: ${this.message}`}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class pt{constructor(){this.promise=new Promise(((e,t)=>{this.resolve=e,this.reject=t}))}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Yf{constructor(e,t){this.user=t,this.type="OAuth",this.headers=new Map,this.headers.set("Authorization",`Bearer ${e}`)}}class GT{getToken(){return Promise.resolve(null)}invalidateToken(){}start(e,t){e.enqueueRetryable((()=>t(Pe.UNAUTHENTICATED)))}shutdown(){}}class qT{constructor(e){this.token=e,this.changeListener=null}getToken(){return Promise.resolve(this.token)}invalidateToken(){}start(e,t){this.changeListener=t,e.enqueueRetryable((()=>t(this.token.user)))}shutdown(){this.changeListener=null}}class $T{constructor(e){this.t=e,this.currentUser=Pe.UNAUTHENTICATED,this.i=0,this.forceRefresh=!1,this.auth=null}start(e,t){X(this.o===void 0,42304);let r=this.i;const i=u=>this.i!==r?(r=this.i,t(u)):Promise.resolve();let s=new pt;this.o=()=>{this.i++,this.currentUser=this.u(),s.resolve(),s=new pt,e.enqueueRetryable((()=>i(this.currentUser)))};const a=()=>{const u=s;e.enqueueRetryable((async()=>{await u.promise,await i(this.currentUser)}))},c=u=>{x("FirebaseAuthCredentialsProvider","Auth detected"),this.auth=u,this.o&&(this.auth.addAuthTokenListener(this.o),a())};this.t.onInit((u=>c(u))),setTimeout((()=>{if(!this.auth){const u=this.t.getImmediate({optional:!0});u?c(u):(x("FirebaseAuthCredentialsProvider","Auth not yet detected"),s.resolve(),s=new pt)}}),0),a()}getToken(){const e=this.i,t=this.forceRefresh;return this.forceRefresh=!1,this.auth?this.auth.getToken(t).then((r=>this.i!==e?(x("FirebaseAuthCredentialsProvider","getToken aborted due to token change."),this.getToken()):r?(X(typeof r.accessToken=="string",31837,{l:r}),new Yf(r.accessToken,this.currentUser)):null)):Promise.resolve(null)}invalidateToken(){this.forceRefresh=!0}shutdown(){this.auth&&this.o&&this.auth.removeAuthTokenListener(this.o),this.o=void 0}u(){const e=this.auth&&this.auth.getUid();return X(e===null||typeof e=="string",2055,{h:e}),new Pe(e)}}class HT{constructor(e,t,r){this.P=e,this.T=t,this.I=r,this.type="FirstParty",this.user=Pe.FIRST_PARTY,this.A=new Map}R(){return this.I?this.I():null}get headers(){this.A.set("X-Goog-AuthUser",this.P);const e=this.R();return e&&this.A.set("Authorization",e),this.T&&this.A.set("X-Goog-Iam-Authorization-Token",this.T),this.A}}class zT{constructor(e,t,r){this.P=e,this.T=t,this.I=r}getToken(){return Promise.resolve(new HT(this.P,this.T,this.I))}start(e,t){e.enqueueRetryable((()=>t(Pe.FIRST_PARTY)))}shutdown(){}invalidateToken(){}}class wh{constructor(e){this.value=e,this.type="AppCheck",this.headers=new Map,e&&e.length>0&&this.headers.set("x-firebase-appcheck",this.value)}}class KT{constructor(e,t){this.V=t,this.forceRefresh=!1,this.appCheck=null,this.m=null,this.p=null,qe(e)&&e.settings.appCheckToken&&(this.p=e.settings.appCheckToken)}start(e,t){X(this.o===void 0,3512);const r=s=>{s.error!=null&&x("FirebaseAppCheckTokenProvider",`Error getting App Check token; using placeholder token instead. Error: ${s.error.message}`);const a=s.token!==this.m;return this.m=s.token,x("FirebaseAppCheckTokenProvider",`Received ${a?"new":"existing"} token.`),a?t(s.token):Promise.resolve()};this.o=s=>{e.enqueueRetryable((()=>r(s)))};const i=s=>{x("FirebaseAppCheckTokenProvider","AppCheck detected"),this.appCheck=s,this.o&&this.appCheck.addTokenListener(this.o)};this.V.onInit((s=>i(s))),setTimeout((()=>{if(!this.appCheck){const s=this.V.getImmediate({optional:!0});s?i(s):x("FirebaseAppCheckTokenProvider","AppCheck not yet detected")}}),0)}getToken(){if(this.p)return Promise.resolve(new wh(this.p));const e=this.forceRefresh;return this.forceRefresh=!1,this.appCheck?this.appCheck.getToken(e).then((t=>t?(X(typeof t.token=="string",44558,{tokenResult:t}),this.m=t.token,new wh(t.token)):null)):Promise.resolve(null)}invalidateToken(){this.forceRefresh=!0}shutdown(){this.appCheck&&this.o&&this.appCheck.removeTokenListener(this.o),this.o=void 0}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function WT(n){const e=typeof self<"u"&&(self.crypto||self.msCrypto),t=new Uint8Array(n);if(e&&typeof e.getRandomValues=="function")e.getRandomValues(t);else for(let r=0;r<n;r++)t[r]=Math.floor(256*Math.random());return t}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Va{static newId(){const e="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789",t=62*Math.floor(4.129032258064516);let r="";for(;r.length<20;){const i=WT(40);for(let s=0;s<i.length;++s)r.length<20&&i[s]<t&&(r+=e.charAt(i[s]%62))}return r}}function Y(n,e){return n<e?-1:n>e?1:0}function Wo(n,e){const t=Math.min(n.length,e.length);for(let r=0;r<t;r++){const i=n.charAt(r),s=e.charAt(r);if(i!==s)return wo(i)===wo(s)?Y(i,s):wo(i)?1:-1}return Y(n.length,e.length)}const YT=55296,QT=57343;function wo(n){const e=n.charCodeAt(0);return e>=YT&&e<=QT}function jn(n,e,t){return n.length===e.length&&n.every(((r,i)=>t(r,e[i])))}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const Ah="__name__";class Ze{constructor(e,t,r){t===void 0?t=0:t>e.length&&G(637,{offset:t,range:e.length}),r===void 0?r=e.length-t:r>e.length-t&&G(1746,{length:r,range:e.length-t}),this.segments=e,this.offset=t,this.len=r}get length(){return this.len}isEqual(e){return Ze.comparator(this,e)===0}child(e){const t=this.segments.slice(this.offset,this.limit());return e instanceof Ze?e.forEach((r=>{t.push(r)})):t.push(e),this.construct(t)}limit(){return this.offset+this.length}popFirst(e){return e=e===void 0?1:e,this.construct(this.segments,this.offset+e,this.length-e)}popLast(){return this.construct(this.segments,this.offset,this.length-1)}firstSegment(){return this.segments[this.offset]}lastSegment(){return this.get(this.length-1)}get(e){return this.segments[this.offset+e]}isEmpty(){return this.length===0}isPrefixOf(e){if(e.length<this.length)return!1;for(let t=0;t<this.length;t++)if(this.get(t)!==e.get(t))return!1;return!0}isImmediateParentOf(e){if(this.length+1!==e.length)return!1;for(let t=0;t<this.length;t++)if(this.get(t)!==e.get(t))return!1;return!0}forEach(e){for(let t=this.offset,r=this.limit();t<r;t++)e(this.segments[t])}toArray(){return this.segments.slice(this.offset,this.limit())}static comparator(e,t){const r=Math.min(e.length,t.length);for(let i=0;i<r;i++){const s=Ze.compareSegments(e.get(i),t.get(i));if(s!==0)return s}return Y(e.length,t.length)}static compareSegments(e,t){const r=Ze.isNumericId(e),i=Ze.isNumericId(t);return r&&!i?-1:!r&&i?1:r&&i?Ze.extractNumericId(e).compare(Ze.extractNumericId(t)):Wo(e,t)}static isNumericId(e){return e.startsWith("__id")&&e.endsWith("__")}static extractNumericId(e){return xt.fromString(e.substring(4,e.length-2))}}class Z extends Ze{construct(e,t,r){return new Z(e,t,r)}canonicalString(){return this.toArray().join("/")}toString(){return this.canonicalString()}toUriEncodedString(){return this.toArray().map(encodeURIComponent).join("/")}static fromString(...e){const t=[];for(const r of e){if(r.indexOf("//")>=0)throw new U(D.INVALID_ARGUMENT,`Invalid segment (${r}). Paths must not contain // in them.`);t.push(...r.split("/").filter((i=>i.length>0)))}return new Z(t)}static emptyPath(){return new Z([])}}const JT=/^[_a-zA-Z][_a-zA-Z0-9]*$/;class Ae extends Ze{construct(e,t,r){return new Ae(e,t,r)}static isValidIdentifier(e){return JT.test(e)}canonicalString(){return this.toArray().map((e=>(e=e.replace(/\\/g,"\\\\").replace(/`/g,"\\`"),Ae.isValidIdentifier(e)||(e="`"+e+"`"),e))).join(".")}toString(){return this.canonicalString()}isKeyField(){return this.length===1&&this.get(0)===Ah}static keyField(){return new Ae([Ah])}static fromServerFormat(e){const t=[];let r="",i=0;const s=()=>{if(r.length===0)throw new U(D.INVALID_ARGUMENT,`Invalid field path (${e}). Paths must not be empty, begin with '.', end with '.', or contain '..'`);t.push(r),r=""};let a=!1;for(;i<e.length;){const c=e[i];if(c==="\\"){if(i+1===e.length)throw new U(D.INVALID_ARGUMENT,"Path has trailing escape character: "+e);const u=e[i+1];if(u!=="\\"&&u!=="."&&u!=="`")throw new U(D.INVALID_ARGUMENT,"Path has invalid escape sequence: "+e);r+=u,i+=2}else c==="`"?(a=!a,i++):c!=="."||a?(r+=c,i++):(s(),i++)}if(s(),a)throw new U(D.INVALID_ARGUMENT,"Unterminated ` in path: "+e);return new Ae(t)}static emptyPath(){return new Ae([])}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class j{constructor(e){this.path=e}static fromPath(e){return new j(Z.fromString(e))}static fromName(e){return new j(Z.fromString(e).popFirst(5))}static empty(){return new j(Z.emptyPath())}get collectionGroup(){return this.path.popLast().lastSegment()}hasCollectionId(e){return this.path.length>=2&&this.path.get(this.path.length-2)===e}getCollectionGroup(){return this.path.get(this.path.length-2)}getCollectionPath(){return this.path.popLast()}isEqual(e){return e!==null&&Z.comparator(this.path,e.path)===0}toString(){return this.path.toString()}static comparator(e,t){return Z.comparator(e.path,t.path)}static isDocumentKey(e){return e.length%2==0}static fromSegments(e){return new j(new Z(e.slice()))}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function Qf(n,e,t){if(!t)throw new U(D.INVALID_ARGUMENT,`Function ${n}() cannot be called with an empty ${e}.`)}function XT(n,e,t,r){if(e===!0&&r===!0)throw new U(D.INVALID_ARGUMENT,`${n} and ${t} cannot be used together.`)}function bh(n){if(!j.isDocumentKey(n))throw new U(D.INVALID_ARGUMENT,`Invalid document reference. Document references must have an even number of segments, but ${n} has ${n.length}.`)}function vh(n){if(j.isDocumentKey(n))throw new U(D.INVALID_ARGUMENT,`Invalid collection reference. Collection references must have an odd number of segments, but ${n} has ${n.length}.`)}function Jf(n){return typeof n=="object"&&n!==null&&(Object.getPrototypeOf(n)===Object.prototype||Object.getPrototypeOf(n)===null)}function bs(n){if(n===void 0)return"undefined";if(n===null)return"null";if(typeof n=="string")return n.length>20&&(n=`${n.substring(0,20)}...`),JSON.stringify(n);if(typeof n=="number"||typeof n=="boolean")return""+n;if(typeof n=="object"){if(n instanceof Array)return"an array";{const e=(function(r){return r.constructor?r.constructor.name:null})(n);return e?`a custom ${e} object`:"an object"}}return typeof n=="function"?"a function":G(12329,{type:typeof n})}function We(n,e){if("_delegate"in n&&(n=n._delegate),!(n instanceof e)){if(e.name===n.constructor.name)throw new U(D.INVALID_ARGUMENT,"Type does not match the expected instance. Did you pass a reference from a different Firestore SDK?");{const t=bs(n);throw new U(D.INVALID_ARGUMENT,`Expected type '${e.name}', but it was: ${t}`)}}return n}/**
 * @license
 * Copyright 2025 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function he(n,e){const t={typeString:n};return e&&(t.value=e),t}function zr(n,e){if(!Jf(n))throw new U(D.INVALID_ARGUMENT,"JSON must be an object");let t;for(const r in e)if(e[r]){const i=e[r].typeString,s="value"in e[r]?{value:e[r].value}:void 0;if(!(r in n)){t=`JSON missing required field: '${r}'`;break}const a=n[r];if(i&&typeof a!==i){t=`JSON field '${r}' must be a ${i}.`;break}if(s!==void 0&&a!==s.value){t=`Expected '${r}' field to equal '${s.value}'`;break}}if(t)throw new U(D.INVALID_ARGUMENT,t);return!0}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const Sh=-62135596800,Rh=1e6;class ne{static now(){return ne.fromMillis(Date.now())}static fromDate(e){return ne.fromMillis(e.getTime())}static fromMillis(e){const t=Math.floor(e/1e3),r=Math.floor((e-1e3*t)*Rh);return new ne(t,r)}constructor(e,t){if(this.seconds=e,this.nanoseconds=t,t<0)throw new U(D.INVALID_ARGUMENT,"Timestamp nanoseconds out of range: "+t);if(t>=1e9)throw new U(D.INVALID_ARGUMENT,"Timestamp nanoseconds out of range: "+t);if(e<Sh)throw new U(D.INVALID_ARGUMENT,"Timestamp seconds out of range: "+e);if(e>=253402300800)throw new U(D.INVALID_ARGUMENT,"Timestamp seconds out of range: "+e)}toDate(){return new Date(this.toMillis())}toMillis(){return 1e3*this.seconds+this.nanoseconds/Rh}_compareTo(e){return this.seconds===e.seconds?Y(this.nanoseconds,e.nanoseconds):Y(this.seconds,e.seconds)}isEqual(e){return e.seconds===this.seconds&&e.nanoseconds===this.nanoseconds}toString(){return"Timestamp(seconds="+this.seconds+", nanoseconds="+this.nanoseconds+")"}toJSON(){return{type:ne._jsonSchemaVersion,seconds:this.seconds,nanoseconds:this.nanoseconds}}static fromJSON(e){if(zr(e,ne._jsonSchema))return new ne(e.seconds,e.nanoseconds)}valueOf(){const e=this.seconds-Sh;return String(e).padStart(12,"0")+"."+String(this.nanoseconds).padStart(9,"0")}}ne._jsonSchemaVersion="firestore/timestamp/1.0",ne._jsonSchema={type:he("string",ne._jsonSchemaVersion),seconds:he("number"),nanoseconds:he("number")};/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class q{static fromTimestamp(e){return new q(e)}static min(){return new q(new ne(0,0))}static max(){return new q(new ne(253402300799,999999999))}constructor(e){this.timestamp=e}compareTo(e){return this.timestamp._compareTo(e.timestamp)}isEqual(e){return this.timestamp.isEqual(e.timestamp)}toMicroseconds(){return 1e6*this.timestamp.seconds+this.timestamp.nanoseconds/1e3}toString(){return"SnapshotVersion("+this.timestamp.toString()+")"}toTimestamp(){return this.timestamp}}/**
 * @license
 * Copyright 2021 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const Lr=-1;function ZT(n,e){const t=n.toTimestamp().seconds,r=n.toTimestamp().nanoseconds+1,i=q.fromTimestamp(r===1e9?new ne(t+1,0):new ne(t,r));return new jt(i,j.empty(),e)}function ew(n){return new jt(n.readTime,n.key,Lr)}class jt{constructor(e,t,r){this.readTime=e,this.documentKey=t,this.largestBatchId=r}static min(){return new jt(q.min(),j.empty(),Lr)}static max(){return new jt(q.max(),j.empty(),Lr)}}function tw(n,e){let t=n.readTime.compareTo(e.readTime);return t!==0?t:(t=j.comparator(n.documentKey,e.documentKey),t!==0?t:Y(n.largestBatchId,e.largestBatchId))}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const nw="The current tab is not in the required state to perform this operation. It might be necessary to refresh the browser tab.";class rw{constructor(){this.onCommittedListeners=[]}addOnCommittedListener(e){this.onCommittedListeners.push(e)}raiseOnCommittedEvent(){this.onCommittedListeners.forEach((e=>e()))}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */async function Qn(n){if(n.code!==D.FAILED_PRECONDITION||n.message!==nw)throw n;x("LocalStore","Unexpectedly lost primary lease")}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class L{constructor(e){this.nextCallback=null,this.catchCallback=null,this.result=void 0,this.error=void 0,this.isDone=!1,this.callbackAttached=!1,e((t=>{this.isDone=!0,this.result=t,this.nextCallback&&this.nextCallback(t)}),(t=>{this.isDone=!0,this.error=t,this.catchCallback&&this.catchCallback(t)}))}catch(e){return this.next(void 0,e)}next(e,t){return this.callbackAttached&&G(59440),this.callbackAttached=!0,this.isDone?this.error?this.wrapFailure(t,this.error):this.wrapSuccess(e,this.result):new L(((r,i)=>{this.nextCallback=s=>{this.wrapSuccess(e,s).next(r,i)},this.catchCallback=s=>{this.wrapFailure(t,s).next(r,i)}}))}toPromise(){return new Promise(((e,t)=>{this.next(e,t)}))}wrapUserFunction(e){try{const t=e();return t instanceof L?t:L.resolve(t)}catch(t){return L.reject(t)}}wrapSuccess(e,t){return e?this.wrapUserFunction((()=>e(t))):L.resolve(t)}wrapFailure(e,t){return e?this.wrapUserFunction((()=>e(t))):L.reject(t)}static resolve(e){return new L(((t,r)=>{t(e)}))}static reject(e){return new L(((t,r)=>{r(e)}))}static waitFor(e){return new L(((t,r)=>{let i=0,s=0,a=!1;e.forEach((c=>{++i,c.next((()=>{++s,a&&s===i&&t()}),(u=>r(u)))})),a=!0,s===i&&t()}))}static or(e){let t=L.resolve(!1);for(const r of e)t=t.next((i=>i?L.resolve(i):r()));return t}static forEach(e,t){const r=[];return e.forEach(((i,s)=>{r.push(t.call(this,i,s))})),this.waitFor(r)}static mapArray(e,t){return new L(((r,i)=>{const s=e.length,a=new Array(s);let c=0;for(let u=0;u<s;u++){const h=u;t(e[h]).next((f=>{a[h]=f,++c,c===s&&r(a)}),(f=>i(f)))}}))}static doWhile(e,t){return new L(((r,i)=>{const s=()=>{e()===!0?t().next((()=>{s()}),i):r()};s()}))}}function iw(n){const e=n.match(/Android ([\d.]+)/i),t=e?e[1].split(".").slice(0,2).join("."):"-1";return Number(t)}function Jn(n){return n.name==="IndexedDbTransactionError"}/**
 * @license
 * Copyright 2018 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class vs{constructor(e,t){this.previousValue=e,t&&(t.sequenceNumberHandler=r=>this.ae(r),this.ue=r=>t.writeSequenceNumber(r))}ae(e){return this.previousValue=Math.max(e,this.previousValue),this.previousValue}next(){const e=++this.previousValue;return this.ue&&this.ue(e),e}}vs.ce=-1;/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const Ma=-1;function Kr(n){return n==null}function rs(n){return n===0&&1/n==-1/0}function sw(n){return typeof n=="number"&&Number.isInteger(n)&&!rs(n)&&n<=Number.MAX_SAFE_INTEGER&&n>=Number.MIN_SAFE_INTEGER}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const Xf="";function ow(n){let e="";for(let t=0;t<n.length;t++)e.length>0&&(e=Ph(e)),e=aw(n.get(t),e);return Ph(e)}function aw(n,e){let t=e;const r=n.length;for(let i=0;i<r;i++){const s=n.charAt(i);switch(s){case"\0":t+="";break;case Xf:t+="";break;default:t+=s}}return t}function Ph(n){return n+Xf+""}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function Ch(n){let e=0;for(const t in n)Object.prototype.hasOwnProperty.call(n,t)&&e++;return e}function Kt(n,e){for(const t in n)Object.prototype.hasOwnProperty.call(n,t)&&e(t,n[t])}function Zf(n){for(const e in n)if(Object.prototype.hasOwnProperty.call(n,e))return!1;return!0}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class se{constructor(e,t){this.comparator=e,this.root=t||we.EMPTY}insert(e,t){return new se(this.comparator,this.root.insert(e,t,this.comparator).copy(null,null,we.BLACK,null,null))}remove(e){return new se(this.comparator,this.root.remove(e,this.comparator).copy(null,null,we.BLACK,null,null))}get(e){let t=this.root;for(;!t.isEmpty();){const r=this.comparator(e,t.key);if(r===0)return t.value;r<0?t=t.left:r>0&&(t=t.right)}return null}indexOf(e){let t=0,r=this.root;for(;!r.isEmpty();){const i=this.comparator(e,r.key);if(i===0)return t+r.left.size;i<0?r=r.left:(t+=r.left.size+1,r=r.right)}return-1}isEmpty(){return this.root.isEmpty()}get size(){return this.root.size}minKey(){return this.root.minKey()}maxKey(){return this.root.maxKey()}inorderTraversal(e){return this.root.inorderTraversal(e)}forEach(e){this.inorderTraversal(((t,r)=>(e(t,r),!1)))}toString(){const e=[];return this.inorderTraversal(((t,r)=>(e.push(`${t}:${r}`),!1))),`{${e.join(", ")}}`}reverseTraversal(e){return this.root.reverseTraversal(e)}getIterator(){return new Pi(this.root,null,this.comparator,!1)}getIteratorFrom(e){return new Pi(this.root,e,this.comparator,!1)}getReverseIterator(){return new Pi(this.root,null,this.comparator,!0)}getReverseIteratorFrom(e){return new Pi(this.root,e,this.comparator,!0)}}class Pi{constructor(e,t,r,i){this.isReverse=i,this.nodeStack=[];let s=1;for(;!e.isEmpty();)if(s=t?r(e.key,t):1,t&&i&&(s*=-1),s<0)e=this.isReverse?e.left:e.right;else{if(s===0){this.nodeStack.push(e);break}this.nodeStack.push(e),e=this.isReverse?e.right:e.left}}getNext(){let e=this.nodeStack.pop();const t={key:e.key,value:e.value};if(this.isReverse)for(e=e.left;!e.isEmpty();)this.nodeStack.push(e),e=e.right;else for(e=e.right;!e.isEmpty();)this.nodeStack.push(e),e=e.left;return t}hasNext(){return this.nodeStack.length>0}peek(){if(this.nodeStack.length===0)return null;const e=this.nodeStack[this.nodeStack.length-1];return{key:e.key,value:e.value}}}class we{constructor(e,t,r,i,s){this.key=e,this.value=t,this.color=r??we.RED,this.left=i??we.EMPTY,this.right=s??we.EMPTY,this.size=this.left.size+1+this.right.size}copy(e,t,r,i,s){return new we(e??this.key,t??this.value,r??this.color,i??this.left,s??this.right)}isEmpty(){return!1}inorderTraversal(e){return this.left.inorderTraversal(e)||e(this.key,this.value)||this.right.inorderTraversal(e)}reverseTraversal(e){return this.right.reverseTraversal(e)||e(this.key,this.value)||this.left.reverseTraversal(e)}min(){return this.left.isEmpty()?this:this.left.min()}minKey(){return this.min().key}maxKey(){return this.right.isEmpty()?this.key:this.right.maxKey()}insert(e,t,r){let i=this;const s=r(e,i.key);return i=s<0?i.copy(null,null,null,i.left.insert(e,t,r),null):s===0?i.copy(null,t,null,null,null):i.copy(null,null,null,null,i.right.insert(e,t,r)),i.fixUp()}removeMin(){if(this.left.isEmpty())return we.EMPTY;let e=this;return e.left.isRed()||e.left.left.isRed()||(e=e.moveRedLeft()),e=e.copy(null,null,null,e.left.removeMin(),null),e.fixUp()}remove(e,t){let r,i=this;if(t(e,i.key)<0)i.left.isEmpty()||i.left.isRed()||i.left.left.isRed()||(i=i.moveRedLeft()),i=i.copy(null,null,null,i.left.remove(e,t),null);else{if(i.left.isRed()&&(i=i.rotateRight()),i.right.isEmpty()||i.right.isRed()||i.right.left.isRed()||(i=i.moveRedRight()),t(e,i.key)===0){if(i.right.isEmpty())return we.EMPTY;r=i.right.min(),i=i.copy(r.key,r.value,null,null,i.right.removeMin())}i=i.copy(null,null,null,null,i.right.remove(e,t))}return i.fixUp()}isRed(){return this.color}fixUp(){let e=this;return e.right.isRed()&&!e.left.isRed()&&(e=e.rotateLeft()),e.left.isRed()&&e.left.left.isRed()&&(e=e.rotateRight()),e.left.isRed()&&e.right.isRed()&&(e=e.colorFlip()),e}moveRedLeft(){let e=this.colorFlip();return e.right.left.isRed()&&(e=e.copy(null,null,null,null,e.right.rotateRight()),e=e.rotateLeft(),e=e.colorFlip()),e}moveRedRight(){let e=this.colorFlip();return e.left.left.isRed()&&(e=e.rotateRight(),e=e.colorFlip()),e}rotateLeft(){const e=this.copy(null,null,we.RED,null,this.right.left);return this.right.copy(null,null,this.color,e,null)}rotateRight(){const e=this.copy(null,null,we.RED,this.left.right,null);return this.left.copy(null,null,this.color,null,e)}colorFlip(){const e=this.left.copy(null,null,!this.left.color,null,null),t=this.right.copy(null,null,!this.right.color,null,null);return this.copy(null,null,!this.color,e,t)}checkMaxDepth(){const e=this.check();return Math.pow(2,e)<=this.size+1}check(){if(this.isRed()&&this.left.isRed())throw G(43730,{key:this.key,value:this.value});if(this.right.isRed())throw G(14113,{key:this.key,value:this.value});const e=this.left.check();if(e!==this.right.check())throw G(27949);return e+(this.isRed()?0:1)}}we.EMPTY=null,we.RED=!0,we.BLACK=!1;we.EMPTY=new class{constructor(){this.size=0}get key(){throw G(57766)}get value(){throw G(16141)}get color(){throw G(16727)}get left(){throw G(29726)}get right(){throw G(36894)}copy(e,t,r,i,s){return this}insert(e,t,r){return new we(e,t)}remove(e,t){return this}isEmpty(){return!0}inorderTraversal(e){return!1}reverseTraversal(e){return!1}minKey(){return null}maxKey(){return null}isRed(){return!1}checkMaxDepth(){return!0}check(){return 0}};/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class me{constructor(e){this.comparator=e,this.data=new se(this.comparator)}has(e){return this.data.get(e)!==null}first(){return this.data.minKey()}last(){return this.data.maxKey()}get size(){return this.data.size}indexOf(e){return this.data.indexOf(e)}forEach(e){this.data.inorderTraversal(((t,r)=>(e(t),!1)))}forEachInRange(e,t){const r=this.data.getIteratorFrom(e[0]);for(;r.hasNext();){const i=r.getNext();if(this.comparator(i.key,e[1])>=0)return;t(i.key)}}forEachWhile(e,t){let r;for(r=t!==void 0?this.data.getIteratorFrom(t):this.data.getIterator();r.hasNext();)if(!e(r.getNext().key))return}firstAfterOrEqual(e){const t=this.data.getIteratorFrom(e);return t.hasNext()?t.getNext().key:null}getIterator(){return new kh(this.data.getIterator())}getIteratorFrom(e){return new kh(this.data.getIteratorFrom(e))}add(e){return this.copy(this.data.remove(e).insert(e,!0))}delete(e){return this.has(e)?this.copy(this.data.remove(e)):this}isEmpty(){return this.data.isEmpty()}unionWith(e){let t=this;return t.size<e.size&&(t=e,e=this),e.forEach((r=>{t=t.add(r)})),t}isEqual(e){if(!(e instanceof me)||this.size!==e.size)return!1;const t=this.data.getIterator(),r=e.data.getIterator();for(;t.hasNext();){const i=t.getNext().key,s=r.getNext().key;if(this.comparator(i,s)!==0)return!1}return!0}toArray(){const e=[];return this.forEach((t=>{e.push(t)})),e}toString(){const e=[];return this.forEach((t=>e.push(t))),"SortedSet("+e.toString()+")"}copy(e){const t=new me(this.comparator);return t.data=e,t}}class kh{constructor(e){this.iter=e}getNext(){return this.iter.getNext().key}hasNext(){return this.iter.hasNext()}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Fe{constructor(e){this.fields=e,e.sort(Ae.comparator)}static empty(){return new Fe([])}unionWith(e){let t=new me(Ae.comparator);for(const r of this.fields)t=t.add(r);for(const r of e)t=t.add(r);return new Fe(t.toArray())}covers(e){for(const t of this.fields)if(t.isPrefixOf(e))return!0;return!1}isEqual(e){return jn(this.fields,e.fields,((t,r)=>t.isEqual(r)))}}/**
 * @license
 * Copyright 2023 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class ep extends Error{constructor(){super(...arguments),this.name="Base64DecodeError"}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class be{constructor(e){this.binaryString=e}static fromBase64String(e){const t=(function(i){try{return atob(i)}catch(s){throw typeof DOMException<"u"&&s instanceof DOMException?new ep("Invalid base64 string: "+s):s}})(e);return new be(t)}static fromUint8Array(e){const t=(function(i){let s="";for(let a=0;a<i.length;++a)s+=String.fromCharCode(i[a]);return s})(e);return new be(t)}[Symbol.iterator](){let e=0;return{next:()=>e<this.binaryString.length?{value:this.binaryString.charCodeAt(e++),done:!1}:{value:void 0,done:!0}}}toBase64(){return(function(t){return btoa(t)})(this.binaryString)}toUint8Array(){return(function(t){const r=new Uint8Array(t.length);for(let i=0;i<t.length;i++)r[i]=t.charCodeAt(i);return r})(this.binaryString)}approximateByteSize(){return 2*this.binaryString.length}compareTo(e){return Y(this.binaryString,e.binaryString)}isEqual(e){return this.binaryString===e.binaryString}}be.EMPTY_BYTE_STRING=new be("");const cw=new RegExp(/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.(\d+))?Z$/);function Gt(n){if(X(!!n,39018),typeof n=="string"){let e=0;const t=cw.exec(n);if(X(!!t,46558,{timestamp:n}),t[1]){let i=t[1];i=(i+"000000000").substr(0,9),e=Number(i)}const r=new Date(n);return{seconds:Math.floor(r.getTime()/1e3),nanos:e}}return{seconds:ce(n.seconds),nanos:ce(n.nanos)}}function ce(n){return typeof n=="number"?n:typeof n=="string"?Number(n):0}function qt(n){return typeof n=="string"?be.fromBase64String(n):be.fromUint8Array(n)}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const tp="server_timestamp",np="__type__",rp="__previous_value__",ip="__local_write_time__";function Ua(n){var t,r;return((r=(((t=n==null?void 0:n.mapValue)==null?void 0:t.fields)||{})[np])==null?void 0:r.stringValue)===tp}function Ss(n){const e=n.mapValue.fields[rp];return Ua(e)?Ss(e):e}function Vr(n){const e=Gt(n.mapValue.fields[ip].timestampValue);return new ne(e.seconds,e.nanos)}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class lw{constructor(e,t,r,i,s,a,c,u,h,f){this.databaseId=e,this.appId=t,this.persistenceKey=r,this.host=i,this.ssl=s,this.forceLongPolling=a,this.autoDetectLongPolling=c,this.longPollingOptions=u,this.useFetchStreams=h,this.isUsingEmulator=f}}const is="(default)";class Mr{constructor(e,t){this.projectId=e,this.database=t||is}static empty(){return new Mr("","")}get isDefaultDatabase(){return this.database===is}isEqual(e){return e instanceof Mr&&e.projectId===this.projectId&&e.database===this.database}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const sp="__type__",uw="__max__",Ci={mapValue:{}},op="__vector__",ss="value";function $t(n){return"nullValue"in n?0:"booleanValue"in n?1:"integerValue"in n||"doubleValue"in n?2:"timestampValue"in n?3:"stringValue"in n?5:"bytesValue"in n?6:"referenceValue"in n?7:"geoPointValue"in n?8:"arrayValue"in n?9:"mapValue"in n?Ua(n)?4:dw(n)?9007199254740991:hw(n)?10:11:G(28295,{value:n})}function ot(n,e){if(n===e)return!0;const t=$t(n);if(t!==$t(e))return!1;switch(t){case 0:case 9007199254740991:return!0;case 1:return n.booleanValue===e.booleanValue;case 4:return Vr(n).isEqual(Vr(e));case 3:return(function(i,s){if(typeof i.timestampValue=="string"&&typeof s.timestampValue=="string"&&i.timestampValue.length===s.timestampValue.length)return i.timestampValue===s.timestampValue;const a=Gt(i.timestampValue),c=Gt(s.timestampValue);return a.seconds===c.seconds&&a.nanos===c.nanos})(n,e);case 5:return n.stringValue===e.stringValue;case 6:return(function(i,s){return qt(i.bytesValue).isEqual(qt(s.bytesValue))})(n,e);case 7:return n.referenceValue===e.referenceValue;case 8:return(function(i,s){return ce(i.geoPointValue.latitude)===ce(s.geoPointValue.latitude)&&ce(i.geoPointValue.longitude)===ce(s.geoPointValue.longitude)})(n,e);case 2:return(function(i,s){if("integerValue"in i&&"integerValue"in s)return ce(i.integerValue)===ce(s.integerValue);if("doubleValue"in i&&"doubleValue"in s){const a=ce(i.doubleValue),c=ce(s.doubleValue);return a===c?rs(a)===rs(c):isNaN(a)&&isNaN(c)}return!1})(n,e);case 9:return jn(n.arrayValue.values||[],e.arrayValue.values||[],ot);case 10:case 11:return(function(i,s){const a=i.mapValue.fields||{},c=s.mapValue.fields||{};if(Ch(a)!==Ch(c))return!1;for(const u in a)if(a.hasOwnProperty(u)&&(c[u]===void 0||!ot(a[u],c[u])))return!1;return!0})(n,e);default:return G(52216,{left:n})}}function Ur(n,e){return(n.values||[]).find((t=>ot(t,e)))!==void 0}function Gn(n,e){if(n===e)return 0;const t=$t(n),r=$t(e);if(t!==r)return Y(t,r);switch(t){case 0:case 9007199254740991:return 0;case 1:return Y(n.booleanValue,e.booleanValue);case 2:return(function(s,a){const c=ce(s.integerValue||s.doubleValue),u=ce(a.integerValue||a.doubleValue);return c<u?-1:c>u?1:c===u?0:isNaN(c)?isNaN(u)?0:-1:1})(n,e);case 3:return Nh(n.timestampValue,e.timestampValue);case 4:return Nh(Vr(n),Vr(e));case 5:return Wo(n.stringValue,e.stringValue);case 6:return(function(s,a){const c=qt(s),u=qt(a);return c.compareTo(u)})(n.bytesValue,e.bytesValue);case 7:return(function(s,a){const c=s.split("/"),u=a.split("/");for(let h=0;h<c.length&&h<u.length;h++){const f=Y(c[h],u[h]);if(f!==0)return f}return Y(c.length,u.length)})(n.referenceValue,e.referenceValue);case 8:return(function(s,a){const c=Y(ce(s.latitude),ce(a.latitude));return c!==0?c:Y(ce(s.longitude),ce(a.longitude))})(n.geoPointValue,e.geoPointValue);case 9:return Oh(n.arrayValue,e.arrayValue);case 10:return(function(s,a){var g,y,P,R;const c=s.fields||{},u=a.fields||{},h=(g=c[ss])==null?void 0:g.arrayValue,f=(y=u[ss])==null?void 0:y.arrayValue,p=Y(((P=h==null?void 0:h.values)==null?void 0:P.length)||0,((R=f==null?void 0:f.values)==null?void 0:R.length)||0);return p!==0?p:Oh(h,f)})(n.mapValue,e.mapValue);case 11:return(function(s,a){if(s===Ci.mapValue&&a===Ci.mapValue)return 0;if(s===Ci.mapValue)return 1;if(a===Ci.mapValue)return-1;const c=s.fields||{},u=Object.keys(c),h=a.fields||{},f=Object.keys(h);u.sort(),f.sort();for(let p=0;p<u.length&&p<f.length;++p){const g=Wo(u[p],f[p]);if(g!==0)return g;const y=Gn(c[u[p]],h[f[p]]);if(y!==0)return y}return Y(u.length,f.length)})(n.mapValue,e.mapValue);default:throw G(23264,{he:t})}}function Nh(n,e){if(typeof n=="string"&&typeof e=="string"&&n.length===e.length)return Y(n,e);const t=Gt(n),r=Gt(e),i=Y(t.seconds,r.seconds);return i!==0?i:Y(t.nanos,r.nanos)}function Oh(n,e){const t=n.values||[],r=e.values||[];for(let i=0;i<t.length&&i<r.length;++i){const s=Gn(t[i],r[i]);if(s)return s}return Y(t.length,r.length)}function qn(n){return Yo(n)}function Yo(n){return"nullValue"in n?"null":"booleanValue"in n?""+n.booleanValue:"integerValue"in n?""+n.integerValue:"doubleValue"in n?""+n.doubleValue:"timestampValue"in n?(function(t){const r=Gt(t);return`time(${r.seconds},${r.nanos})`})(n.timestampValue):"stringValue"in n?n.stringValue:"bytesValue"in n?(function(t){return qt(t).toBase64()})(n.bytesValue):"referenceValue"in n?(function(t){return j.fromName(t).toString()})(n.referenceValue):"geoPointValue"in n?(function(t){return`geo(${t.latitude},${t.longitude})`})(n.geoPointValue):"arrayValue"in n?(function(t){let r="[",i=!0;for(const s of t.values||[])i?i=!1:r+=",",r+=Yo(s);return r+"]"})(n.arrayValue):"mapValue"in n?(function(t){const r=Object.keys(t.fields||{}).sort();let i="{",s=!0;for(const a of r)s?s=!1:i+=",",i+=`${a}:${Yo(t.fields[a])}`;return i+"}"})(n.mapValue):G(61005,{value:n})}function Ui(n){switch($t(n)){case 0:case 1:return 4;case 2:return 8;case 3:case 8:return 16;case 4:const e=Ss(n);return e?16+Ui(e):16;case 5:return 2*n.stringValue.length;case 6:return qt(n.bytesValue).approximateByteSize();case 7:return n.referenceValue.length;case 9:return(function(r){return(r.values||[]).reduce(((i,s)=>i+Ui(s)),0)})(n.arrayValue);case 10:case 11:return(function(r){let i=0;return Kt(r.fields,((s,a)=>{i+=s.length+Ui(a)})),i})(n.mapValue);default:throw G(13486,{value:n})}}function Dh(n,e){return{referenceValue:`projects/${n.projectId}/databases/${n.database}/documents/${e.path.canonicalString()}`}}function Qo(n){return!!n&&"integerValue"in n}function xa(n){return!!n&&"arrayValue"in n}function Lh(n){return!!n&&"nullValue"in n}function Vh(n){return!!n&&"doubleValue"in n&&isNaN(Number(n.doubleValue))}function xi(n){return!!n&&"mapValue"in n}function hw(n){var t,r;return((r=(((t=n==null?void 0:n.mapValue)==null?void 0:t.fields)||{})[sp])==null?void 0:r.stringValue)===op}function Sr(n){if(n.geoPointValue)return{geoPointValue:{...n.geoPointValue}};if(n.timestampValue&&typeof n.timestampValue=="object")return{timestampValue:{...n.timestampValue}};if(n.mapValue){const e={mapValue:{fields:{}}};return Kt(n.mapValue.fields,((t,r)=>e.mapValue.fields[t]=Sr(r))),e}if(n.arrayValue){const e={arrayValue:{values:[]}};for(let t=0;t<(n.arrayValue.values||[]).length;++t)e.arrayValue.values[t]=Sr(n.arrayValue.values[t]);return e}return{...n}}function dw(n){return(((n.mapValue||{}).fields||{}).__type__||{}).stringValue===uw}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class De{constructor(e){this.value=e}static empty(){return new De({mapValue:{}})}field(e){if(e.isEmpty())return this.value;{let t=this.value;for(let r=0;r<e.length-1;++r)if(t=(t.mapValue.fields||{})[e.get(r)],!xi(t))return null;return t=(t.mapValue.fields||{})[e.lastSegment()],t||null}}set(e,t){this.getFieldsMap(e.popLast())[e.lastSegment()]=Sr(t)}setAll(e){let t=Ae.emptyPath(),r={},i=[];e.forEach(((a,c)=>{if(!t.isImmediateParentOf(c)){const u=this.getFieldsMap(t);this.applyChanges(u,r,i),r={},i=[],t=c.popLast()}a?r[c.lastSegment()]=Sr(a):i.push(c.lastSegment())}));const s=this.getFieldsMap(t);this.applyChanges(s,r,i)}delete(e){const t=this.field(e.popLast());xi(t)&&t.mapValue.fields&&delete t.mapValue.fields[e.lastSegment()]}isEqual(e){return ot(this.value,e.value)}getFieldsMap(e){let t=this.value;t.mapValue.fields||(t.mapValue={fields:{}});for(let r=0;r<e.length;++r){let i=t.mapValue.fields[e.get(r)];xi(i)&&i.mapValue.fields||(i={mapValue:{fields:{}}},t.mapValue.fields[e.get(r)]=i),t=i}return t.mapValue.fields}applyChanges(e,t,r){Kt(t,((i,s)=>e[i]=s));for(const i of r)delete e[i]}clone(){return new De(Sr(this.value))}}function ap(n){const e=[];return Kt(n.fields,((t,r)=>{const i=new Ae([t]);if(xi(r)){const s=ap(r.mapValue).fields;if(s.length===0)e.push(i);else for(const a of s)e.push(i.child(a))}else e.push(i)})),new Fe(e)}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Te{constructor(e,t,r,i,s,a,c){this.key=e,this.documentType=t,this.version=r,this.readTime=i,this.createTime=s,this.data=a,this.documentState=c}static newInvalidDocument(e){return new Te(e,0,q.min(),q.min(),q.min(),De.empty(),0)}static newFoundDocument(e,t,r,i){return new Te(e,1,t,q.min(),r,i,0)}static newNoDocument(e,t){return new Te(e,2,t,q.min(),q.min(),De.empty(),0)}static newUnknownDocument(e,t){return new Te(e,3,t,q.min(),q.min(),De.empty(),2)}convertToFoundDocument(e,t){return!this.createTime.isEqual(q.min())||this.documentType!==2&&this.documentType!==0||(this.createTime=e),this.version=e,this.documentType=1,this.data=t,this.documentState=0,this}convertToNoDocument(e){return this.version=e,this.documentType=2,this.data=De.empty(),this.documentState=0,this}convertToUnknownDocument(e){return this.version=e,this.documentType=3,this.data=De.empty(),this.documentState=2,this}setHasCommittedMutations(){return this.documentState=2,this}setHasLocalMutations(){return this.documentState=1,this.version=q.min(),this}setReadTime(e){return this.readTime=e,this}get hasLocalMutations(){return this.documentState===1}get hasCommittedMutations(){return this.documentState===2}get hasPendingWrites(){return this.hasLocalMutations||this.hasCommittedMutations}isValidDocument(){return this.documentType!==0}isFoundDocument(){return this.documentType===1}isNoDocument(){return this.documentType===2}isUnknownDocument(){return this.documentType===3}isEqual(e){return e instanceof Te&&this.key.isEqual(e.key)&&this.version.isEqual(e.version)&&this.documentType===e.documentType&&this.documentState===e.documentState&&this.data.isEqual(e.data)}mutableCopy(){return new Te(this.key,this.documentType,this.version,this.readTime,this.createTime,this.data.clone(),this.documentState)}toString(){return`Document(${this.key}, ${this.version}, ${JSON.stringify(this.data.value)}, {createTime: ${this.createTime}}), {documentType: ${this.documentType}}), {documentState: ${this.documentState}})`}}/**
 * @license
 * Copyright 2022 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class os{constructor(e,t){this.position=e,this.inclusive=t}}function Mh(n,e,t){let r=0;for(let i=0;i<n.position.length;i++){const s=e[i],a=n.position[i];if(s.field.isKeyField()?r=j.comparator(j.fromName(a.referenceValue),t.key):r=Gn(a,t.data.field(s.field)),s.dir==="desc"&&(r*=-1),r!==0)break}return r}function Uh(n,e){if(n===null)return e===null;if(e===null||n.inclusive!==e.inclusive||n.position.length!==e.position.length)return!1;for(let t=0;t<n.position.length;t++)if(!ot(n.position[t],e.position[t]))return!1;return!0}/**
 * @license
 * Copyright 2022 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class as{constructor(e,t="asc"){this.field=e,this.dir=t}}function fw(n,e){return n.dir===e.dir&&n.field.isEqual(e.field)}/**
 * @license
 * Copyright 2022 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class cp{}class ue extends cp{constructor(e,t,r){super(),this.field=e,this.op=t,this.value=r}static create(e,t,r){return e.isKeyField()?t==="in"||t==="not-in"?this.createKeyFieldInFilter(e,t,r):new mw(e,t,r):t==="array-contains"?new yw(e,r):t==="in"?new Ew(e,r):t==="not-in"?new Iw(e,r):t==="array-contains-any"?new Tw(e,r):new ue(e,t,r)}static createKeyFieldInFilter(e,t,r){return t==="in"?new gw(e,r):new _w(e,r)}matches(e){const t=e.data.field(this.field);return this.op==="!="?t!==null&&t.nullValue===void 0&&this.matchesComparison(Gn(t,this.value)):t!==null&&$t(this.value)===$t(t)&&this.matchesComparison(Gn(t,this.value))}matchesComparison(e){switch(this.op){case"<":return e<0;case"<=":return e<=0;case"==":return e===0;case"!=":return e!==0;case">":return e>0;case">=":return e>=0;default:return G(47266,{operator:this.op})}}isInequality(){return["<","<=",">",">=","!=","not-in"].indexOf(this.op)>=0}getFlattenedFilters(){return[this]}getFilters(){return[this]}}class Ye extends cp{constructor(e,t){super(),this.filters=e,this.op=t,this.Pe=null}static create(e,t){return new Ye(e,t)}matches(e){return lp(this)?this.filters.find((t=>!t.matches(e)))===void 0:this.filters.find((t=>t.matches(e)))!==void 0}getFlattenedFilters(){return this.Pe!==null||(this.Pe=this.filters.reduce(((e,t)=>e.concat(t.getFlattenedFilters())),[])),this.Pe}getFilters(){return Object.assign([],this.filters)}}function lp(n){return n.op==="and"}function up(n){return pw(n)&&lp(n)}function pw(n){for(const e of n.filters)if(e instanceof Ye)return!1;return!0}function Jo(n){if(n instanceof ue)return n.field.canonicalString()+n.op.toString()+qn(n.value);if(up(n))return n.filters.map((e=>Jo(e))).join(",");{const e=n.filters.map((t=>Jo(t))).join(",");return`${n.op}(${e})`}}function hp(n,e){return n instanceof ue?(function(r,i){return i instanceof ue&&r.op===i.op&&r.field.isEqual(i.field)&&ot(r.value,i.value)})(n,e):n instanceof Ye?(function(r,i){return i instanceof Ye&&r.op===i.op&&r.filters.length===i.filters.length?r.filters.reduce(((s,a,c)=>s&&hp(a,i.filters[c])),!0):!1})(n,e):void G(19439)}function dp(n){return n instanceof ue?(function(t){return`${t.field.canonicalString()} ${t.op} ${qn(t.value)}`})(n):n instanceof Ye?(function(t){return t.op.toString()+" {"+t.getFilters().map(dp).join(" ,")+"}"})(n):"Filter"}class mw extends ue{constructor(e,t,r){super(e,t,r),this.key=j.fromName(r.referenceValue)}matches(e){const t=j.comparator(e.key,this.key);return this.matchesComparison(t)}}class gw extends ue{constructor(e,t){super(e,"in",t),this.keys=fp("in",t)}matches(e){return this.keys.some((t=>t.isEqual(e.key)))}}class _w extends ue{constructor(e,t){super(e,"not-in",t),this.keys=fp("not-in",t)}matches(e){return!this.keys.some((t=>t.isEqual(e.key)))}}function fp(n,e){var t;return(((t=e.arrayValue)==null?void 0:t.values)||[]).map((r=>j.fromName(r.referenceValue)))}class yw extends ue{constructor(e,t){super(e,"array-contains",t)}matches(e){const t=e.data.field(this.field);return xa(t)&&Ur(t.arrayValue,this.value)}}class Ew extends ue{constructor(e,t){super(e,"in",t)}matches(e){const t=e.data.field(this.field);return t!==null&&Ur(this.value.arrayValue,t)}}class Iw extends ue{constructor(e,t){super(e,"not-in",t)}matches(e){if(Ur(this.value.arrayValue,{nullValue:"NULL_VALUE"}))return!1;const t=e.data.field(this.field);return t!==null&&t.nullValue===void 0&&!Ur(this.value.arrayValue,t)}}class Tw extends ue{constructor(e,t){super(e,"array-contains-any",t)}matches(e){const t=e.data.field(this.field);return!(!xa(t)||!t.arrayValue.values)&&t.arrayValue.values.some((r=>Ur(this.value.arrayValue,r)))}}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class ww{constructor(e,t=null,r=[],i=[],s=null,a=null,c=null){this.path=e,this.collectionGroup=t,this.orderBy=r,this.filters=i,this.limit=s,this.startAt=a,this.endAt=c,this.Te=null}}function xh(n,e=null,t=[],r=[],i=null,s=null,a=null){return new ww(n,e,t,r,i,s,a)}function Fa(n){const e=z(n);if(e.Te===null){let t=e.path.canonicalString();e.collectionGroup!==null&&(t+="|cg:"+e.collectionGroup),t+="|f:",t+=e.filters.map((r=>Jo(r))).join(","),t+="|ob:",t+=e.orderBy.map((r=>(function(s){return s.field.canonicalString()+s.dir})(r))).join(","),Kr(e.limit)||(t+="|l:",t+=e.limit),e.startAt&&(t+="|lb:",t+=e.startAt.inclusive?"b:":"a:",t+=e.startAt.position.map((r=>qn(r))).join(",")),e.endAt&&(t+="|ub:",t+=e.endAt.inclusive?"a:":"b:",t+=e.endAt.position.map((r=>qn(r))).join(",")),e.Te=t}return e.Te}function Ba(n,e){if(n.limit!==e.limit||n.orderBy.length!==e.orderBy.length)return!1;for(let t=0;t<n.orderBy.length;t++)if(!fw(n.orderBy[t],e.orderBy[t]))return!1;if(n.filters.length!==e.filters.length)return!1;for(let t=0;t<n.filters.length;t++)if(!hp(n.filters[t],e.filters[t]))return!1;return n.collectionGroup===e.collectionGroup&&!!n.path.isEqual(e.path)&&!!Uh(n.startAt,e.startAt)&&Uh(n.endAt,e.endAt)}function Xo(n){return j.isDocumentKey(n.path)&&n.collectionGroup===null&&n.filters.length===0}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Wr{constructor(e,t=null,r=[],i=[],s=null,a="F",c=null,u=null){this.path=e,this.collectionGroup=t,this.explicitOrderBy=r,this.filters=i,this.limit=s,this.limitType=a,this.startAt=c,this.endAt=u,this.Ie=null,this.Ee=null,this.de=null,this.startAt,this.endAt}}function Aw(n,e,t,r,i,s,a,c){return new Wr(n,e,t,r,i,s,a,c)}function Rs(n){return new Wr(n)}function Fh(n){return n.filters.length===0&&n.limit===null&&n.startAt==null&&n.endAt==null&&(n.explicitOrderBy.length===0||n.explicitOrderBy.length===1&&n.explicitOrderBy[0].field.isKeyField())}function pp(n){return n.collectionGroup!==null}function Rr(n){const e=z(n);if(e.Ie===null){e.Ie=[];const t=new Set;for(const s of e.explicitOrderBy)e.Ie.push(s),t.add(s.field.canonicalString());const r=e.explicitOrderBy.length>0?e.explicitOrderBy[e.explicitOrderBy.length-1].dir:"asc";(function(a){let c=new me(Ae.comparator);return a.filters.forEach((u=>{u.getFlattenedFilters().forEach((h=>{h.isInequality()&&(c=c.add(h.field))}))})),c})(e).forEach((s=>{t.has(s.canonicalString())||s.isKeyField()||e.Ie.push(new as(s,r))})),t.has(Ae.keyField().canonicalString())||e.Ie.push(new as(Ae.keyField(),r))}return e.Ie}function tt(n){const e=z(n);return e.Ee||(e.Ee=bw(e,Rr(n))),e.Ee}function bw(n,e){if(n.limitType==="F")return xh(n.path,n.collectionGroup,e,n.filters,n.limit,n.startAt,n.endAt);{e=e.map((i=>{const s=i.dir==="desc"?"asc":"desc";return new as(i.field,s)}));const t=n.endAt?new os(n.endAt.position,n.endAt.inclusive):null,r=n.startAt?new os(n.startAt.position,n.startAt.inclusive):null;return xh(n.path,n.collectionGroup,e,n.filters,n.limit,t,r)}}function Zo(n,e){const t=n.filters.concat([e]);return new Wr(n.path,n.collectionGroup,n.explicitOrderBy.slice(),t,n.limit,n.limitType,n.startAt,n.endAt)}function ea(n,e,t){return new Wr(n.path,n.collectionGroup,n.explicitOrderBy.slice(),n.filters.slice(),e,t,n.startAt,n.endAt)}function Ps(n,e){return Ba(tt(n),tt(e))&&n.limitType===e.limitType}function mp(n){return`${Fa(tt(n))}|lt:${n.limitType}`}function vn(n){return`Query(target=${(function(t){let r=t.path.canonicalString();return t.collectionGroup!==null&&(r+=" collectionGroup="+t.collectionGroup),t.filters.length>0&&(r+=`, filters: [${t.filters.map((i=>dp(i))).join(", ")}]`),Kr(t.limit)||(r+=", limit: "+t.limit),t.orderBy.length>0&&(r+=`, orderBy: [${t.orderBy.map((i=>(function(a){return`${a.field.canonicalString()} (${a.dir})`})(i))).join(", ")}]`),t.startAt&&(r+=", startAt: ",r+=t.startAt.inclusive?"b:":"a:",r+=t.startAt.position.map((i=>qn(i))).join(",")),t.endAt&&(r+=", endAt: ",r+=t.endAt.inclusive?"a:":"b:",r+=t.endAt.position.map((i=>qn(i))).join(",")),`Target(${r})`})(tt(n))}; limitType=${n.limitType})`}function Cs(n,e){return e.isFoundDocument()&&(function(r,i){const s=i.key.path;return r.collectionGroup!==null?i.key.hasCollectionId(r.collectionGroup)&&r.path.isPrefixOf(s):j.isDocumentKey(r.path)?r.path.isEqual(s):r.path.isImmediateParentOf(s)})(n,e)&&(function(r,i){for(const s of Rr(r))if(!s.field.isKeyField()&&i.data.field(s.field)===null)return!1;return!0})(n,e)&&(function(r,i){for(const s of r.filters)if(!s.matches(i))return!1;return!0})(n,e)&&(function(r,i){return!(r.startAt&&!(function(a,c,u){const h=Mh(a,c,u);return a.inclusive?h<=0:h<0})(r.startAt,Rr(r),i)||r.endAt&&!(function(a,c,u){const h=Mh(a,c,u);return a.inclusive?h>=0:h>0})(r.endAt,Rr(r),i))})(n,e)}function vw(n){return n.collectionGroup||(n.path.length%2==1?n.path.lastSegment():n.path.get(n.path.length-2))}function gp(n){return(e,t)=>{let r=!1;for(const i of Rr(n)){const s=Sw(i,e,t);if(s!==0)return s;r=r||i.field.isKeyField()}return 0}}function Sw(n,e,t){const r=n.field.isKeyField()?j.comparator(e.key,t.key):(function(s,a,c){const u=a.data.field(s),h=c.data.field(s);return u!==null&&h!==null?Gn(u,h):G(42886)})(n.field,e,t);switch(n.dir){case"asc":return r;case"desc":return-1*r;default:return G(19790,{direction:n.dir})}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class mn{constructor(e,t){this.mapKeyFn=e,this.equalsFn=t,this.inner={},this.innerSize=0}get(e){const t=this.mapKeyFn(e),r=this.inner[t];if(r!==void 0){for(const[i,s]of r)if(this.equalsFn(i,e))return s}}has(e){return this.get(e)!==void 0}set(e,t){const r=this.mapKeyFn(e),i=this.inner[r];if(i===void 0)return this.inner[r]=[[e,t]],void this.innerSize++;for(let s=0;s<i.length;s++)if(this.equalsFn(i[s][0],e))return void(i[s]=[e,t]);i.push([e,t]),this.innerSize++}delete(e){const t=this.mapKeyFn(e),r=this.inner[t];if(r===void 0)return!1;for(let i=0;i<r.length;i++)if(this.equalsFn(r[i][0],e))return r.length===1?delete this.inner[t]:r.splice(i,1),this.innerSize--,!0;return!1}forEach(e){Kt(this.inner,((t,r)=>{for(const[i,s]of r)e(i,s)}))}isEmpty(){return Zf(this.inner)}size(){return this.innerSize}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const Rw=new se(j.comparator);function yt(){return Rw}const _p=new se(j.comparator);function Er(...n){let e=_p;for(const t of n)e=e.insert(t.key,t);return e}function yp(n){let e=_p;return n.forEach(((t,r)=>e=e.insert(t,r.overlayedDocument))),e}function an(){return Pr()}function Ep(){return Pr()}function Pr(){return new mn((n=>n.toString()),((n,e)=>n.isEqual(e)))}const Pw=new se(j.comparator),Cw=new me(j.comparator);function Q(...n){let e=Cw;for(const t of n)e=e.add(t);return e}const kw=new me(Y);function Nw(){return kw}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function ja(n,e){if(n.useProto3Json){if(isNaN(e))return{doubleValue:"NaN"};if(e===1/0)return{doubleValue:"Infinity"};if(e===-1/0)return{doubleValue:"-Infinity"}}return{doubleValue:rs(e)?"-0":e}}function Ip(n){return{integerValue:""+n}}function Ow(n,e){return sw(e)?Ip(e):ja(n,e)}/**
 * @license
 * Copyright 2018 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class ks{constructor(){this._=void 0}}function Dw(n,e,t){return n instanceof cs?(function(i,s){const a={fields:{[np]:{stringValue:tp},[ip]:{timestampValue:{seconds:i.seconds,nanos:i.nanoseconds}}}};return s&&Ua(s)&&(s=Ss(s)),s&&(a.fields[rp]=s),{mapValue:a}})(t,e):n instanceof xr?wp(n,e):n instanceof Fr?Ap(n,e):(function(i,s){const a=Tp(i,s),c=Bh(a)+Bh(i.Ae);return Qo(a)&&Qo(i.Ae)?Ip(c):ja(i.serializer,c)})(n,e)}function Lw(n,e,t){return n instanceof xr?wp(n,e):n instanceof Fr?Ap(n,e):t}function Tp(n,e){return n instanceof ls?(function(r){return Qo(r)||(function(s){return!!s&&"doubleValue"in s})(r)})(e)?e:{integerValue:0}:null}class cs extends ks{}class xr extends ks{constructor(e){super(),this.elements=e}}function wp(n,e){const t=bp(e);for(const r of n.elements)t.some((i=>ot(i,r)))||t.push(r);return{arrayValue:{values:t}}}class Fr extends ks{constructor(e){super(),this.elements=e}}function Ap(n,e){let t=bp(e);for(const r of n.elements)t=t.filter((i=>!ot(i,r)));return{arrayValue:{values:t}}}class ls extends ks{constructor(e,t){super(),this.serializer=e,this.Ae=t}}function Bh(n){return ce(n.integerValue||n.doubleValue)}function bp(n){return xa(n)&&n.arrayValue.values?n.arrayValue.values.slice():[]}function Vw(n,e){return n.field.isEqual(e.field)&&(function(r,i){return r instanceof xr&&i instanceof xr||r instanceof Fr&&i instanceof Fr?jn(r.elements,i.elements,ot):r instanceof ls&&i instanceof ls?ot(r.Ae,i.Ae):r instanceof cs&&i instanceof cs})(n.transform,e.transform)}class Mw{constructor(e,t){this.version=e,this.transformResults=t}}class Le{constructor(e,t){this.updateTime=e,this.exists=t}static none(){return new Le}static exists(e){return new Le(void 0,e)}static updateTime(e){return new Le(e)}get isNone(){return this.updateTime===void 0&&this.exists===void 0}isEqual(e){return this.exists===e.exists&&(this.updateTime?!!e.updateTime&&this.updateTime.isEqual(e.updateTime):!e.updateTime)}}function Fi(n,e){return n.updateTime!==void 0?e.isFoundDocument()&&e.version.isEqual(n.updateTime):n.exists===void 0||n.exists===e.isFoundDocument()}class Ns{}function vp(n,e){if(!n.hasLocalMutations||e&&e.fields.length===0)return null;if(e===null)return n.isNoDocument()?new Ga(n.key,Le.none()):new Yr(n.key,n.data,Le.none());{const t=n.data,r=De.empty();let i=new me(Ae.comparator);for(let s of e.fields)if(!i.has(s)){let a=t.field(s);a===null&&s.length>1&&(s=s.popLast(),a=t.field(s)),a===null?r.delete(s):r.set(s,a),i=i.add(s)}return new Wt(n.key,r,new Fe(i.toArray()),Le.none())}}function Uw(n,e,t){n instanceof Yr?(function(i,s,a){const c=i.value.clone(),u=Gh(i.fieldTransforms,s,a.transformResults);c.setAll(u),s.convertToFoundDocument(a.version,c).setHasCommittedMutations()})(n,e,t):n instanceof Wt?(function(i,s,a){if(!Fi(i.precondition,s))return void s.convertToUnknownDocument(a.version);const c=Gh(i.fieldTransforms,s,a.transformResults),u=s.data;u.setAll(Sp(i)),u.setAll(c),s.convertToFoundDocument(a.version,u).setHasCommittedMutations()})(n,e,t):(function(i,s,a){s.convertToNoDocument(a.version).setHasCommittedMutations()})(0,e,t)}function Cr(n,e,t,r){return n instanceof Yr?(function(s,a,c,u){if(!Fi(s.precondition,a))return c;const h=s.value.clone(),f=qh(s.fieldTransforms,u,a);return h.setAll(f),a.convertToFoundDocument(a.version,h).setHasLocalMutations(),null})(n,e,t,r):n instanceof Wt?(function(s,a,c,u){if(!Fi(s.precondition,a))return c;const h=qh(s.fieldTransforms,u,a),f=a.data;return f.setAll(Sp(s)),f.setAll(h),a.convertToFoundDocument(a.version,f).setHasLocalMutations(),c===null?null:c.unionWith(s.fieldMask.fields).unionWith(s.fieldTransforms.map((p=>p.field)))})(n,e,t,r):(function(s,a,c){return Fi(s.precondition,a)?(a.convertToNoDocument(a.version).setHasLocalMutations(),null):c})(n,e,t)}function xw(n,e){let t=null;for(const r of n.fieldTransforms){const i=e.data.field(r.field),s=Tp(r.transform,i||null);s!=null&&(t===null&&(t=De.empty()),t.set(r.field,s))}return t||null}function jh(n,e){return n.type===e.type&&!!n.key.isEqual(e.key)&&!!n.precondition.isEqual(e.precondition)&&!!(function(r,i){return r===void 0&&i===void 0||!(!r||!i)&&jn(r,i,((s,a)=>Vw(s,a)))})(n.fieldTransforms,e.fieldTransforms)&&(n.type===0?n.value.isEqual(e.value):n.type!==1||n.data.isEqual(e.data)&&n.fieldMask.isEqual(e.fieldMask))}class Yr extends Ns{constructor(e,t,r,i=[]){super(),this.key=e,this.value=t,this.precondition=r,this.fieldTransforms=i,this.type=0}getFieldMask(){return null}}class Wt extends Ns{constructor(e,t,r,i,s=[]){super(),this.key=e,this.data=t,this.fieldMask=r,this.precondition=i,this.fieldTransforms=s,this.type=1}getFieldMask(){return this.fieldMask}}function Sp(n){const e=new Map;return n.fieldMask.fields.forEach((t=>{if(!t.isEmpty()){const r=n.data.field(t);e.set(t,r)}})),e}function Gh(n,e,t){const r=new Map;X(n.length===t.length,32656,{Re:t.length,Ve:n.length});for(let i=0;i<t.length;i++){const s=n[i],a=s.transform,c=e.data.field(s.field);r.set(s.field,Lw(a,c,t[i]))}return r}function qh(n,e,t){const r=new Map;for(const i of n){const s=i.transform,a=t.data.field(i.field);r.set(i.field,Dw(s,a,e))}return r}class Ga extends Ns{constructor(e,t){super(),this.key=e,this.precondition=t,this.type=2,this.fieldTransforms=[]}getFieldMask(){return null}}class Rp extends Ns{constructor(e,t){super(),this.key=e,this.precondition=t,this.type=3,this.fieldTransforms=[]}getFieldMask(){return null}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Fw{constructor(e,t,r,i){this.batchId=e,this.localWriteTime=t,this.baseMutations=r,this.mutations=i}applyToRemoteDocument(e,t){const r=t.mutationResults;for(let i=0;i<this.mutations.length;i++){const s=this.mutations[i];s.key.isEqual(e.key)&&Uw(s,e,r[i])}}applyToLocalView(e,t){for(const r of this.baseMutations)r.key.isEqual(e.key)&&(t=Cr(r,e,t,this.localWriteTime));for(const r of this.mutations)r.key.isEqual(e.key)&&(t=Cr(r,e,t,this.localWriteTime));return t}applyToLocalDocumentSet(e,t){const r=Ep();return this.mutations.forEach((i=>{const s=e.get(i.key),a=s.overlayedDocument;let c=this.applyToLocalView(a,s.mutatedFields);c=t.has(i.key)?null:c;const u=vp(a,c);u!==null&&r.set(i.key,u),a.isValidDocument()||a.convertToNoDocument(q.min())})),r}keys(){return this.mutations.reduce(((e,t)=>e.add(t.key)),Q())}isEqual(e){return this.batchId===e.batchId&&jn(this.mutations,e.mutations,((t,r)=>jh(t,r)))&&jn(this.baseMutations,e.baseMutations,((t,r)=>jh(t,r)))}}class qa{constructor(e,t,r,i){this.batch=e,this.commitVersion=t,this.mutationResults=r,this.docVersions=i}static from(e,t,r){X(e.mutations.length===r.length,58842,{me:e.mutations.length,fe:r.length});let i=(function(){return Pw})();const s=e.mutations;for(let a=0;a<s.length;a++)i=i.insert(s[a].key,r[a].version);return new qa(e,t,r,i)}}/**
 * @license
 * Copyright 2022 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Bw{constructor(e,t){this.largestBatchId=e,this.mutation=t}getKey(){return this.mutation.key}isEqual(e){return e!==null&&this.mutation===e.mutation}toString(){return`Overlay{
      largestBatchId: ${this.largestBatchId},
      mutation: ${this.mutation.toString()}
    }`}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class jw{constructor(e,t){this.count=e,this.unchangedNames=t}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */var le,J;function Pp(n){switch(n){case D.OK:return G(64938);case D.CANCELLED:case D.UNKNOWN:case D.DEADLINE_EXCEEDED:case D.RESOURCE_EXHAUSTED:case D.INTERNAL:case D.UNAVAILABLE:case D.UNAUTHENTICATED:return!1;case D.INVALID_ARGUMENT:case D.NOT_FOUND:case D.ALREADY_EXISTS:case D.PERMISSION_DENIED:case D.FAILED_PRECONDITION:case D.ABORTED:case D.OUT_OF_RANGE:case D.UNIMPLEMENTED:case D.DATA_LOSS:return!0;default:return G(15467,{code:n})}}function Cp(n){if(n===void 0)return _t("GRPC error has no .code"),D.UNKNOWN;switch(n){case le.OK:return D.OK;case le.CANCELLED:return D.CANCELLED;case le.UNKNOWN:return D.UNKNOWN;case le.DEADLINE_EXCEEDED:return D.DEADLINE_EXCEEDED;case le.RESOURCE_EXHAUSTED:return D.RESOURCE_EXHAUSTED;case le.INTERNAL:return D.INTERNAL;case le.UNAVAILABLE:return D.UNAVAILABLE;case le.UNAUTHENTICATED:return D.UNAUTHENTICATED;case le.INVALID_ARGUMENT:return D.INVALID_ARGUMENT;case le.NOT_FOUND:return D.NOT_FOUND;case le.ALREADY_EXISTS:return D.ALREADY_EXISTS;case le.PERMISSION_DENIED:return D.PERMISSION_DENIED;case le.FAILED_PRECONDITION:return D.FAILED_PRECONDITION;case le.ABORTED:return D.ABORTED;case le.OUT_OF_RANGE:return D.OUT_OF_RANGE;case le.UNIMPLEMENTED:return D.UNIMPLEMENTED;case le.DATA_LOSS:return D.DATA_LOSS;default:return G(39323,{code:n})}}(J=le||(le={}))[J.OK=0]="OK",J[J.CANCELLED=1]="CANCELLED",J[J.UNKNOWN=2]="UNKNOWN",J[J.INVALID_ARGUMENT=3]="INVALID_ARGUMENT",J[J.DEADLINE_EXCEEDED=4]="DEADLINE_EXCEEDED",J[J.NOT_FOUND=5]="NOT_FOUND",J[J.ALREADY_EXISTS=6]="ALREADY_EXISTS",J[J.PERMISSION_DENIED=7]="PERMISSION_DENIED",J[J.UNAUTHENTICATED=16]="UNAUTHENTICATED",J[J.RESOURCE_EXHAUSTED=8]="RESOURCE_EXHAUSTED",J[J.FAILED_PRECONDITION=9]="FAILED_PRECONDITION",J[J.ABORTED=10]="ABORTED",J[J.OUT_OF_RANGE=11]="OUT_OF_RANGE",J[J.UNIMPLEMENTED=12]="UNIMPLEMENTED",J[J.INTERNAL=13]="INTERNAL",J[J.UNAVAILABLE=14]="UNAVAILABLE",J[J.DATA_LOSS=15]="DATA_LOSS";/**
 * @license
 * Copyright 2023 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function Gw(){return new TextEncoder}/**
 * @license
 * Copyright 2022 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const qw=new xt([4294967295,4294967295],0);function $h(n){const e=Gw().encode(n),t=new Gf;return t.update(e),new Uint8Array(t.digest())}function Hh(n){const e=new DataView(n.buffer),t=e.getUint32(0,!0),r=e.getUint32(4,!0),i=e.getUint32(8,!0),s=e.getUint32(12,!0);return[new xt([t,r],0),new xt([i,s],0)]}class $a{constructor(e,t,r){if(this.bitmap=e,this.padding=t,this.hashCount=r,t<0||t>=8)throw new Ir(`Invalid padding: ${t}`);if(r<0)throw new Ir(`Invalid hash count: ${r}`);if(e.length>0&&this.hashCount===0)throw new Ir(`Invalid hash count: ${r}`);if(e.length===0&&t!==0)throw new Ir(`Invalid padding when bitmap length is 0: ${t}`);this.ge=8*e.length-t,this.pe=xt.fromNumber(this.ge)}ye(e,t,r){let i=e.add(t.multiply(xt.fromNumber(r)));return i.compare(qw)===1&&(i=new xt([i.getBits(0),i.getBits(1)],0)),i.modulo(this.pe).toNumber()}we(e){return!!(this.bitmap[Math.floor(e/8)]&1<<e%8)}mightContain(e){if(this.ge===0)return!1;const t=$h(e),[r,i]=Hh(t);for(let s=0;s<this.hashCount;s++){const a=this.ye(r,i,s);if(!this.we(a))return!1}return!0}static create(e,t,r){const i=e%8==0?0:8-e%8,s=new Uint8Array(Math.ceil(e/8)),a=new $a(s,i,t);return r.forEach((c=>a.insert(c))),a}insert(e){if(this.ge===0)return;const t=$h(e),[r,i]=Hh(t);for(let s=0;s<this.hashCount;s++){const a=this.ye(r,i,s);this.Se(a)}}Se(e){const t=Math.floor(e/8),r=e%8;this.bitmap[t]|=1<<r}}class Ir extends Error{constructor(){super(...arguments),this.name="BloomFilterError"}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Os{constructor(e,t,r,i,s){this.snapshotVersion=e,this.targetChanges=t,this.targetMismatches=r,this.documentUpdates=i,this.resolvedLimboDocuments=s}static createSynthesizedRemoteEventForCurrentChange(e,t,r){const i=new Map;return i.set(e,Qr.createSynthesizedTargetChangeForCurrentChange(e,t,r)),new Os(q.min(),i,new se(Y),yt(),Q())}}class Qr{constructor(e,t,r,i,s){this.resumeToken=e,this.current=t,this.addedDocuments=r,this.modifiedDocuments=i,this.removedDocuments=s}static createSynthesizedTargetChangeForCurrentChange(e,t,r){return new Qr(r,t,Q(),Q(),Q())}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Bi{constructor(e,t,r,i){this.be=e,this.removedTargetIds=t,this.key=r,this.De=i}}class kp{constructor(e,t){this.targetId=e,this.Ce=t}}class Np{constructor(e,t,r=be.EMPTY_BYTE_STRING,i=null){this.state=e,this.targetIds=t,this.resumeToken=r,this.cause=i}}class zh{constructor(){this.ve=0,this.Fe=Kh(),this.Me=be.EMPTY_BYTE_STRING,this.xe=!1,this.Oe=!0}get current(){return this.xe}get resumeToken(){return this.Me}get Ne(){return this.ve!==0}get Be(){return this.Oe}Le(e){e.approximateByteSize()>0&&(this.Oe=!0,this.Me=e)}ke(){let e=Q(),t=Q(),r=Q();return this.Fe.forEach(((i,s)=>{switch(s){case 0:e=e.add(i);break;case 2:t=t.add(i);break;case 1:r=r.add(i);break;default:G(38017,{changeType:s})}})),new Qr(this.Me,this.xe,e,t,r)}qe(){this.Oe=!1,this.Fe=Kh()}Qe(e,t){this.Oe=!0,this.Fe=this.Fe.insert(e,t)}$e(e){this.Oe=!0,this.Fe=this.Fe.remove(e)}Ue(){this.ve+=1}Ke(){this.ve-=1,X(this.ve>=0,3241,{ve:this.ve})}We(){this.Oe=!0,this.xe=!0}}class $w{constructor(e){this.Ge=e,this.ze=new Map,this.je=yt(),this.Je=ki(),this.He=ki(),this.Ye=new se(Y)}Ze(e){for(const t of e.be)e.De&&e.De.isFoundDocument()?this.Xe(t,e.De):this.et(t,e.key,e.De);for(const t of e.removedTargetIds)this.et(t,e.key,e.De)}tt(e){this.forEachTarget(e,(t=>{const r=this.nt(t);switch(e.state){case 0:this.rt(t)&&r.Le(e.resumeToken);break;case 1:r.Ke(),r.Ne||r.qe(),r.Le(e.resumeToken);break;case 2:r.Ke(),r.Ne||this.removeTarget(t);break;case 3:this.rt(t)&&(r.We(),r.Le(e.resumeToken));break;case 4:this.rt(t)&&(this.it(t),r.Le(e.resumeToken));break;default:G(56790,{state:e.state})}}))}forEachTarget(e,t){e.targetIds.length>0?e.targetIds.forEach(t):this.ze.forEach(((r,i)=>{this.rt(i)&&t(i)}))}st(e){const t=e.targetId,r=e.Ce.count,i=this.ot(t);if(i){const s=i.target;if(Xo(s))if(r===0){const a=new j(s.path);this.et(t,a,Te.newNoDocument(a,q.min()))}else X(r===1,20013,{expectedCount:r});else{const a=this._t(t);if(a!==r){const c=this.ut(e),u=c?this.ct(c,e,a):1;if(u!==0){this.it(t);const h=u===2?"TargetPurposeExistenceFilterMismatchBloom":"TargetPurposeExistenceFilterMismatch";this.Ye=this.Ye.insert(t,h)}}}}}ut(e){const t=e.Ce.unchangedNames;if(!t||!t.bits)return null;const{bits:{bitmap:r="",padding:i=0},hashCount:s=0}=t;let a,c;try{a=qt(r).toUint8Array()}catch(u){if(u instanceof ep)return Bn("Decoding the base64 bloom filter in existence filter failed ("+u.message+"); ignoring the bloom filter and falling back to full re-query."),null;throw u}try{c=new $a(a,i,s)}catch(u){return Bn(u instanceof Ir?"BloomFilter error: ":"Applying bloom filter failed: ",u),null}return c.ge===0?null:c}ct(e,t,r){return t.Ce.count===r-this.Pt(e,t.targetId)?0:2}Pt(e,t){const r=this.Ge.getRemoteKeysForTarget(t);let i=0;return r.forEach((s=>{const a=this.Ge.ht(),c=`projects/${a.projectId}/databases/${a.database}/documents/${s.path.canonicalString()}`;e.mightContain(c)||(this.et(t,s,null),i++)})),i}Tt(e){const t=new Map;this.ze.forEach(((s,a)=>{const c=this.ot(a);if(c){if(s.current&&Xo(c.target)){const u=new j(c.target.path);this.It(u).has(a)||this.Et(a,u)||this.et(a,u,Te.newNoDocument(u,e))}s.Be&&(t.set(a,s.ke()),s.qe())}}));let r=Q();this.He.forEach(((s,a)=>{let c=!0;a.forEachWhile((u=>{const h=this.ot(u);return!h||h.purpose==="TargetPurposeLimboResolution"||(c=!1,!1)})),c&&(r=r.add(s))})),this.je.forEach(((s,a)=>a.setReadTime(e)));const i=new Os(e,t,this.Ye,this.je,r);return this.je=yt(),this.Je=ki(),this.He=ki(),this.Ye=new se(Y),i}Xe(e,t){if(!this.rt(e))return;const r=this.Et(e,t.key)?2:0;this.nt(e).Qe(t.key,r),this.je=this.je.insert(t.key,t),this.Je=this.Je.insert(t.key,this.It(t.key).add(e)),this.He=this.He.insert(t.key,this.dt(t.key).add(e))}et(e,t,r){if(!this.rt(e))return;const i=this.nt(e);this.Et(e,t)?i.Qe(t,1):i.$e(t),this.He=this.He.insert(t,this.dt(t).delete(e)),this.He=this.He.insert(t,this.dt(t).add(e)),r&&(this.je=this.je.insert(t,r))}removeTarget(e){this.ze.delete(e)}_t(e){const t=this.nt(e).ke();return this.Ge.getRemoteKeysForTarget(e).size+t.addedDocuments.size-t.removedDocuments.size}Ue(e){this.nt(e).Ue()}nt(e){let t=this.ze.get(e);return t||(t=new zh,this.ze.set(e,t)),t}dt(e){let t=this.He.get(e);return t||(t=new me(Y),this.He=this.He.insert(e,t)),t}It(e){let t=this.Je.get(e);return t||(t=new me(Y),this.Je=this.Je.insert(e,t)),t}rt(e){const t=this.ot(e)!==null;return t||x("WatchChangeAggregator","Detected inactive target",e),t}ot(e){const t=this.ze.get(e);return t&&t.Ne?null:this.Ge.At(e)}it(e){this.ze.set(e,new zh),this.Ge.getRemoteKeysForTarget(e).forEach((t=>{this.et(e,t,null)}))}Et(e,t){return this.Ge.getRemoteKeysForTarget(e).has(t)}}function ki(){return new se(j.comparator)}function Kh(){return new se(j.comparator)}const Hw={asc:"ASCENDING",desc:"DESCENDING"},zw={"<":"LESS_THAN","<=":"LESS_THAN_OR_EQUAL",">":"GREATER_THAN",">=":"GREATER_THAN_OR_EQUAL","==":"EQUAL","!=":"NOT_EQUAL","array-contains":"ARRAY_CONTAINS",in:"IN","not-in":"NOT_IN","array-contains-any":"ARRAY_CONTAINS_ANY"},Kw={and:"AND",or:"OR"};class Ww{constructor(e,t){this.databaseId=e,this.useProto3Json=t}}function ta(n,e){return n.useProto3Json||Kr(e)?e:{value:e}}function us(n,e){return n.useProto3Json?`${new Date(1e3*e.seconds).toISOString().replace(/\.\d*/,"").replace("Z","")}.${("000000000"+e.nanoseconds).slice(-9)}Z`:{seconds:""+e.seconds,nanos:e.nanoseconds}}function Op(n,e){return n.useProto3Json?e.toBase64():e.toUint8Array()}function Yw(n,e){return us(n,e.toTimestamp())}function je(n){return X(!!n,49232),q.fromTimestamp((function(t){const r=Gt(t);return new ne(r.seconds,r.nanos)})(n))}function Ha(n,e){return na(n,e).canonicalString()}function na(n,e){const t=(function(i){return new Z(["projects",i.projectId,"databases",i.database])})(n).child("documents");return e===void 0?t:t.child(e)}function Dp(n){const e=Z.fromString(n);return X(Fp(e),10190,{key:e.toString()}),e}function hs(n,e){return Ha(n.databaseId,e.path)}function kr(n,e){const t=Dp(e);if(t.get(1)!==n.databaseId.projectId)throw new U(D.INVALID_ARGUMENT,"Tried to deserialize key from different project: "+t.get(1)+" vs "+n.databaseId.projectId);if(t.get(3)!==n.databaseId.database)throw new U(D.INVALID_ARGUMENT,"Tried to deserialize key from different database: "+t.get(3)+" vs "+n.databaseId.database);return new j(Vp(t))}function Lp(n,e){return Ha(n.databaseId,e)}function Qw(n){const e=Dp(n);return e.length===4?Z.emptyPath():Vp(e)}function ra(n){return new Z(["projects",n.databaseId.projectId,"databases",n.databaseId.database]).canonicalString()}function Vp(n){return X(n.length>4&&n.get(4)==="documents",29091,{key:n.toString()}),n.popFirst(5)}function Wh(n,e,t){return{name:hs(n,e),fields:t.value.mapValue.fields}}function Jw(n,e){return"found"in e?(function(r,i){X(!!i.found,43571),i.found.name,i.found.updateTime;const s=kr(r,i.found.name),a=je(i.found.updateTime),c=i.found.createTime?je(i.found.createTime):q.min(),u=new De({mapValue:{fields:i.found.fields}});return Te.newFoundDocument(s,a,c,u)})(n,e):"missing"in e?(function(r,i){X(!!i.missing,3894),X(!!i.readTime,22933);const s=kr(r,i.missing),a=je(i.readTime);return Te.newNoDocument(s,a)})(n,e):G(7234,{result:e})}function Xw(n,e){let t;if("targetChange"in e){e.targetChange;const r=(function(h){return h==="NO_CHANGE"?0:h==="ADD"?1:h==="REMOVE"?2:h==="CURRENT"?3:h==="RESET"?4:G(39313,{state:h})})(e.targetChange.targetChangeType||"NO_CHANGE"),i=e.targetChange.targetIds||[],s=(function(h,f){return h.useProto3Json?(X(f===void 0||typeof f=="string",58123),be.fromBase64String(f||"")):(X(f===void 0||f instanceof Buffer||f instanceof Uint8Array,16193),be.fromUint8Array(f||new Uint8Array))})(n,e.targetChange.resumeToken),a=e.targetChange.cause,c=a&&(function(h){const f=h.code===void 0?D.UNKNOWN:Cp(h.code);return new U(f,h.message||"")})(a);t=new Np(r,i,s,c||null)}else if("documentChange"in e){e.documentChange;const r=e.documentChange;r.document,r.document.name,r.document.updateTime;const i=kr(n,r.document.name),s=je(r.document.updateTime),a=r.document.createTime?je(r.document.createTime):q.min(),c=new De({mapValue:{fields:r.document.fields}}),u=Te.newFoundDocument(i,s,a,c),h=r.targetIds||[],f=r.removedTargetIds||[];t=new Bi(h,f,u.key,u)}else if("documentDelete"in e){e.documentDelete;const r=e.documentDelete;r.document;const i=kr(n,r.document),s=r.readTime?je(r.readTime):q.min(),a=Te.newNoDocument(i,s),c=r.removedTargetIds||[];t=new Bi([],c,a.key,a)}else if("documentRemove"in e){e.documentRemove;const r=e.documentRemove;r.document;const i=kr(n,r.document),s=r.removedTargetIds||[];t=new Bi([],s,i,null)}else{if(!("filter"in e))return G(11601,{Rt:e});{e.filter;const r=e.filter;r.targetId;const{count:i=0,unchangedNames:s}=r,a=new jw(i,s),c=r.targetId;t=new kp(c,a)}}return t}function Mp(n,e){let t;if(e instanceof Yr)t={update:Wh(n,e.key,e.value)};else if(e instanceof Ga)t={delete:hs(n,e.key)};else if(e instanceof Wt)t={update:Wh(n,e.key,e.data),updateMask:aA(e.fieldMask)};else{if(!(e instanceof Rp))return G(16599,{Vt:e.type});t={verify:hs(n,e.key)}}return e.fieldTransforms.length>0&&(t.updateTransforms=e.fieldTransforms.map((r=>(function(s,a){const c=a.transform;if(c instanceof cs)return{fieldPath:a.field.canonicalString(),setToServerValue:"REQUEST_TIME"};if(c instanceof xr)return{fieldPath:a.field.canonicalString(),appendMissingElements:{values:c.elements}};if(c instanceof Fr)return{fieldPath:a.field.canonicalString(),removeAllFromArray:{values:c.elements}};if(c instanceof ls)return{fieldPath:a.field.canonicalString(),increment:c.Ae};throw G(20930,{transform:a.transform})})(0,r)))),e.precondition.isNone||(t.currentDocument=(function(i,s){return s.updateTime!==void 0?{updateTime:Yw(i,s.updateTime)}:s.exists!==void 0?{exists:s.exists}:G(27497)})(n,e.precondition)),t}function Zw(n,e){return n&&n.length>0?(X(e!==void 0,14353),n.map((t=>(function(i,s){let a=i.updateTime?je(i.updateTime):je(s);return a.isEqual(q.min())&&(a=je(s)),new Mw(a,i.transformResults||[])})(t,e)))):[]}function eA(n,e){return{documents:[Lp(n,e.path)]}}function tA(n,e){const t={structuredQuery:{}},r=e.path;let i;e.collectionGroup!==null?(i=r,t.structuredQuery.from=[{collectionId:e.collectionGroup,allDescendants:!0}]):(i=r.popLast(),t.structuredQuery.from=[{collectionId:r.lastSegment()}]),t.parent=Lp(n,i);const s=(function(h){if(h.length!==0)return xp(Ye.create(h,"and"))})(e.filters);s&&(t.structuredQuery.where=s);const a=(function(h){if(h.length!==0)return h.map((f=>(function(g){return{field:Sn(g.field),direction:iA(g.dir)}})(f)))})(e.orderBy);a&&(t.structuredQuery.orderBy=a);const c=ta(n,e.limit);return c!==null&&(t.structuredQuery.limit=c),e.startAt&&(t.structuredQuery.startAt=(function(h){return{before:h.inclusive,values:h.position}})(e.startAt)),e.endAt&&(t.structuredQuery.endAt=(function(h){return{before:!h.inclusive,values:h.position}})(e.endAt)),{ft:t,parent:i}}function nA(n){let e=Qw(n.parent);const t=n.structuredQuery,r=t.from?t.from.length:0;let i=null;if(r>0){X(r===1,65062);const f=t.from[0];f.allDescendants?i=f.collectionId:e=e.child(f.collectionId)}let s=[];t.where&&(s=(function(p){const g=Up(p);return g instanceof Ye&&up(g)?g.getFilters():[g]})(t.where));let a=[];t.orderBy&&(a=(function(p){return p.map((g=>(function(P){return new as(Rn(P.field),(function(A){switch(A){case"ASCENDING":return"asc";case"DESCENDING":return"desc";default:return}})(P.direction))})(g)))})(t.orderBy));let c=null;t.limit&&(c=(function(p){let g;return g=typeof p=="object"?p.value:p,Kr(g)?null:g})(t.limit));let u=null;t.startAt&&(u=(function(p){const g=!!p.before,y=p.values||[];return new os(y,g)})(t.startAt));let h=null;return t.endAt&&(h=(function(p){const g=!p.before,y=p.values||[];return new os(y,g)})(t.endAt)),Aw(e,i,a,s,c,"F",u,h)}function rA(n,e){const t=(function(i){switch(i){case"TargetPurposeListen":return null;case"TargetPurposeExistenceFilterMismatch":return"existence-filter-mismatch";case"TargetPurposeExistenceFilterMismatchBloom":return"existence-filter-mismatch-bloom";case"TargetPurposeLimboResolution":return"limbo-document";default:return G(28987,{purpose:i})}})(e.purpose);return t==null?null:{"goog-listen-tags":t}}function Up(n){return n.unaryFilter!==void 0?(function(t){switch(t.unaryFilter.op){case"IS_NAN":const r=Rn(t.unaryFilter.field);return ue.create(r,"==",{doubleValue:NaN});case"IS_NULL":const i=Rn(t.unaryFilter.field);return ue.create(i,"==",{nullValue:"NULL_VALUE"});case"IS_NOT_NAN":const s=Rn(t.unaryFilter.field);return ue.create(s,"!=",{doubleValue:NaN});case"IS_NOT_NULL":const a=Rn(t.unaryFilter.field);return ue.create(a,"!=",{nullValue:"NULL_VALUE"});case"OPERATOR_UNSPECIFIED":return G(61313);default:return G(60726)}})(n):n.fieldFilter!==void 0?(function(t){return ue.create(Rn(t.fieldFilter.field),(function(i){switch(i){case"EQUAL":return"==";case"NOT_EQUAL":return"!=";case"GREATER_THAN":return">";case"GREATER_THAN_OR_EQUAL":return">=";case"LESS_THAN":return"<";case"LESS_THAN_OR_EQUAL":return"<=";case"ARRAY_CONTAINS":return"array-contains";case"IN":return"in";case"NOT_IN":return"not-in";case"ARRAY_CONTAINS_ANY":return"array-contains-any";case"OPERATOR_UNSPECIFIED":return G(58110);default:return G(50506)}})(t.fieldFilter.op),t.fieldFilter.value)})(n):n.compositeFilter!==void 0?(function(t){return Ye.create(t.compositeFilter.filters.map((r=>Up(r))),(function(i){switch(i){case"AND":return"and";case"OR":return"or";default:return G(1026)}})(t.compositeFilter.op))})(n):G(30097,{filter:n})}function iA(n){return Hw[n]}function sA(n){return zw[n]}function oA(n){return Kw[n]}function Sn(n){return{fieldPath:n.canonicalString()}}function Rn(n){return Ae.fromServerFormat(n.fieldPath)}function xp(n){return n instanceof ue?(function(t){if(t.op==="=="){if(Vh(t.value))return{unaryFilter:{field:Sn(t.field),op:"IS_NAN"}};if(Lh(t.value))return{unaryFilter:{field:Sn(t.field),op:"IS_NULL"}}}else if(t.op==="!="){if(Vh(t.value))return{unaryFilter:{field:Sn(t.field),op:"IS_NOT_NAN"}};if(Lh(t.value))return{unaryFilter:{field:Sn(t.field),op:"IS_NOT_NULL"}}}return{fieldFilter:{field:Sn(t.field),op:sA(t.op),value:t.value}}})(n):n instanceof Ye?(function(t){const r=t.getFilters().map((i=>xp(i)));return r.length===1?r[0]:{compositeFilter:{op:oA(t.op),filters:r}}})(n):G(54877,{filter:n})}function aA(n){const e=[];return n.fields.forEach((t=>e.push(t.canonicalString()))),{fieldPaths:e}}function Fp(n){return n.length>=4&&n.get(0)==="projects"&&n.get(2)==="databases"}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Ot{constructor(e,t,r,i,s=q.min(),a=q.min(),c=be.EMPTY_BYTE_STRING,u=null){this.target=e,this.targetId=t,this.purpose=r,this.sequenceNumber=i,this.snapshotVersion=s,this.lastLimboFreeSnapshotVersion=a,this.resumeToken=c,this.expectedCount=u}withSequenceNumber(e){return new Ot(this.target,this.targetId,this.purpose,e,this.snapshotVersion,this.lastLimboFreeSnapshotVersion,this.resumeToken,this.expectedCount)}withResumeToken(e,t){return new Ot(this.target,this.targetId,this.purpose,this.sequenceNumber,t,this.lastLimboFreeSnapshotVersion,e,null)}withExpectedCount(e){return new Ot(this.target,this.targetId,this.purpose,this.sequenceNumber,this.snapshotVersion,this.lastLimboFreeSnapshotVersion,this.resumeToken,e)}withLastLimboFreeSnapshotVersion(e){return new Ot(this.target,this.targetId,this.purpose,this.sequenceNumber,this.snapshotVersion,e,this.resumeToken,this.expectedCount)}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class cA{constructor(e){this.yt=e}}function lA(n){const e=nA({parent:n.parent,structuredQuery:n.structuredQuery});return n.limitType==="LAST"?ea(e,e.limit,"L"):e}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class uA{constructor(){this.Cn=new hA}addToCollectionParentIndex(e,t){return this.Cn.add(t),L.resolve()}getCollectionParents(e,t){return L.resolve(this.Cn.getEntries(t))}addFieldIndex(e,t){return L.resolve()}deleteFieldIndex(e,t){return L.resolve()}deleteAllFieldIndexes(e){return L.resolve()}createTargetIndexes(e,t){return L.resolve()}getDocumentsMatchingTarget(e,t){return L.resolve(null)}getIndexType(e,t){return L.resolve(0)}getFieldIndexes(e,t){return L.resolve([])}getNextCollectionGroupToUpdate(e){return L.resolve(null)}getMinOffset(e,t){return L.resolve(jt.min())}getMinOffsetFromCollectionGroup(e,t){return L.resolve(jt.min())}updateCollectionGroup(e,t,r){return L.resolve()}updateIndexEntries(e,t){return L.resolve()}}class hA{constructor(){this.index={}}add(e){const t=e.lastSegment(),r=e.popLast(),i=this.index[t]||new me(Z.comparator),s=!i.has(r);return this.index[t]=i.add(r),s}has(e){const t=e.lastSegment(),r=e.popLast(),i=this.index[t];return i&&i.has(r)}getEntries(e){return(this.index[e]||new me(Z.comparator)).toArray()}}/**
 * @license
 * Copyright 2018 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const Yh={didRun:!1,sequenceNumbersCollected:0,targetsRemoved:0,documentsRemoved:0},Bp=41943040;class Me{static withCacheSize(e){return new Me(e,Me.DEFAULT_COLLECTION_PERCENTILE,Me.DEFAULT_MAX_SEQUENCE_NUMBERS_TO_COLLECT)}constructor(e,t,r){this.cacheSizeCollectionThreshold=e,this.percentileToCollect=t,this.maximumSequenceNumbersToCollect=r}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */Me.DEFAULT_COLLECTION_PERCENTILE=10,Me.DEFAULT_MAX_SEQUENCE_NUMBERS_TO_COLLECT=1e3,Me.DEFAULT=new Me(Bp,Me.DEFAULT_COLLECTION_PERCENTILE,Me.DEFAULT_MAX_SEQUENCE_NUMBERS_TO_COLLECT),Me.DISABLED=new Me(-1,0,0);/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class $n{constructor(e){this.ar=e}next(){return this.ar+=2,this.ar}static ur(){return new $n(0)}static cr(){return new $n(-1)}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const Qh="LruGarbageCollector",dA=1048576;function Jh([n,e],[t,r]){const i=Y(n,t);return i===0?Y(e,r):i}class fA{constructor(e){this.Ir=e,this.buffer=new me(Jh),this.Er=0}dr(){return++this.Er}Ar(e){const t=[e,this.dr()];if(this.buffer.size<this.Ir)this.buffer=this.buffer.add(t);else{const r=this.buffer.last();Jh(t,r)<0&&(this.buffer=this.buffer.delete(r).add(t))}}get maxValue(){return this.buffer.last()[0]}}class pA{constructor(e,t,r){this.garbageCollector=e,this.asyncQueue=t,this.localStore=r,this.Rr=null}start(){this.garbageCollector.params.cacheSizeCollectionThreshold!==-1&&this.Vr(6e4)}stop(){this.Rr&&(this.Rr.cancel(),this.Rr=null)}get started(){return this.Rr!==null}Vr(e){x(Qh,`Garbage collection scheduled in ${e}ms`),this.Rr=this.asyncQueue.enqueueAfterDelay("lru_garbage_collection",e,(async()=>{this.Rr=null;try{await this.localStore.collectGarbage(this.garbageCollector)}catch(t){Jn(t)?x(Qh,"Ignoring IndexedDB error during garbage collection: ",t):await Qn(t)}await this.Vr(3e5)}))}}class mA{constructor(e,t){this.mr=e,this.params=t}calculateTargetCount(e,t){return this.mr.gr(e).next((r=>Math.floor(t/100*r)))}nthSequenceNumber(e,t){if(t===0)return L.resolve(vs.ce);const r=new fA(t);return this.mr.forEachTarget(e,(i=>r.Ar(i.sequenceNumber))).next((()=>this.mr.pr(e,(i=>r.Ar(i))))).next((()=>r.maxValue))}removeTargets(e,t,r){return this.mr.removeTargets(e,t,r)}removeOrphanedDocuments(e,t){return this.mr.removeOrphanedDocuments(e,t)}collect(e,t){return this.params.cacheSizeCollectionThreshold===-1?(x("LruGarbageCollector","Garbage collection skipped; disabled"),L.resolve(Yh)):this.getCacheSize(e).next((r=>r<this.params.cacheSizeCollectionThreshold?(x("LruGarbageCollector",`Garbage collection skipped; Cache size ${r} is lower than threshold ${this.params.cacheSizeCollectionThreshold}`),Yh):this.yr(e,t)))}getCacheSize(e){return this.mr.getCacheSize(e)}yr(e,t){let r,i,s,a,c,u,h;const f=Date.now();return this.calculateTargetCount(e,this.params.percentileToCollect).next((p=>(p>this.params.maximumSequenceNumbersToCollect?(x("LruGarbageCollector",`Capping sequence numbers to collect down to the maximum of ${this.params.maximumSequenceNumbersToCollect} from ${p}`),i=this.params.maximumSequenceNumbersToCollect):i=p,a=Date.now(),this.nthSequenceNumber(e,i)))).next((p=>(r=p,c=Date.now(),this.removeTargets(e,r,t)))).next((p=>(s=p,u=Date.now(),this.removeOrphanedDocuments(e,r)))).next((p=>(h=Date.now(),bn()<=W.DEBUG&&x("LruGarbageCollector",`LRU Garbage Collection
	Counted targets in ${a-f}ms
	Determined least recently used ${i} in `+(c-a)+`ms
	Removed ${s} targets in `+(u-c)+`ms
	Removed ${p} documents in `+(h-u)+`ms
Total Duration: ${h-f}ms`),L.resolve({didRun:!0,sequenceNumbersCollected:i,targetsRemoved:s,documentsRemoved:p}))))}}function gA(n,e){return new mA(n,e)}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class _A{constructor(){this.changes=new mn((e=>e.toString()),((e,t)=>e.isEqual(t))),this.changesApplied=!1}addEntry(e){this.assertNotApplied(),this.changes.set(e.key,e)}removeEntry(e,t){this.assertNotApplied(),this.changes.set(e,Te.newInvalidDocument(e).setReadTime(t))}getEntry(e,t){this.assertNotApplied();const r=this.changes.get(t);return r!==void 0?L.resolve(r):this.getFromCache(e,t)}getEntries(e,t){return this.getAllFromCache(e,t)}apply(e){return this.assertNotApplied(),this.changesApplied=!0,this.applyChanges(e)}assertNotApplied(){}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 *//**
 * @license
 * Copyright 2022 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class yA{constructor(e,t){this.overlayedDocument=e,this.mutatedFields=t}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class EA{constructor(e,t,r,i){this.remoteDocumentCache=e,this.mutationQueue=t,this.documentOverlayCache=r,this.indexManager=i}getDocument(e,t){let r=null;return this.documentOverlayCache.getOverlay(e,t).next((i=>(r=i,this.remoteDocumentCache.getEntry(e,t)))).next((i=>(r!==null&&Cr(r.mutation,i,Fe.empty(),ne.now()),i)))}getDocuments(e,t){return this.remoteDocumentCache.getEntries(e,t).next((r=>this.getLocalViewOfDocuments(e,r,Q()).next((()=>r))))}getLocalViewOfDocuments(e,t,r=Q()){const i=an();return this.populateOverlays(e,i,t).next((()=>this.computeViews(e,t,i,r).next((s=>{let a=Er();return s.forEach(((c,u)=>{a=a.insert(c,u.overlayedDocument)})),a}))))}getOverlayedDocuments(e,t){const r=an();return this.populateOverlays(e,r,t).next((()=>this.computeViews(e,t,r,Q())))}populateOverlays(e,t,r){const i=[];return r.forEach((s=>{t.has(s)||i.push(s)})),this.documentOverlayCache.getOverlays(e,i).next((s=>{s.forEach(((a,c)=>{t.set(a,c)}))}))}computeViews(e,t,r,i){let s=yt();const a=Pr(),c=(function(){return Pr()})();return t.forEach(((u,h)=>{const f=r.get(h.key);i.has(h.key)&&(f===void 0||f.mutation instanceof Wt)?s=s.insert(h.key,h):f!==void 0?(a.set(h.key,f.mutation.getFieldMask()),Cr(f.mutation,h,f.mutation.getFieldMask(),ne.now())):a.set(h.key,Fe.empty())})),this.recalculateAndSaveOverlays(e,s).next((u=>(u.forEach(((h,f)=>a.set(h,f))),t.forEach(((h,f)=>c.set(h,new yA(f,a.get(h)??null)))),c)))}recalculateAndSaveOverlays(e,t){const r=Pr();let i=new se(((a,c)=>a-c)),s=Q();return this.mutationQueue.getAllMutationBatchesAffectingDocumentKeys(e,t).next((a=>{for(const c of a)c.keys().forEach((u=>{const h=t.get(u);if(h===null)return;let f=r.get(u)||Fe.empty();f=c.applyToLocalView(h,f),r.set(u,f);const p=(i.get(c.batchId)||Q()).add(u);i=i.insert(c.batchId,p)}))})).next((()=>{const a=[],c=i.getReverseIterator();for(;c.hasNext();){const u=c.getNext(),h=u.key,f=u.value,p=Ep();f.forEach((g=>{if(!s.has(g)){const y=vp(t.get(g),r.get(g));y!==null&&p.set(g,y),s=s.add(g)}})),a.push(this.documentOverlayCache.saveOverlays(e,h,p))}return L.waitFor(a)})).next((()=>r))}recalculateAndSaveOverlaysForDocumentKeys(e,t){return this.remoteDocumentCache.getEntries(e,t).next((r=>this.recalculateAndSaveOverlays(e,r)))}getDocumentsMatchingQuery(e,t,r,i){return(function(a){return j.isDocumentKey(a.path)&&a.collectionGroup===null&&a.filters.length===0})(t)?this.getDocumentsMatchingDocumentQuery(e,t.path):pp(t)?this.getDocumentsMatchingCollectionGroupQuery(e,t,r,i):this.getDocumentsMatchingCollectionQuery(e,t,r,i)}getNextDocuments(e,t,r,i){return this.remoteDocumentCache.getAllFromCollectionGroup(e,t,r,i).next((s=>{const a=i-s.size>0?this.documentOverlayCache.getOverlaysForCollectionGroup(e,t,r.largestBatchId,i-s.size):L.resolve(an());let c=Lr,u=s;return a.next((h=>L.forEach(h,((f,p)=>(c<p.largestBatchId&&(c=p.largestBatchId),s.get(f)?L.resolve():this.remoteDocumentCache.getEntry(e,f).next((g=>{u=u.insert(f,g)}))))).next((()=>this.populateOverlays(e,h,s))).next((()=>this.computeViews(e,u,h,Q()))).next((f=>({batchId:c,changes:yp(f)})))))}))}getDocumentsMatchingDocumentQuery(e,t){return this.getDocument(e,new j(t)).next((r=>{let i=Er();return r.isFoundDocument()&&(i=i.insert(r.key,r)),i}))}getDocumentsMatchingCollectionGroupQuery(e,t,r,i){const s=t.collectionGroup;let a=Er();return this.indexManager.getCollectionParents(e,s).next((c=>L.forEach(c,(u=>{const h=(function(p,g){return new Wr(g,null,p.explicitOrderBy.slice(),p.filters.slice(),p.limit,p.limitType,p.startAt,p.endAt)})(t,u.child(s));return this.getDocumentsMatchingCollectionQuery(e,h,r,i).next((f=>{f.forEach(((p,g)=>{a=a.insert(p,g)}))}))})).next((()=>a))))}getDocumentsMatchingCollectionQuery(e,t,r,i){let s;return this.documentOverlayCache.getOverlaysForCollection(e,t.path,r.largestBatchId).next((a=>(s=a,this.remoteDocumentCache.getDocumentsMatchingQuery(e,t,r,s,i)))).next((a=>{s.forEach(((u,h)=>{const f=h.getKey();a.get(f)===null&&(a=a.insert(f,Te.newInvalidDocument(f)))}));let c=Er();return a.forEach(((u,h)=>{const f=s.get(u);f!==void 0&&Cr(f.mutation,h,Fe.empty(),ne.now()),Cs(t,h)&&(c=c.insert(u,h))})),c}))}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class IA{constructor(e){this.serializer=e,this.Lr=new Map,this.kr=new Map}getBundleMetadata(e,t){return L.resolve(this.Lr.get(t))}saveBundleMetadata(e,t){return this.Lr.set(t.id,(function(i){return{id:i.id,version:i.version,createTime:je(i.createTime)}})(t)),L.resolve()}getNamedQuery(e,t){return L.resolve(this.kr.get(t))}saveNamedQuery(e,t){return this.kr.set(t.name,(function(i){return{name:i.name,query:lA(i.bundledQuery),readTime:je(i.readTime)}})(t)),L.resolve()}}/**
 * @license
 * Copyright 2022 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class TA{constructor(){this.overlays=new se(j.comparator),this.qr=new Map}getOverlay(e,t){return L.resolve(this.overlays.get(t))}getOverlays(e,t){const r=an();return L.forEach(t,(i=>this.getOverlay(e,i).next((s=>{s!==null&&r.set(i,s)})))).next((()=>r))}saveOverlays(e,t,r){return r.forEach(((i,s)=>{this.St(e,t,s)})),L.resolve()}removeOverlaysForBatchId(e,t,r){const i=this.qr.get(r);return i!==void 0&&(i.forEach((s=>this.overlays=this.overlays.remove(s))),this.qr.delete(r)),L.resolve()}getOverlaysForCollection(e,t,r){const i=an(),s=t.length+1,a=new j(t.child("")),c=this.overlays.getIteratorFrom(a);for(;c.hasNext();){const u=c.getNext().value,h=u.getKey();if(!t.isPrefixOf(h.path))break;h.path.length===s&&u.largestBatchId>r&&i.set(u.getKey(),u)}return L.resolve(i)}getOverlaysForCollectionGroup(e,t,r,i){let s=new se(((h,f)=>h-f));const a=this.overlays.getIterator();for(;a.hasNext();){const h=a.getNext().value;if(h.getKey().getCollectionGroup()===t&&h.largestBatchId>r){let f=s.get(h.largestBatchId);f===null&&(f=an(),s=s.insert(h.largestBatchId,f)),f.set(h.getKey(),h)}}const c=an(),u=s.getIterator();for(;u.hasNext()&&(u.getNext().value.forEach(((h,f)=>c.set(h,f))),!(c.size()>=i)););return L.resolve(c)}St(e,t,r){const i=this.overlays.get(r.key);if(i!==null){const a=this.qr.get(i.largestBatchId).delete(r.key);this.qr.set(i.largestBatchId,a)}this.overlays=this.overlays.insert(r.key,new Bw(t,r));let s=this.qr.get(t);s===void 0&&(s=Q(),this.qr.set(t,s)),this.qr.set(t,s.add(r.key))}}/**
 * @license
 * Copyright 2024 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class wA{constructor(){this.sessionToken=be.EMPTY_BYTE_STRING}getSessionToken(e){return L.resolve(this.sessionToken)}setSessionToken(e,t){return this.sessionToken=t,L.resolve()}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class za{constructor(){this.Qr=new me(Ie.$r),this.Ur=new me(Ie.Kr)}isEmpty(){return this.Qr.isEmpty()}addReference(e,t){const r=new Ie(e,t);this.Qr=this.Qr.add(r),this.Ur=this.Ur.add(r)}Wr(e,t){e.forEach((r=>this.addReference(r,t)))}removeReference(e,t){this.Gr(new Ie(e,t))}zr(e,t){e.forEach((r=>this.removeReference(r,t)))}jr(e){const t=new j(new Z([])),r=new Ie(t,e),i=new Ie(t,e+1),s=[];return this.Ur.forEachInRange([r,i],(a=>{this.Gr(a),s.push(a.key)})),s}Jr(){this.Qr.forEach((e=>this.Gr(e)))}Gr(e){this.Qr=this.Qr.delete(e),this.Ur=this.Ur.delete(e)}Hr(e){const t=new j(new Z([])),r=new Ie(t,e),i=new Ie(t,e+1);let s=Q();return this.Ur.forEachInRange([r,i],(a=>{s=s.add(a.key)})),s}containsKey(e){const t=new Ie(e,0),r=this.Qr.firstAfterOrEqual(t);return r!==null&&e.isEqual(r.key)}}class Ie{constructor(e,t){this.key=e,this.Yr=t}static $r(e,t){return j.comparator(e.key,t.key)||Y(e.Yr,t.Yr)}static Kr(e,t){return Y(e.Yr,t.Yr)||j.comparator(e.key,t.key)}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class AA{constructor(e,t){this.indexManager=e,this.referenceDelegate=t,this.mutationQueue=[],this.tr=1,this.Zr=new me(Ie.$r)}checkEmpty(e){return L.resolve(this.mutationQueue.length===0)}addMutationBatch(e,t,r,i){const s=this.tr;this.tr++,this.mutationQueue.length>0&&this.mutationQueue[this.mutationQueue.length-1];const a=new Fw(s,t,r,i);this.mutationQueue.push(a);for(const c of i)this.Zr=this.Zr.add(new Ie(c.key,s)),this.indexManager.addToCollectionParentIndex(e,c.key.path.popLast());return L.resolve(a)}lookupMutationBatch(e,t){return L.resolve(this.Xr(t))}getNextMutationBatchAfterBatchId(e,t){const r=t+1,i=this.ei(r),s=i<0?0:i;return L.resolve(this.mutationQueue.length>s?this.mutationQueue[s]:null)}getHighestUnacknowledgedBatchId(){return L.resolve(this.mutationQueue.length===0?Ma:this.tr-1)}getAllMutationBatches(e){return L.resolve(this.mutationQueue.slice())}getAllMutationBatchesAffectingDocumentKey(e,t){const r=new Ie(t,0),i=new Ie(t,Number.POSITIVE_INFINITY),s=[];return this.Zr.forEachInRange([r,i],(a=>{const c=this.Xr(a.Yr);s.push(c)})),L.resolve(s)}getAllMutationBatchesAffectingDocumentKeys(e,t){let r=new me(Y);return t.forEach((i=>{const s=new Ie(i,0),a=new Ie(i,Number.POSITIVE_INFINITY);this.Zr.forEachInRange([s,a],(c=>{r=r.add(c.Yr)}))})),L.resolve(this.ti(r))}getAllMutationBatchesAffectingQuery(e,t){const r=t.path,i=r.length+1;let s=r;j.isDocumentKey(s)||(s=s.child(""));const a=new Ie(new j(s),0);let c=new me(Y);return this.Zr.forEachWhile((u=>{const h=u.key.path;return!!r.isPrefixOf(h)&&(h.length===i&&(c=c.add(u.Yr)),!0)}),a),L.resolve(this.ti(c))}ti(e){const t=[];return e.forEach((r=>{const i=this.Xr(r);i!==null&&t.push(i)})),t}removeMutationBatch(e,t){X(this.ni(t.batchId,"removed")===0,55003),this.mutationQueue.shift();let r=this.Zr;return L.forEach(t.mutations,(i=>{const s=new Ie(i.key,t.batchId);return r=r.delete(s),this.referenceDelegate.markPotentiallyOrphaned(e,i.key)})).next((()=>{this.Zr=r}))}ir(e){}containsKey(e,t){const r=new Ie(t,0),i=this.Zr.firstAfterOrEqual(r);return L.resolve(t.isEqual(i&&i.key))}performConsistencyCheck(e){return this.mutationQueue.length,L.resolve()}ni(e,t){return this.ei(e)}ei(e){return this.mutationQueue.length===0?0:e-this.mutationQueue[0].batchId}Xr(e){const t=this.ei(e);return t<0||t>=this.mutationQueue.length?null:this.mutationQueue[t]}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class bA{constructor(e){this.ri=e,this.docs=(function(){return new se(j.comparator)})(),this.size=0}setIndexManager(e){this.indexManager=e}addEntry(e,t){const r=t.key,i=this.docs.get(r),s=i?i.size:0,a=this.ri(t);return this.docs=this.docs.insert(r,{document:t.mutableCopy(),size:a}),this.size+=a-s,this.indexManager.addToCollectionParentIndex(e,r.path.popLast())}removeEntry(e){const t=this.docs.get(e);t&&(this.docs=this.docs.remove(e),this.size-=t.size)}getEntry(e,t){const r=this.docs.get(t);return L.resolve(r?r.document.mutableCopy():Te.newInvalidDocument(t))}getEntries(e,t){let r=yt();return t.forEach((i=>{const s=this.docs.get(i);r=r.insert(i,s?s.document.mutableCopy():Te.newInvalidDocument(i))})),L.resolve(r)}getDocumentsMatchingQuery(e,t,r,i){let s=yt();const a=t.path,c=new j(a.child("__id-9223372036854775808__")),u=this.docs.getIteratorFrom(c);for(;u.hasNext();){const{key:h,value:{document:f}}=u.getNext();if(!a.isPrefixOf(h.path))break;h.path.length>a.length+1||tw(ew(f),r)<=0||(i.has(f.key)||Cs(t,f))&&(s=s.insert(f.key,f.mutableCopy()))}return L.resolve(s)}getAllFromCollectionGroup(e,t,r,i){G(9500)}ii(e,t){return L.forEach(this.docs,(r=>t(r)))}newChangeBuffer(e){return new vA(this)}getSize(e){return L.resolve(this.size)}}class vA extends _A{constructor(e){super(),this.Nr=e}applyChanges(e){const t=[];return this.changes.forEach(((r,i)=>{i.isValidDocument()?t.push(this.Nr.addEntry(e,i)):this.Nr.removeEntry(r)})),L.waitFor(t)}getFromCache(e,t){return this.Nr.getEntry(e,t)}getAllFromCache(e,t){return this.Nr.getEntries(e,t)}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class SA{constructor(e){this.persistence=e,this.si=new mn((t=>Fa(t)),Ba),this.lastRemoteSnapshotVersion=q.min(),this.highestTargetId=0,this.oi=0,this._i=new za,this.targetCount=0,this.ai=$n.ur()}forEachTarget(e,t){return this.si.forEach(((r,i)=>t(i))),L.resolve()}getLastRemoteSnapshotVersion(e){return L.resolve(this.lastRemoteSnapshotVersion)}getHighestSequenceNumber(e){return L.resolve(this.oi)}allocateTargetId(e){return this.highestTargetId=this.ai.next(),L.resolve(this.highestTargetId)}setTargetsMetadata(e,t,r){return r&&(this.lastRemoteSnapshotVersion=r),t>this.oi&&(this.oi=t),L.resolve()}Pr(e){this.si.set(e.target,e);const t=e.targetId;t>this.highestTargetId&&(this.ai=new $n(t),this.highestTargetId=t),e.sequenceNumber>this.oi&&(this.oi=e.sequenceNumber)}addTargetData(e,t){return this.Pr(t),this.targetCount+=1,L.resolve()}updateTargetData(e,t){return this.Pr(t),L.resolve()}removeTargetData(e,t){return this.si.delete(t.target),this._i.jr(t.targetId),this.targetCount-=1,L.resolve()}removeTargets(e,t,r){let i=0;const s=[];return this.si.forEach(((a,c)=>{c.sequenceNumber<=t&&r.get(c.targetId)===null&&(this.si.delete(a),s.push(this.removeMatchingKeysForTargetId(e,c.targetId)),i++)})),L.waitFor(s).next((()=>i))}getTargetCount(e){return L.resolve(this.targetCount)}getTargetData(e,t){const r=this.si.get(t)||null;return L.resolve(r)}addMatchingKeys(e,t,r){return this._i.Wr(t,r),L.resolve()}removeMatchingKeys(e,t,r){this._i.zr(t,r);const i=this.persistence.referenceDelegate,s=[];return i&&t.forEach((a=>{s.push(i.markPotentiallyOrphaned(e,a))})),L.waitFor(s)}removeMatchingKeysForTargetId(e,t){return this._i.jr(t),L.resolve()}getMatchingKeysForTargetId(e,t){const r=this._i.Hr(t);return L.resolve(r)}containsKey(e,t){return L.resolve(this._i.containsKey(t))}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class jp{constructor(e,t){this.ui={},this.overlays={},this.ci=new vs(0),this.li=!1,this.li=!0,this.hi=new wA,this.referenceDelegate=e(this),this.Pi=new SA(this),this.indexManager=new uA,this.remoteDocumentCache=(function(i){return new bA(i)})((r=>this.referenceDelegate.Ti(r))),this.serializer=new cA(t),this.Ii=new IA(this.serializer)}start(){return Promise.resolve()}shutdown(){return this.li=!1,Promise.resolve()}get started(){return this.li}setDatabaseDeletedListener(){}setNetworkEnabled(){}getIndexManager(e){return this.indexManager}getDocumentOverlayCache(e){let t=this.overlays[e.toKey()];return t||(t=new TA,this.overlays[e.toKey()]=t),t}getMutationQueue(e,t){let r=this.ui[e.toKey()];return r||(r=new AA(t,this.referenceDelegate),this.ui[e.toKey()]=r),r}getGlobalsCache(){return this.hi}getTargetCache(){return this.Pi}getRemoteDocumentCache(){return this.remoteDocumentCache}getBundleCache(){return this.Ii}runTransaction(e,t,r){x("MemoryPersistence","Starting transaction:",e);const i=new RA(this.ci.next());return this.referenceDelegate.Ei(),r(i).next((s=>this.referenceDelegate.di(i).next((()=>s)))).toPromise().then((s=>(i.raiseOnCommittedEvent(),s)))}Ai(e,t){return L.or(Object.values(this.ui).map((r=>()=>r.containsKey(e,t))))}}class RA extends rw{constructor(e){super(),this.currentSequenceNumber=e}}class Ka{constructor(e){this.persistence=e,this.Ri=new za,this.Vi=null}static mi(e){return new Ka(e)}get fi(){if(this.Vi)return this.Vi;throw G(60996)}addReference(e,t,r){return this.Ri.addReference(r,t),this.fi.delete(r.toString()),L.resolve()}removeReference(e,t,r){return this.Ri.removeReference(r,t),this.fi.add(r.toString()),L.resolve()}markPotentiallyOrphaned(e,t){return this.fi.add(t.toString()),L.resolve()}removeTarget(e,t){this.Ri.jr(t.targetId).forEach((i=>this.fi.add(i.toString())));const r=this.persistence.getTargetCache();return r.getMatchingKeysForTargetId(e,t.targetId).next((i=>{i.forEach((s=>this.fi.add(s.toString())))})).next((()=>r.removeTargetData(e,t)))}Ei(){this.Vi=new Set}di(e){const t=this.persistence.getRemoteDocumentCache().newChangeBuffer();return L.forEach(this.fi,(r=>{const i=j.fromPath(r);return this.gi(e,i).next((s=>{s||t.removeEntry(i,q.min())}))})).next((()=>(this.Vi=null,t.apply(e))))}updateLimboDocument(e,t){return this.gi(e,t).next((r=>{r?this.fi.delete(t.toString()):this.fi.add(t.toString())}))}Ti(e){return 0}gi(e,t){return L.or([()=>L.resolve(this.Ri.containsKey(t)),()=>this.persistence.getTargetCache().containsKey(e,t),()=>this.persistence.Ai(e,t)])}}class ds{constructor(e,t){this.persistence=e,this.pi=new mn((r=>ow(r.path)),((r,i)=>r.isEqual(i))),this.garbageCollector=gA(this,t)}static mi(e,t){return new ds(e,t)}Ei(){}di(e){return L.resolve()}forEachTarget(e,t){return this.persistence.getTargetCache().forEachTarget(e,t)}gr(e){const t=this.wr(e);return this.persistence.getTargetCache().getTargetCount(e).next((r=>t.next((i=>r+i))))}wr(e){let t=0;return this.pr(e,(r=>{t++})).next((()=>t))}pr(e,t){return L.forEach(this.pi,((r,i)=>this.br(e,r,i).next((s=>s?L.resolve():t(i)))))}removeTargets(e,t,r){return this.persistence.getTargetCache().removeTargets(e,t,r)}removeOrphanedDocuments(e,t){let r=0;const i=this.persistence.getRemoteDocumentCache(),s=i.newChangeBuffer();return i.ii(e,(a=>this.br(e,a,t).next((c=>{c||(r++,s.removeEntry(a,q.min()))})))).next((()=>s.apply(e))).next((()=>r))}markPotentiallyOrphaned(e,t){return this.pi.set(t,e.currentSequenceNumber),L.resolve()}removeTarget(e,t){const r=t.withSequenceNumber(e.currentSequenceNumber);return this.persistence.getTargetCache().updateTargetData(e,r)}addReference(e,t,r){return this.pi.set(r,e.currentSequenceNumber),L.resolve()}removeReference(e,t,r){return this.pi.set(r,e.currentSequenceNumber),L.resolve()}updateLimboDocument(e,t){return this.pi.set(t,e.currentSequenceNumber),L.resolve()}Ti(e){let t=e.key.toString().length;return e.isFoundDocument()&&(t+=Ui(e.data.value)),t}br(e,t,r){return L.or([()=>this.persistence.Ai(e,t),()=>this.persistence.getTargetCache().containsKey(e,t),()=>{const i=this.pi.get(t);return L.resolve(i!==void 0&&i>r)}])}getCacheSize(e){return this.persistence.getRemoteDocumentCache().getSize(e)}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Wa{constructor(e,t,r,i){this.targetId=e,this.fromCache=t,this.Es=r,this.ds=i}static As(e,t){let r=Q(),i=Q();for(const s of t.docChanges)switch(s.type){case 0:r=r.add(s.doc.key);break;case 1:i=i.add(s.doc.key)}return new Wa(e,t.fromCache,r,i)}}/**
 * @license
 * Copyright 2023 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class PA{constructor(){this._documentReadCount=0}get documentReadCount(){return this._documentReadCount}incrementDocumentReadCount(e){this._documentReadCount+=e}}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class CA{constructor(){this.Rs=!1,this.Vs=!1,this.fs=100,this.gs=(function(){return vy()?8:iw(Ce())>0?6:4})()}initialize(e,t){this.ps=e,this.indexManager=t,this.Rs=!0}getDocumentsMatchingQuery(e,t,r,i){const s={result:null};return this.ys(e,t).next((a=>{s.result=a})).next((()=>{if(!s.result)return this.ws(e,t,i,r).next((a=>{s.result=a}))})).next((()=>{if(s.result)return;const a=new PA;return this.Ss(e,t,a).next((c=>{if(s.result=c,this.Vs)return this.bs(e,t,a,c.size)}))})).next((()=>s.result))}bs(e,t,r,i){return r.documentReadCount<this.fs?(bn()<=W.DEBUG&&x("QueryEngine","SDK will not create cache indexes for query:",vn(t),"since it only creates cache indexes for collection contains","more than or equal to",this.fs,"documents"),L.resolve()):(bn()<=W.DEBUG&&x("QueryEngine","Query:",vn(t),"scans",r.documentReadCount,"local documents and returns",i,"documents as results."),r.documentReadCount>this.gs*i?(bn()<=W.DEBUG&&x("QueryEngine","The SDK decides to create cache indexes for query:",vn(t),"as using cache indexes may help improve performance."),this.indexManager.createTargetIndexes(e,tt(t))):L.resolve())}ys(e,t){if(Fh(t))return L.resolve(null);let r=tt(t);return this.indexManager.getIndexType(e,r).next((i=>i===0?null:(t.limit!==null&&i===1&&(t=ea(t,null,"F"),r=tt(t)),this.indexManager.getDocumentsMatchingTarget(e,r).next((s=>{const a=Q(...s);return this.ps.getDocuments(e,a).next((c=>this.indexManager.getMinOffset(e,r).next((u=>{const h=this.Ds(t,c);return this.Cs(t,h,a,u.readTime)?this.ys(e,ea(t,null,"F")):this.vs(e,h,t,u)}))))})))))}ws(e,t,r,i){return Fh(t)||i.isEqual(q.min())?L.resolve(null):this.ps.getDocuments(e,r).next((s=>{const a=this.Ds(t,s);return this.Cs(t,a,r,i)?L.resolve(null):(bn()<=W.DEBUG&&x("QueryEngine","Re-using previous result from %s to execute query: %s",i.toString(),vn(t)),this.vs(e,a,t,ZT(i,Lr)).next((c=>c)))}))}Ds(e,t){let r=new me(gp(e));return t.forEach(((i,s)=>{Cs(e,s)&&(r=r.add(s))})),r}Cs(e,t,r,i){if(e.limit===null)return!1;if(r.size!==t.size)return!0;const s=e.limitType==="F"?t.last():t.first();return!!s&&(s.hasPendingWrites||s.version.compareTo(i)>0)}Ss(e,t,r){return bn()<=W.DEBUG&&x("QueryEngine","Using full collection scan to execute query:",vn(t)),this.ps.getDocumentsMatchingQuery(e,t,jt.min(),r)}vs(e,t,r,i){return this.ps.getDocumentsMatchingQuery(e,r,i).next((s=>(t.forEach((a=>{s=s.insert(a.key,a)})),s)))}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const Ya="LocalStore",kA=3e8;class NA{constructor(e,t,r,i){this.persistence=e,this.Fs=t,this.serializer=i,this.Ms=new se(Y),this.xs=new mn((s=>Fa(s)),Ba),this.Os=new Map,this.Ns=e.getRemoteDocumentCache(),this.Pi=e.getTargetCache(),this.Ii=e.getBundleCache(),this.Bs(r)}Bs(e){this.documentOverlayCache=this.persistence.getDocumentOverlayCache(e),this.indexManager=this.persistence.getIndexManager(e),this.mutationQueue=this.persistence.getMutationQueue(e,this.indexManager),this.localDocuments=new EA(this.Ns,this.mutationQueue,this.documentOverlayCache,this.indexManager),this.Ns.setIndexManager(this.indexManager),this.Fs.initialize(this.localDocuments,this.indexManager)}collectGarbage(e){return this.persistence.runTransaction("Collect garbage","readwrite-primary",(t=>e.collect(t,this.Ms)))}}function OA(n,e,t,r){return new NA(n,e,t,r)}async function Gp(n,e){const t=z(n);return await t.persistence.runTransaction("Handle user change","readonly",(r=>{let i;return t.mutationQueue.getAllMutationBatches(r).next((s=>(i=s,t.Bs(e),t.mutationQueue.getAllMutationBatches(r)))).next((s=>{const a=[],c=[];let u=Q();for(const h of i){a.push(h.batchId);for(const f of h.mutations)u=u.add(f.key)}for(const h of s){c.push(h.batchId);for(const f of h.mutations)u=u.add(f.key)}return t.localDocuments.getDocuments(r,u).next((h=>({Ls:h,removedBatchIds:a,addedBatchIds:c})))}))}))}function DA(n,e){const t=z(n);return t.persistence.runTransaction("Acknowledge batch","readwrite-primary",(r=>{const i=e.batch.keys(),s=t.Ns.newChangeBuffer({trackRemovals:!0});return(function(c,u,h,f){const p=h.batch,g=p.keys();let y=L.resolve();return g.forEach((P=>{y=y.next((()=>f.getEntry(u,P))).next((R=>{const A=h.docVersions.get(P);X(A!==null,48541),R.version.compareTo(A)<0&&(p.applyToRemoteDocument(R,h),R.isValidDocument()&&(R.setReadTime(h.commitVersion),f.addEntry(R)))}))})),y.next((()=>c.mutationQueue.removeMutationBatch(u,p)))})(t,r,e,s).next((()=>s.apply(r))).next((()=>t.mutationQueue.performConsistencyCheck(r))).next((()=>t.documentOverlayCache.removeOverlaysForBatchId(r,i,e.batch.batchId))).next((()=>t.localDocuments.recalculateAndSaveOverlaysForDocumentKeys(r,(function(c){let u=Q();for(let h=0;h<c.mutationResults.length;++h)c.mutationResults[h].transformResults.length>0&&(u=u.add(c.batch.mutations[h].key));return u})(e)))).next((()=>t.localDocuments.getDocuments(r,i)))}))}function qp(n){const e=z(n);return e.persistence.runTransaction("Get last remote snapshot version","readonly",(t=>e.Pi.getLastRemoteSnapshotVersion(t)))}function LA(n,e){const t=z(n),r=e.snapshotVersion;let i=t.Ms;return t.persistence.runTransaction("Apply remote event","readwrite-primary",(s=>{const a=t.Ns.newChangeBuffer({trackRemovals:!0});i=t.Ms;const c=[];e.targetChanges.forEach(((f,p)=>{const g=i.get(p);if(!g)return;c.push(t.Pi.removeMatchingKeys(s,f.removedDocuments,p).next((()=>t.Pi.addMatchingKeys(s,f.addedDocuments,p))));let y=g.withSequenceNumber(s.currentSequenceNumber);e.targetMismatches.get(p)!==null?y=y.withResumeToken(be.EMPTY_BYTE_STRING,q.min()).withLastLimboFreeSnapshotVersion(q.min()):f.resumeToken.approximateByteSize()>0&&(y=y.withResumeToken(f.resumeToken,r)),i=i.insert(p,y),(function(R,A,O){return R.resumeToken.approximateByteSize()===0||A.snapshotVersion.toMicroseconds()-R.snapshotVersion.toMicroseconds()>=kA?!0:O.addedDocuments.size+O.modifiedDocuments.size+O.removedDocuments.size>0})(g,y,f)&&c.push(t.Pi.updateTargetData(s,y))}));let u=yt(),h=Q();if(e.documentUpdates.forEach((f=>{e.resolvedLimboDocuments.has(f)&&c.push(t.persistence.referenceDelegate.updateLimboDocument(s,f))})),c.push(VA(s,a,e.documentUpdates).next((f=>{u=f.ks,h=f.qs}))),!r.isEqual(q.min())){const f=t.Pi.getLastRemoteSnapshotVersion(s).next((p=>t.Pi.setTargetsMetadata(s,s.currentSequenceNumber,r)));c.push(f)}return L.waitFor(c).next((()=>a.apply(s))).next((()=>t.localDocuments.getLocalViewOfDocuments(s,u,h))).next((()=>u))})).then((s=>(t.Ms=i,s)))}function VA(n,e,t){let r=Q(),i=Q();return t.forEach((s=>r=r.add(s))),e.getEntries(n,r).next((s=>{let a=yt();return t.forEach(((c,u)=>{const h=s.get(c);u.isFoundDocument()!==h.isFoundDocument()&&(i=i.add(c)),u.isNoDocument()&&u.version.isEqual(q.min())?(e.removeEntry(c,u.readTime),a=a.insert(c,u)):!h.isValidDocument()||u.version.compareTo(h.version)>0||u.version.compareTo(h.version)===0&&h.hasPendingWrites?(e.addEntry(u),a=a.insert(c,u)):x(Ya,"Ignoring outdated watch update for ",c,". Current version:",h.version," Watch version:",u.version)})),{ks:a,qs:i}}))}function MA(n,e){const t=z(n);return t.persistence.runTransaction("Get next mutation batch","readonly",(r=>(e===void 0&&(e=Ma),t.mutationQueue.getNextMutationBatchAfterBatchId(r,e))))}function UA(n,e){const t=z(n);return t.persistence.runTransaction("Allocate target","readwrite",(r=>{let i;return t.Pi.getTargetData(r,e).next((s=>s?(i=s,L.resolve(i)):t.Pi.allocateTargetId(r).next((a=>(i=new Ot(e,a,"TargetPurposeListen",r.currentSequenceNumber),t.Pi.addTargetData(r,i).next((()=>i)))))))})).then((r=>{const i=t.Ms.get(r.targetId);return(i===null||r.snapshotVersion.compareTo(i.snapshotVersion)>0)&&(t.Ms=t.Ms.insert(r.targetId,r),t.xs.set(e,r.targetId)),r}))}async function ia(n,e,t){const r=z(n),i=r.Ms.get(e),s=t?"readwrite":"readwrite-primary";try{t||await r.persistence.runTransaction("Release target",s,(a=>r.persistence.referenceDelegate.removeTarget(a,i)))}catch(a){if(!Jn(a))throw a;x(Ya,`Failed to update sequence numbers for target ${e}: ${a}`)}r.Ms=r.Ms.remove(e),r.xs.delete(i.target)}function Xh(n,e,t){const r=z(n);let i=q.min(),s=Q();return r.persistence.runTransaction("Execute query","readwrite",(a=>(function(u,h,f){const p=z(u),g=p.xs.get(f);return g!==void 0?L.resolve(p.Ms.get(g)):p.Pi.getTargetData(h,f)})(r,a,tt(e)).next((c=>{if(c)return i=c.lastLimboFreeSnapshotVersion,r.Pi.getMatchingKeysForTargetId(a,c.targetId).next((u=>{s=u}))})).next((()=>r.Fs.getDocumentsMatchingQuery(a,e,t?i:q.min(),t?s:Q()))).next((c=>(xA(r,vw(e),c),{documents:c,Qs:s})))))}function xA(n,e,t){let r=n.Os.get(e)||q.min();t.forEach(((i,s)=>{s.readTime.compareTo(r)>0&&(r=s.readTime)})),n.Os.set(e,r)}class Zh{constructor(){this.activeTargetIds=Nw()}zs(e){this.activeTargetIds=this.activeTargetIds.add(e)}js(e){this.activeTargetIds=this.activeTargetIds.delete(e)}Gs(){const e={activeTargetIds:this.activeTargetIds.toArray(),updateTimeMs:Date.now()};return JSON.stringify(e)}}class FA{constructor(){this.Mo=new Zh,this.xo={},this.onlineStateHandler=null,this.sequenceNumberHandler=null}addPendingMutation(e){}updateMutationState(e,t,r){}addLocalQueryTarget(e,t=!0){return t&&this.Mo.zs(e),this.xo[e]||"not-current"}updateQueryState(e,t,r){this.xo[e]=t}removeLocalQueryTarget(e){this.Mo.js(e)}isLocalQueryTarget(e){return this.Mo.activeTargetIds.has(e)}clearQueryState(e){delete this.xo[e]}getAllActiveQueryTargets(){return this.Mo.activeTargetIds}isActiveQueryTarget(e){return this.Mo.activeTargetIds.has(e)}start(){return this.Mo=new Zh,Promise.resolve()}handleUserChange(e,t,r){}setOnlineState(e){}shutdown(){}writeSequenceNumber(e){}notifyBundleLoaded(e){}}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class BA{Oo(e){}shutdown(){}}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const ed="ConnectivityMonitor";class td{constructor(){this.No=()=>this.Bo(),this.Lo=()=>this.ko(),this.qo=[],this.Qo()}Oo(e){this.qo.push(e)}shutdown(){window.removeEventListener("online",this.No),window.removeEventListener("offline",this.Lo)}Qo(){window.addEventListener("online",this.No),window.addEventListener("offline",this.Lo)}Bo(){x(ed,"Network connectivity changed: AVAILABLE");for(const e of this.qo)e(0)}ko(){x(ed,"Network connectivity changed: UNAVAILABLE");for(const e of this.qo)e(1)}static v(){return typeof window<"u"&&window.addEventListener!==void 0&&window.removeEventListener!==void 0}}/**
 * @license
 * Copyright 2023 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */let Ni=null;function sa(){return Ni===null?Ni=(function(){return 268435456+Math.round(2147483648*Math.random())})():Ni++,"0x"+Ni.toString(16)}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const Ao="RestConnection",jA={BatchGetDocuments:"batchGet",Commit:"commit",RunQuery:"runQuery",RunAggregationQuery:"runAggregationQuery"};class GA{get $o(){return!1}constructor(e){this.databaseInfo=e,this.databaseId=e.databaseId;const t=e.ssl?"https":"http",r=encodeURIComponent(this.databaseId.projectId),i=encodeURIComponent(this.databaseId.database);this.Uo=t+"://"+e.host,this.Ko=`projects/${r}/databases/${i}`,this.Wo=this.databaseId.database===is?`project_id=${r}`:`project_id=${r}&database_id=${i}`}Go(e,t,r,i,s){const a=sa(),c=this.zo(e,t.toUriEncodedString());x(Ao,`Sending RPC '${e}' ${a}:`,c,r);const u={"google-cloud-resource-prefix":this.Ko,"x-goog-request-params":this.Wo};this.jo(u,i,s);const{host:h}=new URL(c),f=zn(h);return this.Jo(e,c,u,r,f).then((p=>(x(Ao,`Received RPC '${e}' ${a}: `,p),p)),(p=>{throw Bn(Ao,`RPC '${e}' ${a} failed with error: `,p,"url: ",c,"request:",r),p}))}Ho(e,t,r,i,s,a){return this.Go(e,t,r,i,s)}jo(e,t,r){e["X-Goog-Api-Client"]=(function(){return"gl-js/ fire/"+Yn})(),e["Content-Type"]="text/plain",this.databaseInfo.appId&&(e["X-Firebase-GMPID"]=this.databaseInfo.appId),t&&t.headers.forEach(((i,s)=>e[s]=i)),r&&r.headers.forEach(((i,s)=>e[s]=i))}zo(e,t){const r=jA[e];return`${this.Uo}/v1/${t}:${r}`}terminate(){}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class qA{constructor(e){this.Yo=e.Yo,this.Zo=e.Zo}Xo(e){this.e_=e}t_(e){this.n_=e}r_(e){this.i_=e}onMessage(e){this.s_=e}close(){this.Zo()}send(e){this.Yo(e)}o_(){this.e_()}__(){this.n_()}a_(e){this.i_(e)}u_(e){this.s_(e)}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const Re="WebChannelConnection";class $A extends GA{constructor(e){super(e),this.c_=[],this.forceLongPolling=e.forceLongPolling,this.autoDetectLongPolling=e.autoDetectLongPolling,this.useFetchStreams=e.useFetchStreams,this.longPollingOptions=e.longPollingOptions}Jo(e,t,r,i,s){const a=sa();return new Promise(((c,u)=>{const h=new qf;h.setWithCredentials(!0),h.listenOnce($f.COMPLETE,(()=>{try{switch(h.getLastErrorCode()){case Mi.NO_ERROR:const p=h.getResponseJson();x(Re,`XHR for RPC '${e}' ${a} received:`,JSON.stringify(p)),c(p);break;case Mi.TIMEOUT:x(Re,`RPC '${e}' ${a} timed out`),u(new U(D.DEADLINE_EXCEEDED,"Request time out"));break;case Mi.HTTP_ERROR:const g=h.getStatus();if(x(Re,`RPC '${e}' ${a} failed with status:`,g,"response text:",h.getResponseText()),g>0){let y=h.getResponseJson();Array.isArray(y)&&(y=y[0]);const P=y==null?void 0:y.error;if(P&&P.status&&P.message){const R=(function(O){const C=O.toLowerCase().replace(/_/g,"-");return Object.values(D).indexOf(C)>=0?C:D.UNKNOWN})(P.status);u(new U(R,P.message))}else u(new U(D.UNKNOWN,"Server responded with status "+h.getStatus()))}else u(new U(D.UNAVAILABLE,"Connection failed."));break;default:G(9055,{l_:e,streamId:a,h_:h.getLastErrorCode(),P_:h.getLastError()})}}finally{x(Re,`RPC '${e}' ${a} completed.`)}}));const f=JSON.stringify(i);x(Re,`RPC '${e}' ${a} sending request:`,i),h.send(t,"POST",f,r,15)}))}T_(e,t,r){const i=sa(),s=[this.Uo,"/","google.firestore.v1.Firestore","/",e,"/channel"],a=Kf(),c=zf(),u={httpSessionIdParam:"gsessionid",initMessageHeaders:{},messageUrlParams:{database:`projects/${this.databaseId.projectId}/databases/${this.databaseId.database}`},sendRawJson:!0,supportsCrossDomainXhr:!0,internalChannelParams:{forwardChannelRequestTimeoutMs:6e5},forceLongPolling:this.forceLongPolling,detectBufferingProxy:this.autoDetectLongPolling},h=this.longPollingOptions.timeoutSeconds;h!==void 0&&(u.longPollingTimeout=Math.round(1e3*h)),this.useFetchStreams&&(u.useFetchStreams=!0),this.jo(u.initMessageHeaders,t,r),u.encodeInitMessageHeaders=!0;const f=s.join("");x(Re,`Creating RPC '${e}' stream ${i}: ${f}`,u);const p=a.createWebChannel(f,u);this.I_(p);let g=!1,y=!1;const P=new qA({Yo:A=>{y?x(Re,`Not sending because RPC '${e}' stream ${i} is closed:`,A):(g||(x(Re,`Opening RPC '${e}' stream ${i} transport.`),p.open(),g=!0),x(Re,`RPC '${e}' stream ${i} sending:`,A),p.send(A))},Zo:()=>p.close()}),R=(A,O,C)=>{A.listen(O,(N=>{try{C(N)}catch(V){setTimeout((()=>{throw V}),0)}}))};return R(p,yr.EventType.OPEN,(()=>{y||(x(Re,`RPC '${e}' stream ${i} transport opened.`),P.o_())})),R(p,yr.EventType.CLOSE,(()=>{y||(y=!0,x(Re,`RPC '${e}' stream ${i} transport closed`),P.a_(),this.E_(p))})),R(p,yr.EventType.ERROR,(A=>{y||(y=!0,Bn(Re,`RPC '${e}' stream ${i} transport errored. Name:`,A.name,"Message:",A.message),P.a_(new U(D.UNAVAILABLE,"The operation could not be completed")))})),R(p,yr.EventType.MESSAGE,(A=>{var O;if(!y){const C=A.data[0];X(!!C,16349);const N=C,V=(N==null?void 0:N.error)||((O=N[0])==null?void 0:O.error);if(V){x(Re,`RPC '${e}' stream ${i} received error:`,V);const B=V.status;let F=(function(E){const b=le[E];if(b!==void 0)return Cp(b)})(B),T=V.message;F===void 0&&(F=D.INTERNAL,T="Unknown error status: "+B+" with message "+V.message),y=!0,P.a_(new U(F,T)),p.close()}else x(Re,`RPC '${e}' stream ${i} received:`,C),P.u_(C)}})),R(c,Hf.STAT_EVENT,(A=>{A.stat===Ko.PROXY?x(Re,`RPC '${e}' stream ${i} detected buffering proxy`):A.stat===Ko.NOPROXY&&x(Re,`RPC '${e}' stream ${i} detected no buffering proxy`)})),setTimeout((()=>{P.__()}),0),P}terminate(){this.c_.forEach((e=>e.close())),this.c_=[]}I_(e){this.c_.push(e)}E_(e){this.c_=this.c_.filter((t=>t===e))}}function bo(){return typeof document<"u"?document:null}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function Ds(n){return new Ww(n,!0)}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Qa{constructor(e,t,r=1e3,i=1.5,s=6e4){this.Mi=e,this.timerId=t,this.d_=r,this.A_=i,this.R_=s,this.V_=0,this.m_=null,this.f_=Date.now(),this.reset()}reset(){this.V_=0}g_(){this.V_=this.R_}p_(e){this.cancel();const t=Math.floor(this.V_+this.y_()),r=Math.max(0,Date.now()-this.f_),i=Math.max(0,t-r);i>0&&x("ExponentialBackoff",`Backing off for ${i} ms (base delay: ${this.V_} ms, delay with jitter: ${t} ms, last attempt: ${r} ms ago)`),this.m_=this.Mi.enqueueAfterDelay(this.timerId,i,(()=>(this.f_=Date.now(),e()))),this.V_*=this.A_,this.V_<this.d_&&(this.V_=this.d_),this.V_>this.R_&&(this.V_=this.R_)}w_(){this.m_!==null&&(this.m_.skipDelay(),this.m_=null)}cancel(){this.m_!==null&&(this.m_.cancel(),this.m_=null)}y_(){return(Math.random()-.5)*this.V_}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const nd="PersistentStream";class $p{constructor(e,t,r,i,s,a,c,u){this.Mi=e,this.S_=r,this.b_=i,this.connection=s,this.authCredentialsProvider=a,this.appCheckCredentialsProvider=c,this.listener=u,this.state=0,this.D_=0,this.C_=null,this.v_=null,this.stream=null,this.F_=0,this.M_=new Qa(e,t)}x_(){return this.state===1||this.state===5||this.O_()}O_(){return this.state===2||this.state===3}start(){this.F_=0,this.state!==4?this.auth():this.N_()}async stop(){this.x_()&&await this.close(0)}B_(){this.state=0,this.M_.reset()}L_(){this.O_()&&this.C_===null&&(this.C_=this.Mi.enqueueAfterDelay(this.S_,6e4,(()=>this.k_())))}q_(e){this.Q_(),this.stream.send(e)}async k_(){if(this.O_())return this.close(0)}Q_(){this.C_&&(this.C_.cancel(),this.C_=null)}U_(){this.v_&&(this.v_.cancel(),this.v_=null)}async close(e,t){this.Q_(),this.U_(),this.M_.cancel(),this.D_++,e!==4?this.M_.reset():t&&t.code===D.RESOURCE_EXHAUSTED?(_t(t.toString()),_t("Using maximum backoff delay to prevent overloading the backend."),this.M_.g_()):t&&t.code===D.UNAUTHENTICATED&&this.state!==3&&(this.authCredentialsProvider.invalidateToken(),this.appCheckCredentialsProvider.invalidateToken()),this.stream!==null&&(this.K_(),this.stream.close(),this.stream=null),this.state=e,await this.listener.r_(t)}K_(){}auth(){this.state=1;const e=this.W_(this.D_),t=this.D_;Promise.all([this.authCredentialsProvider.getToken(),this.appCheckCredentialsProvider.getToken()]).then((([r,i])=>{this.D_===t&&this.G_(r,i)}),(r=>{e((()=>{const i=new U(D.UNKNOWN,"Fetching auth token failed: "+r.message);return this.z_(i)}))}))}G_(e,t){const r=this.W_(this.D_);this.stream=this.j_(e,t),this.stream.Xo((()=>{r((()=>this.listener.Xo()))})),this.stream.t_((()=>{r((()=>(this.state=2,this.v_=this.Mi.enqueueAfterDelay(this.b_,1e4,(()=>(this.O_()&&(this.state=3),Promise.resolve()))),this.listener.t_())))})),this.stream.r_((i=>{r((()=>this.z_(i)))})),this.stream.onMessage((i=>{r((()=>++this.F_==1?this.J_(i):this.onNext(i)))}))}N_(){this.state=5,this.M_.p_((async()=>{this.state=0,this.start()}))}z_(e){return x(nd,`close with error: ${e}`),this.stream=null,this.close(4,e)}W_(e){return t=>{this.Mi.enqueueAndForget((()=>this.D_===e?t():(x(nd,"stream callback skipped by getCloseGuardedDispatcher."),Promise.resolve())))}}}class HA extends $p{constructor(e,t,r,i,s,a){super(e,"listen_stream_connection_backoff","listen_stream_idle","health_check_timeout",t,r,i,a),this.serializer=s}j_(e,t){return this.connection.T_("Listen",e,t)}J_(e){return this.onNext(e)}onNext(e){this.M_.reset();const t=Xw(this.serializer,e),r=(function(s){if(!("targetChange"in s))return q.min();const a=s.targetChange;return a.targetIds&&a.targetIds.length?q.min():a.readTime?je(a.readTime):q.min()})(e);return this.listener.H_(t,r)}Y_(e){const t={};t.database=ra(this.serializer),t.addTarget=(function(s,a){let c;const u=a.target;if(c=Xo(u)?{documents:eA(s,u)}:{query:tA(s,u).ft},c.targetId=a.targetId,a.resumeToken.approximateByteSize()>0){c.resumeToken=Op(s,a.resumeToken);const h=ta(s,a.expectedCount);h!==null&&(c.expectedCount=h)}else if(a.snapshotVersion.compareTo(q.min())>0){c.readTime=us(s,a.snapshotVersion.toTimestamp());const h=ta(s,a.expectedCount);h!==null&&(c.expectedCount=h)}return c})(this.serializer,e);const r=rA(this.serializer,e);r&&(t.labels=r),this.q_(t)}Z_(e){const t={};t.database=ra(this.serializer),t.removeTarget=e,this.q_(t)}}class zA extends $p{constructor(e,t,r,i,s,a){super(e,"write_stream_connection_backoff","write_stream_idle","health_check_timeout",t,r,i,a),this.serializer=s}get X_(){return this.F_>0}start(){this.lastStreamToken=void 0,super.start()}K_(){this.X_&&this.ea([])}j_(e,t){return this.connection.T_("Write",e,t)}J_(e){return X(!!e.streamToken,31322),this.lastStreamToken=e.streamToken,X(!e.writeResults||e.writeResults.length===0,55816),this.listener.ta()}onNext(e){X(!!e.streamToken,12678),this.lastStreamToken=e.streamToken,this.M_.reset();const t=Zw(e.writeResults,e.commitTime),r=je(e.commitTime);return this.listener.na(r,t)}ra(){const e={};e.database=ra(this.serializer),this.q_(e)}ea(e){const t={streamToken:this.lastStreamToken,writes:e.map((r=>Mp(this.serializer,r)))};this.q_(t)}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class KA{}class WA extends KA{constructor(e,t,r,i){super(),this.authCredentials=e,this.appCheckCredentials=t,this.connection=r,this.serializer=i,this.ia=!1}sa(){if(this.ia)throw new U(D.FAILED_PRECONDITION,"The client has already been terminated.")}Go(e,t,r,i){return this.sa(),Promise.all([this.authCredentials.getToken(),this.appCheckCredentials.getToken()]).then((([s,a])=>this.connection.Go(e,na(t,r),i,s,a))).catch((s=>{throw s.name==="FirebaseError"?(s.code===D.UNAUTHENTICATED&&(this.authCredentials.invalidateToken(),this.appCheckCredentials.invalidateToken()),s):new U(D.UNKNOWN,s.toString())}))}Ho(e,t,r,i,s){return this.sa(),Promise.all([this.authCredentials.getToken(),this.appCheckCredentials.getToken()]).then((([a,c])=>this.connection.Ho(e,na(t,r),i,a,c,s))).catch((a=>{throw a.name==="FirebaseError"?(a.code===D.UNAUTHENTICATED&&(this.authCredentials.invalidateToken(),this.appCheckCredentials.invalidateToken()),a):new U(D.UNKNOWN,a.toString())}))}terminate(){this.ia=!0,this.connection.terminate()}}class YA{constructor(e,t){this.asyncQueue=e,this.onlineStateHandler=t,this.state="Unknown",this.oa=0,this._a=null,this.aa=!0}ua(){this.oa===0&&(this.ca("Unknown"),this._a=this.asyncQueue.enqueueAfterDelay("online_state_timeout",1e4,(()=>(this._a=null,this.la("Backend didn't respond within 10 seconds."),this.ca("Offline"),Promise.resolve()))))}ha(e){this.state==="Online"?this.ca("Unknown"):(this.oa++,this.oa>=1&&(this.Pa(),this.la(`Connection failed 1 times. Most recent error: ${e.toString()}`),this.ca("Offline")))}set(e){this.Pa(),this.oa=0,e==="Online"&&(this.aa=!1),this.ca(e)}ca(e){e!==this.state&&(this.state=e,this.onlineStateHandler(e))}la(e){const t=`Could not reach Cloud Firestore backend. ${e}
This typically indicates that your device does not have a healthy Internet connection at the moment. The client will operate in offline mode until it is able to successfully connect to the backend.`;this.aa?(_t(t),this.aa=!1):x("OnlineStateTracker",t)}Pa(){this._a!==null&&(this._a.cancel(),this._a=null)}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const fn="RemoteStore";class QA{constructor(e,t,r,i,s){this.localStore=e,this.datastore=t,this.asyncQueue=r,this.remoteSyncer={},this.Ta=[],this.Ia=new Map,this.Ea=new Set,this.da=[],this.Aa=s,this.Aa.Oo((a=>{r.enqueueAndForget((async()=>{gn(this)&&(x(fn,"Restarting streams for network reachability change."),await(async function(u){const h=z(u);h.Ea.add(4),await Jr(h),h.Ra.set("Unknown"),h.Ea.delete(4),await Ls(h)})(this))}))})),this.Ra=new YA(r,i)}}async function Ls(n){if(gn(n))for(const e of n.da)await e(!0)}async function Jr(n){for(const e of n.da)await e(!1)}function Hp(n,e){const t=z(n);t.Ia.has(e.targetId)||(t.Ia.set(e.targetId,e),ec(t)?Za(t):Xn(t).O_()&&Xa(t,e))}function Ja(n,e){const t=z(n),r=Xn(t);t.Ia.delete(e),r.O_()&&zp(t,e),t.Ia.size===0&&(r.O_()?r.L_():gn(t)&&t.Ra.set("Unknown"))}function Xa(n,e){if(n.Va.Ue(e.targetId),e.resumeToken.approximateByteSize()>0||e.snapshotVersion.compareTo(q.min())>0){const t=n.remoteSyncer.getRemoteKeysForTarget(e.targetId).size;e=e.withExpectedCount(t)}Xn(n).Y_(e)}function zp(n,e){n.Va.Ue(e),Xn(n).Z_(e)}function Za(n){n.Va=new $w({getRemoteKeysForTarget:e=>n.remoteSyncer.getRemoteKeysForTarget(e),At:e=>n.Ia.get(e)||null,ht:()=>n.datastore.serializer.databaseId}),Xn(n).start(),n.Ra.ua()}function ec(n){return gn(n)&&!Xn(n).x_()&&n.Ia.size>0}function gn(n){return z(n).Ea.size===0}function Kp(n){n.Va=void 0}async function JA(n){n.Ra.set("Online")}async function XA(n){n.Ia.forEach(((e,t)=>{Xa(n,e)}))}async function ZA(n,e){Kp(n),ec(n)?(n.Ra.ha(e),Za(n)):n.Ra.set("Unknown")}async function eb(n,e,t){if(n.Ra.set("Online"),e instanceof Np&&e.state===2&&e.cause)try{await(async function(i,s){const a=s.cause;for(const c of s.targetIds)i.Ia.has(c)&&(await i.remoteSyncer.rejectListen(c,a),i.Ia.delete(c),i.Va.removeTarget(c))})(n,e)}catch(r){x(fn,"Failed to remove targets %s: %s ",e.targetIds.join(","),r),await fs(n,r)}else if(e instanceof Bi?n.Va.Ze(e):e instanceof kp?n.Va.st(e):n.Va.tt(e),!t.isEqual(q.min()))try{const r=await qp(n.localStore);t.compareTo(r)>=0&&await(function(s,a){const c=s.Va.Tt(a);return c.targetChanges.forEach(((u,h)=>{if(u.resumeToken.approximateByteSize()>0){const f=s.Ia.get(h);f&&s.Ia.set(h,f.withResumeToken(u.resumeToken,a))}})),c.targetMismatches.forEach(((u,h)=>{const f=s.Ia.get(u);if(!f)return;s.Ia.set(u,f.withResumeToken(be.EMPTY_BYTE_STRING,f.snapshotVersion)),zp(s,u);const p=new Ot(f.target,u,h,f.sequenceNumber);Xa(s,p)})),s.remoteSyncer.applyRemoteEvent(c)})(n,t)}catch(r){x(fn,"Failed to raise snapshot:",r),await fs(n,r)}}async function fs(n,e,t){if(!Jn(e))throw e;n.Ea.add(1),await Jr(n),n.Ra.set("Offline"),t||(t=()=>qp(n.localStore)),n.asyncQueue.enqueueRetryable((async()=>{x(fn,"Retrying IndexedDB access"),await t(),n.Ea.delete(1),await Ls(n)}))}function Wp(n,e){return e().catch((t=>fs(n,t,e)))}async function Vs(n){const e=z(n),t=Ht(e);let r=e.Ta.length>0?e.Ta[e.Ta.length-1].batchId:Ma;for(;tb(e);)try{const i=await MA(e.localStore,r);if(i===null){e.Ta.length===0&&t.L_();break}r=i.batchId,nb(e,i)}catch(i){await fs(e,i)}Yp(e)&&Qp(e)}function tb(n){return gn(n)&&n.Ta.length<10}function nb(n,e){n.Ta.push(e);const t=Ht(n);t.O_()&&t.X_&&t.ea(e.mutations)}function Yp(n){return gn(n)&&!Ht(n).x_()&&n.Ta.length>0}function Qp(n){Ht(n).start()}async function rb(n){Ht(n).ra()}async function ib(n){const e=Ht(n);for(const t of n.Ta)e.ea(t.mutations)}async function sb(n,e,t){const r=n.Ta.shift(),i=qa.from(r,e,t);await Wp(n,(()=>n.remoteSyncer.applySuccessfulWrite(i))),await Vs(n)}async function ob(n,e){e&&Ht(n).X_&&await(async function(r,i){if((function(a){return Pp(a)&&a!==D.ABORTED})(i.code)){const s=r.Ta.shift();Ht(r).B_(),await Wp(r,(()=>r.remoteSyncer.rejectFailedWrite(s.batchId,i))),await Vs(r)}})(n,e),Yp(n)&&Qp(n)}async function rd(n,e){const t=z(n);t.asyncQueue.verifyOperationInProgress(),x(fn,"RemoteStore received new credentials");const r=gn(t);t.Ea.add(3),await Jr(t),r&&t.Ra.set("Unknown"),await t.remoteSyncer.handleCredentialChange(e),t.Ea.delete(3),await Ls(t)}async function ab(n,e){const t=z(n);e?(t.Ea.delete(2),await Ls(t)):e||(t.Ea.add(2),await Jr(t),t.Ra.set("Unknown"))}function Xn(n){return n.ma||(n.ma=(function(t,r,i){const s=z(t);return s.sa(),new HA(r,s.connection,s.authCredentials,s.appCheckCredentials,s.serializer,i)})(n.datastore,n.asyncQueue,{Xo:JA.bind(null,n),t_:XA.bind(null,n),r_:ZA.bind(null,n),H_:eb.bind(null,n)}),n.da.push((async e=>{e?(n.ma.B_(),ec(n)?Za(n):n.Ra.set("Unknown")):(await n.ma.stop(),Kp(n))}))),n.ma}function Ht(n){return n.fa||(n.fa=(function(t,r,i){const s=z(t);return s.sa(),new zA(r,s.connection,s.authCredentials,s.appCheckCredentials,s.serializer,i)})(n.datastore,n.asyncQueue,{Xo:()=>Promise.resolve(),t_:rb.bind(null,n),r_:ob.bind(null,n),ta:ib.bind(null,n),na:sb.bind(null,n)}),n.da.push((async e=>{e?(n.fa.B_(),await Vs(n)):(await n.fa.stop(),n.Ta.length>0&&(x(fn,`Stopping write stream with ${n.Ta.length} pending writes`),n.Ta=[]))}))),n.fa}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class tc{constructor(e,t,r,i,s){this.asyncQueue=e,this.timerId=t,this.targetTimeMs=r,this.op=i,this.removalCallback=s,this.deferred=new pt,this.then=this.deferred.promise.then.bind(this.deferred.promise),this.deferred.promise.catch((a=>{}))}get promise(){return this.deferred.promise}static createAndSchedule(e,t,r,i,s){const a=Date.now()+r,c=new tc(e,t,a,i,s);return c.start(r),c}start(e){this.timerHandle=setTimeout((()=>this.handleDelayElapsed()),e)}skipDelay(){return this.handleDelayElapsed()}cancel(e){this.timerHandle!==null&&(this.clearTimeout(),this.deferred.reject(new U(D.CANCELLED,"Operation cancelled"+(e?": "+e:""))))}handleDelayElapsed(){this.asyncQueue.enqueueAndForget((()=>this.timerHandle!==null?(this.clearTimeout(),this.op().then((e=>this.deferred.resolve(e)))):Promise.resolve()))}clearTimeout(){this.timerHandle!==null&&(this.removalCallback(this),clearTimeout(this.timerHandle),this.timerHandle=null)}}function nc(n,e){if(_t("AsyncQueue",`${e}: ${n}`),Jn(n))return new U(D.UNAVAILABLE,`${e}: ${n}`);throw n}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Vn{static emptySet(e){return new Vn(e.comparator)}constructor(e){this.comparator=e?(t,r)=>e(t,r)||j.comparator(t.key,r.key):(t,r)=>j.comparator(t.key,r.key),this.keyedMap=Er(),this.sortedSet=new se(this.comparator)}has(e){return this.keyedMap.get(e)!=null}get(e){return this.keyedMap.get(e)}first(){return this.sortedSet.minKey()}last(){return this.sortedSet.maxKey()}isEmpty(){return this.sortedSet.isEmpty()}indexOf(e){const t=this.keyedMap.get(e);return t?this.sortedSet.indexOf(t):-1}get size(){return this.sortedSet.size}forEach(e){this.sortedSet.inorderTraversal(((t,r)=>(e(t),!1)))}add(e){const t=this.delete(e.key);return t.copy(t.keyedMap.insert(e.key,e),t.sortedSet.insert(e,null))}delete(e){const t=this.get(e);return t?this.copy(this.keyedMap.remove(e),this.sortedSet.remove(t)):this}isEqual(e){if(!(e instanceof Vn)||this.size!==e.size)return!1;const t=this.sortedSet.getIterator(),r=e.sortedSet.getIterator();for(;t.hasNext();){const i=t.getNext().key,s=r.getNext().key;if(!i.isEqual(s))return!1}return!0}toString(){const e=[];return this.forEach((t=>{e.push(t.toString())})),e.length===0?"DocumentSet ()":`DocumentSet (
  `+e.join(`  
`)+`
)`}copy(e,t){const r=new Vn;return r.comparator=this.comparator,r.keyedMap=e,r.sortedSet=t,r}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class id{constructor(){this.ga=new se(j.comparator)}track(e){const t=e.doc.key,r=this.ga.get(t);r?e.type!==0&&r.type===3?this.ga=this.ga.insert(t,e):e.type===3&&r.type!==1?this.ga=this.ga.insert(t,{type:r.type,doc:e.doc}):e.type===2&&r.type===2?this.ga=this.ga.insert(t,{type:2,doc:e.doc}):e.type===2&&r.type===0?this.ga=this.ga.insert(t,{type:0,doc:e.doc}):e.type===1&&r.type===0?this.ga=this.ga.remove(t):e.type===1&&r.type===2?this.ga=this.ga.insert(t,{type:1,doc:r.doc}):e.type===0&&r.type===1?this.ga=this.ga.insert(t,{type:2,doc:e.doc}):G(63341,{Rt:e,pa:r}):this.ga=this.ga.insert(t,e)}ya(){const e=[];return this.ga.inorderTraversal(((t,r)=>{e.push(r)})),e}}class Hn{constructor(e,t,r,i,s,a,c,u,h){this.query=e,this.docs=t,this.oldDocs=r,this.docChanges=i,this.mutatedKeys=s,this.fromCache=a,this.syncStateChanged=c,this.excludesMetadataChanges=u,this.hasCachedResults=h}static fromInitialDocuments(e,t,r,i,s){const a=[];return t.forEach((c=>{a.push({type:0,doc:c})})),new Hn(e,t,Vn.emptySet(t),a,r,i,!0,!1,s)}get hasPendingWrites(){return!this.mutatedKeys.isEmpty()}isEqual(e){if(!(this.fromCache===e.fromCache&&this.hasCachedResults===e.hasCachedResults&&this.syncStateChanged===e.syncStateChanged&&this.mutatedKeys.isEqual(e.mutatedKeys)&&Ps(this.query,e.query)&&this.docs.isEqual(e.docs)&&this.oldDocs.isEqual(e.oldDocs)))return!1;const t=this.docChanges,r=e.docChanges;if(t.length!==r.length)return!1;for(let i=0;i<t.length;i++)if(t[i].type!==r[i].type||!t[i].doc.isEqual(r[i].doc))return!1;return!0}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class cb{constructor(){this.wa=void 0,this.Sa=[]}ba(){return this.Sa.some((e=>e.Da()))}}class lb{constructor(){this.queries=sd(),this.onlineState="Unknown",this.Ca=new Set}terminate(){(function(t,r){const i=z(t),s=i.queries;i.queries=sd(),s.forEach(((a,c)=>{for(const u of c.Sa)u.onError(r)}))})(this,new U(D.ABORTED,"Firestore shutting down"))}}function sd(){return new mn((n=>mp(n)),Ps)}async function Jp(n,e){const t=z(n);let r=3;const i=e.query;let s=t.queries.get(i);s?!s.ba()&&e.Da()&&(r=2):(s=new cb,r=e.Da()?0:1);try{switch(r){case 0:s.wa=await t.onListen(i,!0);break;case 1:s.wa=await t.onListen(i,!1);break;case 2:await t.onFirstRemoteStoreListen(i)}}catch(a){const c=nc(a,`Initialization of query '${vn(e.query)}' failed`);return void e.onError(c)}t.queries.set(i,s),s.Sa.push(e),e.va(t.onlineState),s.wa&&e.Fa(s.wa)&&rc(t)}async function Xp(n,e){const t=z(n),r=e.query;let i=3;const s=t.queries.get(r);if(s){const a=s.Sa.indexOf(e);a>=0&&(s.Sa.splice(a,1),s.Sa.length===0?i=e.Da()?0:1:!s.ba()&&e.Da()&&(i=2))}switch(i){case 0:return t.queries.delete(r),t.onUnlisten(r,!0);case 1:return t.queries.delete(r),t.onUnlisten(r,!1);case 2:return t.onLastRemoteStoreUnlisten(r);default:return}}function ub(n,e){const t=z(n);let r=!1;for(const i of e){const s=i.query,a=t.queries.get(s);if(a){for(const c of a.Sa)c.Fa(i)&&(r=!0);a.wa=i}}r&&rc(t)}function hb(n,e,t){const r=z(n),i=r.queries.get(e);if(i)for(const s of i.Sa)s.onError(t);r.queries.delete(e)}function rc(n){n.Ca.forEach((e=>{e.next()}))}var oa,od;(od=oa||(oa={})).Ma="default",od.Cache="cache";class Zp{constructor(e,t,r){this.query=e,this.xa=t,this.Oa=!1,this.Na=null,this.onlineState="Unknown",this.options=r||{}}Fa(e){if(!this.options.includeMetadataChanges){const r=[];for(const i of e.docChanges)i.type!==3&&r.push(i);e=new Hn(e.query,e.docs,e.oldDocs,r,e.mutatedKeys,e.fromCache,e.syncStateChanged,!0,e.hasCachedResults)}let t=!1;return this.Oa?this.Ba(e)&&(this.xa.next(e),t=!0):this.La(e,this.onlineState)&&(this.ka(e),t=!0),this.Na=e,t}onError(e){this.xa.error(e)}va(e){this.onlineState=e;let t=!1;return this.Na&&!this.Oa&&this.La(this.Na,e)&&(this.ka(this.Na),t=!0),t}La(e,t){if(!e.fromCache||!this.Da())return!0;const r=t!=="Offline";return(!this.options.qa||!r)&&(!e.docs.isEmpty()||e.hasCachedResults||t==="Offline")}Ba(e){if(e.docChanges.length>0)return!0;const t=this.Na&&this.Na.hasPendingWrites!==e.hasPendingWrites;return!(!e.syncStateChanged&&!t)&&this.options.includeMetadataChanges===!0}ka(e){e=Hn.fromInitialDocuments(e.query,e.docs,e.mutatedKeys,e.fromCache,e.hasCachedResults),this.Oa=!0,this.xa.next(e)}Da(){return this.options.source!==oa.Cache}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class em{constructor(e){this.key=e}}class tm{constructor(e){this.key=e}}class db{constructor(e,t){this.query=e,this.Ya=t,this.Za=null,this.hasCachedResults=!1,this.current=!1,this.Xa=Q(),this.mutatedKeys=Q(),this.eu=gp(e),this.tu=new Vn(this.eu)}get nu(){return this.Ya}ru(e,t){const r=t?t.iu:new id,i=t?t.tu:this.tu;let s=t?t.mutatedKeys:this.mutatedKeys,a=i,c=!1;const u=this.query.limitType==="F"&&i.size===this.query.limit?i.last():null,h=this.query.limitType==="L"&&i.size===this.query.limit?i.first():null;if(e.inorderTraversal(((f,p)=>{const g=i.get(f),y=Cs(this.query,p)?p:null,P=!!g&&this.mutatedKeys.has(g.key),R=!!y&&(y.hasLocalMutations||this.mutatedKeys.has(y.key)&&y.hasCommittedMutations);let A=!1;g&&y?g.data.isEqual(y.data)?P!==R&&(r.track({type:3,doc:y}),A=!0):this.su(g,y)||(r.track({type:2,doc:y}),A=!0,(u&&this.eu(y,u)>0||h&&this.eu(y,h)<0)&&(c=!0)):!g&&y?(r.track({type:0,doc:y}),A=!0):g&&!y&&(r.track({type:1,doc:g}),A=!0,(u||h)&&(c=!0)),A&&(y?(a=a.add(y),s=R?s.add(f):s.delete(f)):(a=a.delete(f),s=s.delete(f)))})),this.query.limit!==null)for(;a.size>this.query.limit;){const f=this.query.limitType==="F"?a.last():a.first();a=a.delete(f.key),s=s.delete(f.key),r.track({type:1,doc:f})}return{tu:a,iu:r,Cs:c,mutatedKeys:s}}su(e,t){return e.hasLocalMutations&&t.hasCommittedMutations&&!t.hasLocalMutations}applyChanges(e,t,r,i){const s=this.tu;this.tu=e.tu,this.mutatedKeys=e.mutatedKeys;const a=e.iu.ya();a.sort(((f,p)=>(function(y,P){const R=A=>{switch(A){case 0:return 1;case 2:case 3:return 2;case 1:return 0;default:return G(20277,{Rt:A})}};return R(y)-R(P)})(f.type,p.type)||this.eu(f.doc,p.doc))),this.ou(r),i=i??!1;const c=t&&!i?this._u():[],u=this.Xa.size===0&&this.current&&!i?1:0,h=u!==this.Za;return this.Za=u,a.length!==0||h?{snapshot:new Hn(this.query,e.tu,s,a,e.mutatedKeys,u===0,h,!1,!!r&&r.resumeToken.approximateByteSize()>0),au:c}:{au:c}}va(e){return this.current&&e==="Offline"?(this.current=!1,this.applyChanges({tu:this.tu,iu:new id,mutatedKeys:this.mutatedKeys,Cs:!1},!1)):{au:[]}}uu(e){return!this.Ya.has(e)&&!!this.tu.has(e)&&!this.tu.get(e).hasLocalMutations}ou(e){e&&(e.addedDocuments.forEach((t=>this.Ya=this.Ya.add(t))),e.modifiedDocuments.forEach((t=>{})),e.removedDocuments.forEach((t=>this.Ya=this.Ya.delete(t))),this.current=e.current)}_u(){if(!this.current)return[];const e=this.Xa;this.Xa=Q(),this.tu.forEach((r=>{this.uu(r.key)&&(this.Xa=this.Xa.add(r.key))}));const t=[];return e.forEach((r=>{this.Xa.has(r)||t.push(new tm(r))})),this.Xa.forEach((r=>{e.has(r)||t.push(new em(r))})),t}cu(e){this.Ya=e.Qs,this.Xa=Q();const t=this.ru(e.documents);return this.applyChanges(t,!0)}lu(){return Hn.fromInitialDocuments(this.query,this.tu,this.mutatedKeys,this.Za===0,this.hasCachedResults)}}const ic="SyncEngine";class fb{constructor(e,t,r){this.query=e,this.targetId=t,this.view=r}}class pb{constructor(e){this.key=e,this.hu=!1}}class mb{constructor(e,t,r,i,s,a){this.localStore=e,this.remoteStore=t,this.eventManager=r,this.sharedClientState=i,this.currentUser=s,this.maxConcurrentLimboResolutions=a,this.Pu={},this.Tu=new mn((c=>mp(c)),Ps),this.Iu=new Map,this.Eu=new Set,this.du=new se(j.comparator),this.Au=new Map,this.Ru=new za,this.Vu={},this.mu=new Map,this.fu=$n.cr(),this.onlineState="Unknown",this.gu=void 0}get isPrimaryClient(){return this.gu===!0}}async function gb(n,e,t=!0){const r=am(n);let i;const s=r.Tu.get(e);return s?(r.sharedClientState.addLocalQueryTarget(s.targetId),i=s.view.lu()):i=await nm(r,e,t,!0),i}async function _b(n,e){const t=am(n);await nm(t,e,!0,!1)}async function nm(n,e,t,r){const i=await UA(n.localStore,tt(e)),s=i.targetId,a=n.sharedClientState.addLocalQueryTarget(s,t);let c;return r&&(c=await yb(n,e,s,a==="current",i.resumeToken)),n.isPrimaryClient&&t&&Hp(n.remoteStore,i),c}async function yb(n,e,t,r,i){n.pu=(p,g,y)=>(async function(R,A,O,C){let N=A.view.ru(O);N.Cs&&(N=await Xh(R.localStore,A.query,!1).then((({documents:T})=>A.view.ru(T,N))));const V=C&&C.targetChanges.get(A.targetId),B=C&&C.targetMismatches.get(A.targetId)!=null,F=A.view.applyChanges(N,R.isPrimaryClient,V,B);return cd(R,A.targetId,F.au),F.snapshot})(n,p,g,y);const s=await Xh(n.localStore,e,!0),a=new db(e,s.Qs),c=a.ru(s.documents),u=Qr.createSynthesizedTargetChangeForCurrentChange(t,r&&n.onlineState!=="Offline",i),h=a.applyChanges(c,n.isPrimaryClient,u);cd(n,t,h.au);const f=new fb(e,t,a);return n.Tu.set(e,f),n.Iu.has(t)?n.Iu.get(t).push(e):n.Iu.set(t,[e]),h.snapshot}async function Eb(n,e,t){const r=z(n),i=r.Tu.get(e),s=r.Iu.get(i.targetId);if(s.length>1)return r.Iu.set(i.targetId,s.filter((a=>!Ps(a,e)))),void r.Tu.delete(e);r.isPrimaryClient?(r.sharedClientState.removeLocalQueryTarget(i.targetId),r.sharedClientState.isActiveQueryTarget(i.targetId)||await ia(r.localStore,i.targetId,!1).then((()=>{r.sharedClientState.clearQueryState(i.targetId),t&&Ja(r.remoteStore,i.targetId),aa(r,i.targetId)})).catch(Qn)):(aa(r,i.targetId),await ia(r.localStore,i.targetId,!0))}async function Ib(n,e){const t=z(n),r=t.Tu.get(e),i=t.Iu.get(r.targetId);t.isPrimaryClient&&i.length===1&&(t.sharedClientState.removeLocalQueryTarget(r.targetId),Ja(t.remoteStore,r.targetId))}async function Tb(n,e,t){const r=Pb(n);try{const i=await(function(a,c){const u=z(a),h=ne.now(),f=c.reduce(((y,P)=>y.add(P.key)),Q());let p,g;return u.persistence.runTransaction("Locally write mutations","readwrite",(y=>{let P=yt(),R=Q();return u.Ns.getEntries(y,f).next((A=>{P=A,P.forEach(((O,C)=>{C.isValidDocument()||(R=R.add(O))}))})).next((()=>u.localDocuments.getOverlayedDocuments(y,P))).next((A=>{p=A;const O=[];for(const C of c){const N=xw(C,p.get(C.key).overlayedDocument);N!=null&&O.push(new Wt(C.key,N,ap(N.value.mapValue),Le.exists(!0)))}return u.mutationQueue.addMutationBatch(y,h,O,c)})).next((A=>{g=A;const O=A.applyToLocalDocumentSet(p,R);return u.documentOverlayCache.saveOverlays(y,A.batchId,O)}))})).then((()=>({batchId:g.batchId,changes:yp(p)})))})(r.localStore,e);r.sharedClientState.addPendingMutation(i.batchId),(function(a,c,u){let h=a.Vu[a.currentUser.toKey()];h||(h=new se(Y)),h=h.insert(c,u),a.Vu[a.currentUser.toKey()]=h})(r,i.batchId,t),await Xr(r,i.changes),await Vs(r.remoteStore)}catch(i){const s=nc(i,"Failed to persist write");t.reject(s)}}async function rm(n,e){const t=z(n);try{const r=await LA(t.localStore,e);e.targetChanges.forEach(((i,s)=>{const a=t.Au.get(s);a&&(X(i.addedDocuments.size+i.modifiedDocuments.size+i.removedDocuments.size<=1,22616),i.addedDocuments.size>0?a.hu=!0:i.modifiedDocuments.size>0?X(a.hu,14607):i.removedDocuments.size>0&&(X(a.hu,42227),a.hu=!1))})),await Xr(t,r,e)}catch(r){await Qn(r)}}function ad(n,e,t){const r=z(n);if(r.isPrimaryClient&&t===0||!r.isPrimaryClient&&t===1){const i=[];r.Tu.forEach(((s,a)=>{const c=a.view.va(e);c.snapshot&&i.push(c.snapshot)})),(function(a,c){const u=z(a);u.onlineState=c;let h=!1;u.queries.forEach(((f,p)=>{for(const g of p.Sa)g.va(c)&&(h=!0)})),h&&rc(u)})(r.eventManager,e),i.length&&r.Pu.H_(i),r.onlineState=e,r.isPrimaryClient&&r.sharedClientState.setOnlineState(e)}}async function wb(n,e,t){const r=z(n);r.sharedClientState.updateQueryState(e,"rejected",t);const i=r.Au.get(e),s=i&&i.key;if(s){let a=new se(j.comparator);a=a.insert(s,Te.newNoDocument(s,q.min()));const c=Q().add(s),u=new Os(q.min(),new Map,new se(Y),a,c);await rm(r,u),r.du=r.du.remove(s),r.Au.delete(e),sc(r)}else await ia(r.localStore,e,!1).then((()=>aa(r,e,t))).catch(Qn)}async function Ab(n,e){const t=z(n),r=e.batch.batchId;try{const i=await DA(t.localStore,e);sm(t,r,null),im(t,r),t.sharedClientState.updateMutationState(r,"acknowledged"),await Xr(t,i)}catch(i){await Qn(i)}}async function bb(n,e,t){const r=z(n);try{const i=await(function(a,c){const u=z(a);return u.persistence.runTransaction("Reject batch","readwrite-primary",(h=>{let f;return u.mutationQueue.lookupMutationBatch(h,c).next((p=>(X(p!==null,37113),f=p.keys(),u.mutationQueue.removeMutationBatch(h,p)))).next((()=>u.mutationQueue.performConsistencyCheck(h))).next((()=>u.documentOverlayCache.removeOverlaysForBatchId(h,f,c))).next((()=>u.localDocuments.recalculateAndSaveOverlaysForDocumentKeys(h,f))).next((()=>u.localDocuments.getDocuments(h,f)))}))})(r.localStore,e);sm(r,e,t),im(r,e),r.sharedClientState.updateMutationState(e,"rejected",t),await Xr(r,i)}catch(i){await Qn(i)}}function im(n,e){(n.mu.get(e)||[]).forEach((t=>{t.resolve()})),n.mu.delete(e)}function sm(n,e,t){const r=z(n);let i=r.Vu[r.currentUser.toKey()];if(i){const s=i.get(e);s&&(t?s.reject(t):s.resolve(),i=i.remove(e)),r.Vu[r.currentUser.toKey()]=i}}function aa(n,e,t=null){n.sharedClientState.removeLocalQueryTarget(e);for(const r of n.Iu.get(e))n.Tu.delete(r),t&&n.Pu.yu(r,t);n.Iu.delete(e),n.isPrimaryClient&&n.Ru.jr(e).forEach((r=>{n.Ru.containsKey(r)||om(n,r)}))}function om(n,e){n.Eu.delete(e.path.canonicalString());const t=n.du.get(e);t!==null&&(Ja(n.remoteStore,t),n.du=n.du.remove(e),n.Au.delete(t),sc(n))}function cd(n,e,t){for(const r of t)r instanceof em?(n.Ru.addReference(r.key,e),vb(n,r)):r instanceof tm?(x(ic,"Document no longer in limbo: "+r.key),n.Ru.removeReference(r.key,e),n.Ru.containsKey(r.key)||om(n,r.key)):G(19791,{wu:r})}function vb(n,e){const t=e.key,r=t.path.canonicalString();n.du.get(t)||n.Eu.has(r)||(x(ic,"New document in limbo: "+t),n.Eu.add(r),sc(n))}function sc(n){for(;n.Eu.size>0&&n.du.size<n.maxConcurrentLimboResolutions;){const e=n.Eu.values().next().value;n.Eu.delete(e);const t=new j(Z.fromString(e)),r=n.fu.next();n.Au.set(r,new pb(t)),n.du=n.du.insert(t,r),Hp(n.remoteStore,new Ot(tt(Rs(t.path)),r,"TargetPurposeLimboResolution",vs.ce))}}async function Xr(n,e,t){const r=z(n),i=[],s=[],a=[];r.Tu.isEmpty()||(r.Tu.forEach(((c,u)=>{a.push(r.pu(u,e,t).then((h=>{var f;if((h||t)&&r.isPrimaryClient){const p=h?!h.fromCache:(f=t==null?void 0:t.targetChanges.get(u.targetId))==null?void 0:f.current;r.sharedClientState.updateQueryState(u.targetId,p?"current":"not-current")}if(h){i.push(h);const p=Wa.As(u.targetId,h);s.push(p)}})))})),await Promise.all(a),r.Pu.H_(i),await(async function(u,h){const f=z(u);try{await f.persistence.runTransaction("notifyLocalViewChanges","readwrite",(p=>L.forEach(h,(g=>L.forEach(g.Es,(y=>f.persistence.referenceDelegate.addReference(p,g.targetId,y))).next((()=>L.forEach(g.ds,(y=>f.persistence.referenceDelegate.removeReference(p,g.targetId,y)))))))))}catch(p){if(!Jn(p))throw p;x(Ya,"Failed to update sequence numbers: "+p)}for(const p of h){const g=p.targetId;if(!p.fromCache){const y=f.Ms.get(g),P=y.snapshotVersion,R=y.withLastLimboFreeSnapshotVersion(P);f.Ms=f.Ms.insert(g,R)}}})(r.localStore,s))}async function Sb(n,e){const t=z(n);if(!t.currentUser.isEqual(e)){x(ic,"User change. New user:",e.toKey());const r=await Gp(t.localStore,e);t.currentUser=e,(function(s,a){s.mu.forEach((c=>{c.forEach((u=>{u.reject(new U(D.CANCELLED,a))}))})),s.mu.clear()})(t,"'waitForPendingWrites' promise is rejected due to a user change."),t.sharedClientState.handleUserChange(e,r.removedBatchIds,r.addedBatchIds),await Xr(t,r.Ls)}}function Rb(n,e){const t=z(n),r=t.Au.get(e);if(r&&r.hu)return Q().add(r.key);{let i=Q();const s=t.Iu.get(e);if(!s)return i;for(const a of s){const c=t.Tu.get(a);i=i.unionWith(c.view.nu)}return i}}function am(n){const e=z(n);return e.remoteStore.remoteSyncer.applyRemoteEvent=rm.bind(null,e),e.remoteStore.remoteSyncer.getRemoteKeysForTarget=Rb.bind(null,e),e.remoteStore.remoteSyncer.rejectListen=wb.bind(null,e),e.Pu.H_=ub.bind(null,e.eventManager),e.Pu.yu=hb.bind(null,e.eventManager),e}function Pb(n){const e=z(n);return e.remoteStore.remoteSyncer.applySuccessfulWrite=Ab.bind(null,e),e.remoteStore.remoteSyncer.rejectFailedWrite=bb.bind(null,e),e}class ps{constructor(){this.kind="memory",this.synchronizeTabs=!1}async initialize(e){this.serializer=Ds(e.databaseInfo.databaseId),this.sharedClientState=this.Du(e),this.persistence=this.Cu(e),await this.persistence.start(),this.localStore=this.vu(e),this.gcScheduler=this.Fu(e,this.localStore),this.indexBackfillerScheduler=this.Mu(e,this.localStore)}Fu(e,t){return null}Mu(e,t){return null}vu(e){return OA(this.persistence,new CA,e.initialUser,this.serializer)}Cu(e){return new jp(Ka.mi,this.serializer)}Du(e){return new FA}async terminate(){var e,t;(e=this.gcScheduler)==null||e.stop(),(t=this.indexBackfillerScheduler)==null||t.stop(),this.sharedClientState.shutdown(),await this.persistence.shutdown()}}ps.provider={build:()=>new ps};class Cb extends ps{constructor(e){super(),this.cacheSizeBytes=e}Fu(e,t){X(this.persistence.referenceDelegate instanceof ds,46915);const r=this.persistence.referenceDelegate.garbageCollector;return new pA(r,e.asyncQueue,t)}Cu(e){const t=this.cacheSizeBytes!==void 0?Me.withCacheSize(this.cacheSizeBytes):Me.DEFAULT;return new jp((r=>ds.mi(r,t)),this.serializer)}}class ca{async initialize(e,t){this.localStore||(this.localStore=e.localStore,this.sharedClientState=e.sharedClientState,this.datastore=this.createDatastore(t),this.remoteStore=this.createRemoteStore(t),this.eventManager=this.createEventManager(t),this.syncEngine=this.createSyncEngine(t,!e.synchronizeTabs),this.sharedClientState.onlineStateHandler=r=>ad(this.syncEngine,r,1),this.remoteStore.remoteSyncer.handleCredentialChange=Sb.bind(null,this.syncEngine),await ab(this.remoteStore,this.syncEngine.isPrimaryClient))}createEventManager(e){return(function(){return new lb})()}createDatastore(e){const t=Ds(e.databaseInfo.databaseId),r=(function(s){return new $A(s)})(e.databaseInfo);return(function(s,a,c,u){return new WA(s,a,c,u)})(e.authCredentials,e.appCheckCredentials,r,t)}createRemoteStore(e){return(function(r,i,s,a,c){return new QA(r,i,s,a,c)})(this.localStore,this.datastore,e.asyncQueue,(t=>ad(this.syncEngine,t,0)),(function(){return td.v()?new td:new BA})())}createSyncEngine(e,t){return(function(i,s,a,c,u,h,f){const p=new mb(i,s,a,c,u,h);return f&&(p.gu=!0),p})(this.localStore,this.remoteStore,this.eventManager,this.sharedClientState,e.initialUser,e.maxConcurrentLimboResolutions,t)}async terminate(){var e,t;await(async function(i){const s=z(i);x(fn,"RemoteStore shutting down."),s.Ea.add(5),await Jr(s),s.Aa.shutdown(),s.Ra.set("Unknown")})(this.remoteStore),(e=this.datastore)==null||e.terminate(),(t=this.eventManager)==null||t.terminate()}}ca.provider={build:()=>new ca};/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 *//**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class cm{constructor(e){this.observer=e,this.muted=!1}next(e){this.muted||this.observer.next&&this.Ou(this.observer.next,e)}error(e){this.muted||(this.observer.error?this.Ou(this.observer.error,e):_t("Uncaught Error in snapshot listener:",e.toString()))}Nu(){this.muted=!0}Ou(e,t){setTimeout((()=>{this.muted||e(t)}),0)}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class kb{constructor(e){this.datastore=e,this.readVersions=new Map,this.mutations=[],this.committed=!1,this.lastTransactionError=null,this.writtenDocs=new Set}async lookup(e){if(this.ensureCommitNotCalled(),this.mutations.length>0)throw this.lastTransactionError=new U(D.INVALID_ARGUMENT,"Firestore transactions require all reads to be executed before all writes."),this.lastTransactionError;const t=await(async function(i,s){const a=z(i),c={documents:s.map((p=>hs(a.serializer,p)))},u=await a.Ho("BatchGetDocuments",a.serializer.databaseId,Z.emptyPath(),c,s.length),h=new Map;u.forEach((p=>{const g=Jw(a.serializer,p);h.set(g.key.toString(),g)}));const f=[];return s.forEach((p=>{const g=h.get(p.toString());X(!!g,55234,{key:p}),f.push(g)})),f})(this.datastore,e);return t.forEach((r=>this.recordVersion(r))),t}set(e,t){this.write(t.toMutation(e,this.precondition(e))),this.writtenDocs.add(e.toString())}update(e,t){try{this.write(t.toMutation(e,this.preconditionForUpdate(e)))}catch(r){this.lastTransactionError=r}this.writtenDocs.add(e.toString())}delete(e){this.write(new Ga(e,this.precondition(e))),this.writtenDocs.add(e.toString())}async commit(){if(this.ensureCommitNotCalled(),this.lastTransactionError)throw this.lastTransactionError;const e=this.readVersions;this.mutations.forEach((t=>{e.delete(t.key.toString())})),e.forEach(((t,r)=>{const i=j.fromPath(r);this.mutations.push(new Rp(i,this.precondition(i)))})),await(async function(r,i){const s=z(r),a={writes:i.map((c=>Mp(s.serializer,c)))};await s.Go("Commit",s.serializer.databaseId,Z.emptyPath(),a)})(this.datastore,this.mutations),this.committed=!0}recordVersion(e){let t;if(e.isFoundDocument())t=e.version;else{if(!e.isNoDocument())throw G(50498,{Gu:e.constructor.name});t=q.min()}const r=this.readVersions.get(e.key.toString());if(r){if(!t.isEqual(r))throw new U(D.ABORTED,"Document version changed between two reads.")}else this.readVersions.set(e.key.toString(),t)}precondition(e){const t=this.readVersions.get(e.toString());return!this.writtenDocs.has(e.toString())&&t?t.isEqual(q.min())?Le.exists(!1):Le.updateTime(t):Le.none()}preconditionForUpdate(e){const t=this.readVersions.get(e.toString());if(!this.writtenDocs.has(e.toString())&&t){if(t.isEqual(q.min()))throw new U(D.INVALID_ARGUMENT,"Can't update a document that doesn't exist.");return Le.updateTime(t)}return Le.exists(!0)}write(e){this.ensureCommitNotCalled(),this.mutations.push(e)}ensureCommitNotCalled(){}}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Nb{constructor(e,t,r,i,s){this.asyncQueue=e,this.datastore=t,this.options=r,this.updateFunction=i,this.deferred=s,this.zu=r.maxAttempts,this.M_=new Qa(this.asyncQueue,"transaction_retry")}ju(){this.zu-=1,this.Ju()}Ju(){this.M_.p_((async()=>{const e=new kb(this.datastore),t=this.Hu(e);t&&t.then((r=>{this.asyncQueue.enqueueAndForget((()=>e.commit().then((()=>{this.deferred.resolve(r)})).catch((i=>{this.Yu(i)}))))})).catch((r=>{this.Yu(r)}))}))}Hu(e){try{const t=this.updateFunction(e);return!Kr(t)&&t.catch&&t.then?t:(this.deferred.reject(Error("Transaction callback must return a Promise")),null)}catch(t){return this.deferred.reject(t),null}}Yu(e){this.zu>0&&this.Zu(e)?(this.zu-=1,this.asyncQueue.enqueueAndForget((()=>(this.Ju(),Promise.resolve())))):this.deferred.reject(e)}Zu(e){if((e==null?void 0:e.name)==="FirebaseError"){const t=e.code;return t==="aborted"||t==="failed-precondition"||t==="already-exists"||!Pp(t)}return!1}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const zt="FirestoreClient";class Ob{constructor(e,t,r,i,s){this.authCredentials=e,this.appCheckCredentials=t,this.asyncQueue=r,this.databaseInfo=i,this.user=Pe.UNAUTHENTICATED,this.clientId=Va.newId(),this.authCredentialListener=()=>Promise.resolve(),this.appCheckCredentialListener=()=>Promise.resolve(),this._uninitializedComponentsProvider=s,this.authCredentials.start(r,(async a=>{x(zt,"Received user=",a.uid),await this.authCredentialListener(a),this.user=a})),this.appCheckCredentials.start(r,(a=>(x(zt,"Received new app check token=",a),this.appCheckCredentialListener(a,this.user))))}get configuration(){return{asyncQueue:this.asyncQueue,databaseInfo:this.databaseInfo,clientId:this.clientId,authCredentials:this.authCredentials,appCheckCredentials:this.appCheckCredentials,initialUser:this.user,maxConcurrentLimboResolutions:100}}setCredentialChangeListener(e){this.authCredentialListener=e}setAppCheckTokenChangeListener(e){this.appCheckCredentialListener=e}terminate(){this.asyncQueue.enterRestrictedMode();const e=new pt;return this.asyncQueue.enqueueAndForgetEvenWhileRestricted((async()=>{try{this._onlineComponents&&await this._onlineComponents.terminate(),this._offlineComponents&&await this._offlineComponents.terminate(),this.authCredentials.shutdown(),this.appCheckCredentials.shutdown(),e.resolve()}catch(t){const r=nc(t,"Failed to shutdown persistence");e.reject(r)}})),e.promise}}async function vo(n,e){n.asyncQueue.verifyOperationInProgress(),x(zt,"Initializing OfflineComponentProvider");const t=n.configuration;await e.initialize(t);let r=t.initialUser;n.setCredentialChangeListener((async i=>{r.isEqual(i)||(await Gp(e.localStore,i),r=i)})),e.persistence.setDatabaseDeletedListener((()=>n.terminate())),n._offlineComponents=e}async function ld(n,e){n.asyncQueue.verifyOperationInProgress();const t=await Db(n);x(zt,"Initializing OnlineComponentProvider"),await e.initialize(t,n.configuration),n.setCredentialChangeListener((r=>rd(e.remoteStore,r))),n.setAppCheckTokenChangeListener(((r,i)=>rd(e.remoteStore,i))),n._onlineComponents=e}async function Db(n){if(!n._offlineComponents)if(n._uninitializedComponentsProvider){x(zt,"Using user provided OfflineComponentProvider");try{await vo(n,n._uninitializedComponentsProvider._offline)}catch(e){const t=e;if(!(function(i){return i.name==="FirebaseError"?i.code===D.FAILED_PRECONDITION||i.code===D.UNIMPLEMENTED:!(typeof DOMException<"u"&&i instanceof DOMException)||i.code===22||i.code===20||i.code===11})(t))throw t;Bn("Error using user provided cache. Falling back to memory cache: "+t),await vo(n,new ps)}}else x(zt,"Using default OfflineComponentProvider"),await vo(n,new Cb(void 0));return n._offlineComponents}async function oc(n){return n._onlineComponents||(n._uninitializedComponentsProvider?(x(zt,"Using user provided OnlineComponentProvider"),await ld(n,n._uninitializedComponentsProvider._online)):(x(zt,"Using default OnlineComponentProvider"),await ld(n,new ca))),n._onlineComponents}function Lb(n){return oc(n).then((e=>e.syncEngine))}function Vb(n){return oc(n).then((e=>e.datastore))}async function la(n){const e=await oc(n),t=e.eventManager;return t.onListen=gb.bind(null,e.syncEngine),t.onUnlisten=Eb.bind(null,e.syncEngine),t.onFirstRemoteStoreListen=_b.bind(null,e.syncEngine),t.onLastRemoteStoreUnlisten=Ib.bind(null,e.syncEngine),t}function Mb(n,e,t={}){const r=new pt;return n.asyncQueue.enqueueAndForget((async()=>(function(s,a,c,u,h){const f=new cm({next:g=>{f.Nu(),a.enqueueAndForget((()=>Xp(s,p)));const y=g.docs.has(c);!y&&g.fromCache?h.reject(new U(D.UNAVAILABLE,"Failed to get document because the client is offline.")):y&&g.fromCache&&u&&u.source==="server"?h.reject(new U(D.UNAVAILABLE,'Failed to get document from server. (However, this document does exist in the local cache. Run again without setting source to "server" to retrieve the cached document.)')):h.resolve(g)},error:g=>h.reject(g)}),p=new Zp(Rs(c.path),f,{includeMetadataChanges:!0,qa:!0});return Jp(s,p)})(await la(n),n.asyncQueue,e,t,r))),r.promise}/**
 * @license
 * Copyright 2023 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function lm(n){const e={};return n.timeoutSeconds!==void 0&&(e.timeoutSeconds=n.timeoutSeconds),e}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const ud=new Map;/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const um="firestore.googleapis.com",hd=!0;class dd{constructor(e){if(e.host===void 0){if(e.ssl!==void 0)throw new U(D.INVALID_ARGUMENT,"Can't provide ssl option if host option is not set");this.host=um,this.ssl=hd}else this.host=e.host,this.ssl=e.ssl??hd;if(this.isUsingEmulator=e.emulatorOptions!==void 0,this.credentials=e.credentials,this.ignoreUndefinedProperties=!!e.ignoreUndefinedProperties,this.localCache=e.localCache,e.cacheSizeBytes===void 0)this.cacheSizeBytes=Bp;else{if(e.cacheSizeBytes!==-1&&e.cacheSizeBytes<dA)throw new U(D.INVALID_ARGUMENT,"cacheSizeBytes must be at least 1048576");this.cacheSizeBytes=e.cacheSizeBytes}XT("experimentalForceLongPolling",e.experimentalForceLongPolling,"experimentalAutoDetectLongPolling",e.experimentalAutoDetectLongPolling),this.experimentalForceLongPolling=!!e.experimentalForceLongPolling,this.experimentalForceLongPolling?this.experimentalAutoDetectLongPolling=!1:e.experimentalAutoDetectLongPolling===void 0?this.experimentalAutoDetectLongPolling=!0:this.experimentalAutoDetectLongPolling=!!e.experimentalAutoDetectLongPolling,this.experimentalLongPollingOptions=lm(e.experimentalLongPollingOptions??{}),(function(r){if(r.timeoutSeconds!==void 0){if(isNaN(r.timeoutSeconds))throw new U(D.INVALID_ARGUMENT,`invalid long polling timeout: ${r.timeoutSeconds} (must not be NaN)`);if(r.timeoutSeconds<5)throw new U(D.INVALID_ARGUMENT,`invalid long polling timeout: ${r.timeoutSeconds} (minimum allowed value is 5)`);if(r.timeoutSeconds>30)throw new U(D.INVALID_ARGUMENT,`invalid long polling timeout: ${r.timeoutSeconds} (maximum allowed value is 30)`)}})(this.experimentalLongPollingOptions),this.useFetchStreams=!!e.useFetchStreams}isEqual(e){return this.host===e.host&&this.ssl===e.ssl&&this.credentials===e.credentials&&this.cacheSizeBytes===e.cacheSizeBytes&&this.experimentalForceLongPolling===e.experimentalForceLongPolling&&this.experimentalAutoDetectLongPolling===e.experimentalAutoDetectLongPolling&&(function(r,i){return r.timeoutSeconds===i.timeoutSeconds})(this.experimentalLongPollingOptions,e.experimentalLongPollingOptions)&&this.ignoreUndefinedProperties===e.ignoreUndefinedProperties&&this.useFetchStreams===e.useFetchStreams}}class Ms{constructor(e,t,r,i){this._authCredentials=e,this._appCheckCredentials=t,this._databaseId=r,this._app=i,this.type="firestore-lite",this._persistenceKey="(lite)",this._settings=new dd({}),this._settingsFrozen=!1,this._emulatorOptions={},this._terminateTask="notTerminated"}get app(){if(!this._app)throw new U(D.FAILED_PRECONDITION,"Firestore was not initialized using the Firebase SDK. 'app' is not available");return this._app}get _initialized(){return this._settingsFrozen}get _terminated(){return this._terminateTask!=="notTerminated"}_setSettings(e){if(this._settingsFrozen)throw new U(D.FAILED_PRECONDITION,"Firestore has already been started and its settings can no longer be changed. You can only modify settings before calling any other methods on a Firestore object.");this._settings=new dd(e),this._emulatorOptions=e.emulatorOptions||{},e.credentials!==void 0&&(this._authCredentials=(function(r){if(!r)return new GT;switch(r.type){case"firstParty":return new zT(r.sessionIndex||"0",r.iamToken||null,r.authTokenFactory||null);case"provider":return r.client;default:throw new U(D.INVALID_ARGUMENT,"makeAuthCredentialsProvider failed due to invalid credential type")}})(e.credentials))}_getSettings(){return this._settings}_getEmulatorOptions(){return this._emulatorOptions}_freezeSettings(){return this._settingsFrozen=!0,this._settings}_delete(){return this._terminateTask==="notTerminated"&&(this._terminateTask=this._terminate()),this._terminateTask}async _restart(){this._terminateTask==="notTerminated"?await this._terminate():this._terminateTask="notTerminated"}toJSON(){return{app:this._app,databaseId:this._databaseId,settings:this._settings}}_terminate(){return(function(t){const r=ud.get(t);r&&(x("ComponentProvider","Removing Datastore"),ud.delete(t),r.terminate())})(this),Promise.resolve()}}function Ub(n,e,t,r={}){var h;n=We(n,Ms);const i=zn(e),s=n._getSettings(),a={...s,emulatorOptions:n._getEmulatorOptions()},c=`${e}:${t}`;i&&(tf(`https://${c}`),nf("Firestore",!0)),s.host!==um&&s.host!==c&&Bn("Host has been set in both settings() and connectFirestoreEmulator(), emulator host will be used.");const u={...s,host:c,ssl:i,emulatorOptions:r};if(!cn(u,a)&&(n._setSettings(u),r.mockUserToken)){let f,p;if(typeof r.mockUserToken=="string")f=r.mockUserToken,p=Pe.MOCK_USER;else{f=gy(r.mockUserToken,(h=n._app)==null?void 0:h.options.projectId);const g=r.mockUserToken.sub||r.mockUserToken.user_id;if(!g)throw new U(D.INVALID_ARGUMENT,"mockUserToken must contain 'sub' or 'user_id' field!");p=new Pe(g)}n._authCredentials=new qT(new Yf(f,p))}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Zn{constructor(e,t,r){this.converter=t,this._query=r,this.type="query",this.firestore=e}withConverter(e){return new Zn(this.firestore,e,this._query)}}class ie{constructor(e,t,r){this.converter=t,this._key=r,this.type="document",this.firestore=e}get _path(){return this._key.path}get id(){return this._key.path.lastSegment()}get path(){return this._key.path.canonicalString()}get parent(){return new Ft(this.firestore,this.converter,this._key.path.popLast())}withConverter(e){return new ie(this.firestore,e,this._key)}toJSON(){return{type:ie._jsonSchemaVersion,referencePath:this._key.toString()}}static fromJSON(e,t,r){if(zr(t,ie._jsonSchema))return new ie(e,r||null,new j(Z.fromString(t.referencePath)))}}ie._jsonSchemaVersion="firestore/documentReference/1.0",ie._jsonSchema={type:he("string",ie._jsonSchemaVersion),referencePath:he("string")};class Ft extends Zn{constructor(e,t,r){super(e,t,Rs(r)),this._path=r,this.type="collection"}get id(){return this._query.path.lastSegment()}get path(){return this._query.path.canonicalString()}get parent(){const e=this._path.popLast();return e.isEmpty()?null:new ie(this.firestore,null,new j(e))}withConverter(e){return new Ft(this.firestore,e,this._path)}}function xb(n,e,...t){if(n=de(n),Qf("collection","path",e),n instanceof Ms){const r=Z.fromString(e,...t);return vh(r),new Ft(n,null,r)}{if(!(n instanceof ie||n instanceof Ft))throw new U(D.INVALID_ARGUMENT,"Expected first argument to collection() to be a CollectionReference, a DocumentReference or FirebaseFirestore");const r=n._path.child(Z.fromString(e,...t));return vh(r),new Ft(n.firestore,null,r)}}function ye(n,e,...t){if(n=de(n),arguments.length===1&&(e=Va.newId()),Qf("doc","path",e),n instanceof Ms){const r=Z.fromString(e,...t);return bh(r),new ie(n,null,new j(r))}{if(!(n instanceof ie||n instanceof Ft))throw new U(D.INVALID_ARGUMENT,"Expected first argument to doc() to be a CollectionReference, a DocumentReference or FirebaseFirestore");const r=n._path.child(Z.fromString(e,...t));return bh(r),new ie(n.firestore,n instanceof Ft?n.converter:null,new j(r))}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const fd="AsyncQueue";class pd{constructor(e=Promise.resolve()){this.Xu=[],this.ec=!1,this.tc=[],this.nc=null,this.rc=!1,this.sc=!1,this.oc=[],this.M_=new Qa(this,"async_queue_retry"),this._c=()=>{const r=bo();r&&x(fd,"Visibility state changed to "+r.visibilityState),this.M_.w_()},this.ac=e;const t=bo();t&&typeof t.addEventListener=="function"&&t.addEventListener("visibilitychange",this._c)}get isShuttingDown(){return this.ec}enqueueAndForget(e){this.enqueue(e)}enqueueAndForgetEvenWhileRestricted(e){this.uc(),this.cc(e)}enterRestrictedMode(e){if(!this.ec){this.ec=!0,this.sc=e||!1;const t=bo();t&&typeof t.removeEventListener=="function"&&t.removeEventListener("visibilitychange",this._c)}}enqueue(e){if(this.uc(),this.ec)return new Promise((()=>{}));const t=new pt;return this.cc((()=>this.ec&&this.sc?Promise.resolve():(e().then(t.resolve,t.reject),t.promise))).then((()=>t.promise))}enqueueRetryable(e){this.enqueueAndForget((()=>(this.Xu.push(e),this.lc())))}async lc(){if(this.Xu.length!==0){try{await this.Xu[0](),this.Xu.shift(),this.M_.reset()}catch(e){if(!Jn(e))throw e;x(fd,"Operation failed with retryable error: "+e)}this.Xu.length>0&&this.M_.p_((()=>this.lc()))}}cc(e){const t=this.ac.then((()=>(this.rc=!0,e().catch((r=>{throw this.nc=r,this.rc=!1,_t("INTERNAL UNHANDLED ERROR: ",md(r)),r})).then((r=>(this.rc=!1,r))))));return this.ac=t,t}enqueueAfterDelay(e,t,r){this.uc(),this.oc.indexOf(e)>-1&&(t=0);const i=tc.createAndSchedule(this,e,t,r,(s=>this.hc(s)));return this.tc.push(i),i}uc(){this.nc&&G(47125,{Pc:md(this.nc)})}verifyOperationInProgress(){}async Tc(){let e;do e=this.ac,await e;while(e!==this.ac)}Ic(e){for(const t of this.tc)if(t.timerId===e)return!0;return!1}Ec(e){return this.Tc().then((()=>{this.tc.sort(((t,r)=>t.targetTimeMs-r.targetTimeMs));for(const t of this.tc)if(t.skipDelay(),e!=="all"&&t.timerId===e)break;return this.Tc()}))}dc(e){this.oc.push(e)}hc(e){const t=this.tc.indexOf(e);this.tc.splice(t,1)}}function md(n){let e=n.message||"";return n.stack&&(e=n.stack.includes(n.message)?n.stack:n.message+`
`+n.stack),e}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function gd(n){return(function(t,r){if(typeof t!="object"||t===null)return!1;const i=t;for(const s of r)if(s in i&&typeof i[s]=="function")return!0;return!1})(n,["next","error","complete"])}class pn extends Ms{constructor(e,t,r,i){super(e,t,r,i),this.type="firestore",this._queue=new pd,this._persistenceKey=(i==null?void 0:i.name)||"[DEFAULT]"}async _terminate(){if(this._firestoreClient){const e=this._firestoreClient.terminate();this._queue=new pd(e),this._firestoreClient=void 0,await e}}}function hm(n,e){const t=typeof n=="object"?n:of(),r=typeof n=="string"?n:is,i=Aa(t,"firestore").getImmediate({identifier:r});if(!i._initialized){const s=py("firestore");s&&Ub(i,...s)}return i}function Us(n){if(n._terminated)throw new U(D.FAILED_PRECONDITION,"The client has already been terminated.");return n._firestoreClient||Fb(n),n._firestoreClient}function Fb(n){var r,i,s;const e=n._freezeSettings(),t=(function(c,u,h,f){return new lw(c,u,h,f.host,f.ssl,f.experimentalForceLongPolling,f.experimentalAutoDetectLongPolling,lm(f.experimentalLongPollingOptions),f.useFetchStreams,f.isUsingEmulator)})(n._databaseId,((r=n._app)==null?void 0:r.options.appId)||"",n._persistenceKey,e);n._componentsProvider||(i=e.localCache)!=null&&i._offlineComponentProvider&&((s=e.localCache)!=null&&s._onlineComponentProvider)&&(n._componentsProvider={_offline:e.localCache._offlineComponentProvider,_online:e.localCache._onlineComponentProvider}),n._firestoreClient=new Ob(n._authCredentials,n._appCheckCredentials,n._queue,t,n._componentsProvider&&(function(c){const u=c==null?void 0:c._online.build();return{_offline:c==null?void 0:c._offline.build(u),_online:u}})(n._componentsProvider))}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class xe{constructor(e){this._byteString=e}static fromBase64String(e){try{return new xe(be.fromBase64String(e))}catch(t){throw new U(D.INVALID_ARGUMENT,"Failed to construct data from Base64 string: "+t)}}static fromUint8Array(e){return new xe(be.fromUint8Array(e))}toBase64(){return this._byteString.toBase64()}toUint8Array(){return this._byteString.toUint8Array()}toString(){return"Bytes(base64: "+this.toBase64()+")"}isEqual(e){return this._byteString.isEqual(e._byteString)}toJSON(){return{type:xe._jsonSchemaVersion,bytes:this.toBase64()}}static fromJSON(e){if(zr(e,xe._jsonSchema))return xe.fromBase64String(e.bytes)}}xe._jsonSchemaVersion="firestore/bytes/1.0",xe._jsonSchema={type:he("string",xe._jsonSchemaVersion),bytes:he("string")};/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class nt{constructor(...e){for(let t=0;t<e.length;++t)if(e[t].length===0)throw new U(D.INVALID_ARGUMENT,"Invalid field name at argument $(i + 1). Field names must not be empty.");this._internalPath=new Ae(e)}isEqual(e){return this._internalPath.isEqual(e._internalPath)}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class ac{constructor(e){this._methodName=e}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class rt{constructor(e,t){if(!isFinite(e)||e<-90||e>90)throw new U(D.INVALID_ARGUMENT,"Latitude must be a number between -90 and 90, but was: "+e);if(!isFinite(t)||t<-180||t>180)throw new U(D.INVALID_ARGUMENT,"Longitude must be a number between -180 and 180, but was: "+t);this._lat=e,this._long=t}get latitude(){return this._lat}get longitude(){return this._long}isEqual(e){return this._lat===e._lat&&this._long===e._long}_compareTo(e){return Y(this._lat,e._lat)||Y(this._long,e._long)}toJSON(){return{latitude:this._lat,longitude:this._long,type:rt._jsonSchemaVersion}}static fromJSON(e){if(zr(e,rt._jsonSchema))return new rt(e.latitude,e.longitude)}}rt._jsonSchemaVersion="firestore/geoPoint/1.0",rt._jsonSchema={type:he("string",rt._jsonSchemaVersion),latitude:he("number"),longitude:he("number")};/**
 * @license
 * Copyright 2024 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class it{constructor(e){this._values=(e||[]).map((t=>t))}toArray(){return this._values.map((e=>e))}isEqual(e){return(function(r,i){if(r.length!==i.length)return!1;for(let s=0;s<r.length;++s)if(r[s]!==i[s])return!1;return!0})(this._values,e._values)}toJSON(){return{type:it._jsonSchemaVersion,vectorValues:this._values}}static fromJSON(e){if(zr(e,it._jsonSchema)){if(Array.isArray(e.vectorValues)&&e.vectorValues.every((t=>typeof t=="number")))return new it(e.vectorValues);throw new U(D.INVALID_ARGUMENT,"Expected 'vectorValues' field to be a number array")}}}it._jsonSchemaVersion="firestore/vectorValue/1.0",it._jsonSchema={type:he("string",it._jsonSchemaVersion),vectorValues:he("object")};/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const Bb=/^__.*__$/;class jb{constructor(e,t,r){this.data=e,this.fieldMask=t,this.fieldTransforms=r}toMutation(e,t){return this.fieldMask!==null?new Wt(e,this.data,this.fieldMask,t,this.fieldTransforms):new Yr(e,this.data,t,this.fieldTransforms)}}class dm{constructor(e,t,r){this.data=e,this.fieldMask=t,this.fieldTransforms=r}toMutation(e,t){return new Wt(e,this.data,this.fieldMask,t,this.fieldTransforms)}}function fm(n){switch(n){case 0:case 2:case 1:return!0;case 3:case 4:return!1;default:throw G(40011,{Ac:n})}}class cc{constructor(e,t,r,i,s,a){this.settings=e,this.databaseId=t,this.serializer=r,this.ignoreUndefinedProperties=i,s===void 0&&this.Rc(),this.fieldTransforms=s||[],this.fieldMask=a||[]}get path(){return this.settings.path}get Ac(){return this.settings.Ac}Vc(e){return new cc({...this.settings,...e},this.databaseId,this.serializer,this.ignoreUndefinedProperties,this.fieldTransforms,this.fieldMask)}mc(e){var i;const t=(i=this.path)==null?void 0:i.child(e),r=this.Vc({path:t,fc:!1});return r.gc(e),r}yc(e){var i;const t=(i=this.path)==null?void 0:i.child(e),r=this.Vc({path:t,fc:!1});return r.Rc(),r}wc(e){return this.Vc({path:void 0,fc:!0})}Sc(e){return ms(e,this.settings.methodName,this.settings.bc||!1,this.path,this.settings.Dc)}contains(e){return this.fieldMask.find((t=>e.isPrefixOf(t)))!==void 0||this.fieldTransforms.find((t=>e.isPrefixOf(t.field)))!==void 0}Rc(){if(this.path)for(let e=0;e<this.path.length;e++)this.gc(this.path.get(e))}gc(e){if(e.length===0)throw this.Sc("Document fields must not be empty");if(fm(this.Ac)&&Bb.test(e))throw this.Sc('Document fields cannot begin and end with "__"')}}class Gb{constructor(e,t,r){this.databaseId=e,this.ignoreUndefinedProperties=t,this.serializer=r||Ds(e)}Cc(e,t,r,i=!1){return new cc({Ac:e,methodName:t,Dc:r,path:Ae.emptyPath(),fc:!1,bc:i},this.databaseId,this.serializer,this.ignoreUndefinedProperties)}}function xs(n){const e=n._freezeSettings(),t=Ds(n._databaseId);return new Gb(n._databaseId,!!e.ignoreUndefinedProperties,t)}function pm(n,e,t,r,i,s={}){const a=n.Cc(s.merge||s.mergeFields?2:0,e,t,i);lc("Data must be an object, but it was:",a,r);const c=_m(r,a);let u,h;if(s.merge)u=new Fe(a.fieldMask),h=a.fieldTransforms;else if(s.mergeFields){const f=[];for(const p of s.mergeFields){const g=ua(e,p,t);if(!a.contains(g))throw new U(D.INVALID_ARGUMENT,`Field '${g}' is specified in your field mask but missing from your input data.`);Em(f,g)||f.push(g)}u=new Fe(f),h=a.fieldTransforms.filter((p=>u.covers(p.field)))}else u=null,h=a.fieldTransforms;return new jb(new De(c),u,h)}class Zr extends ac{_toFieldTransform(e){if(e.Ac!==2)throw e.Ac===1?e.Sc(`${this._methodName}() can only appear at the top level of your update data`):e.Sc(`${this._methodName}() cannot be used with set() unless you pass {merge:true}`);return e.fieldMask.push(e.path),null}isEqual(e){return e instanceof Zr}}function mm(n,e,t,r){const i=n.Cc(1,e,t);lc("Data must be an object, but it was:",i,r);const s=[],a=De.empty();Kt(r,((u,h)=>{const f=uc(e,u,t);h=de(h);const p=i.yc(f);if(h instanceof Zr)s.push(f);else{const g=ei(h,p);g!=null&&(s.push(f),a.set(f,g))}}));const c=new Fe(s);return new dm(a,c,i.fieldTransforms)}function gm(n,e,t,r,i,s){const a=n.Cc(1,e,t),c=[ua(e,r,t)],u=[i];if(s.length%2!=0)throw new U(D.INVALID_ARGUMENT,`Function ${e}() needs to be called with an even number of arguments that alternate between field names and values.`);for(let g=0;g<s.length;g+=2)c.push(ua(e,s[g])),u.push(s[g+1]);const h=[],f=De.empty();for(let g=c.length-1;g>=0;--g)if(!Em(h,c[g])){const y=c[g];let P=u[g];P=de(P);const R=a.yc(y);if(P instanceof Zr)h.push(y);else{const A=ei(P,R);A!=null&&(h.push(y),f.set(y,A))}}const p=new Fe(h);return new dm(f,p,a.fieldTransforms)}function qb(n,e,t,r=!1){return ei(t,n.Cc(r?4:3,e))}function ei(n,e){if(ym(n=de(n)))return lc("Unsupported field value:",e,n),_m(n,e);if(n instanceof ac)return(function(r,i){if(!fm(i.Ac))throw i.Sc(`${r._methodName}() can only be used with update() and set()`);if(!i.path)throw i.Sc(`${r._methodName}() is not currently supported inside arrays`);const s=r._toFieldTransform(i);s&&i.fieldTransforms.push(s)})(n,e),null;if(n===void 0&&e.ignoreUndefinedProperties)return null;if(e.path&&e.fieldMask.push(e.path),n instanceof Array){if(e.settings.fc&&e.Ac!==4)throw e.Sc("Nested arrays are not supported");return(function(r,i){const s=[];let a=0;for(const c of r){let u=ei(c,i.wc(a));u==null&&(u={nullValue:"NULL_VALUE"}),s.push(u),a++}return{arrayValue:{values:s}}})(n,e)}return(function(r,i){if((r=de(r))===null)return{nullValue:"NULL_VALUE"};if(typeof r=="number")return Ow(i.serializer,r);if(typeof r=="boolean")return{booleanValue:r};if(typeof r=="string")return{stringValue:r};if(r instanceof Date){const s=ne.fromDate(r);return{timestampValue:us(i.serializer,s)}}if(r instanceof ne){const s=new ne(r.seconds,1e3*Math.floor(r.nanoseconds/1e3));return{timestampValue:us(i.serializer,s)}}if(r instanceof rt)return{geoPointValue:{latitude:r.latitude,longitude:r.longitude}};if(r instanceof xe)return{bytesValue:Op(i.serializer,r._byteString)};if(r instanceof ie){const s=i.databaseId,a=r.firestore._databaseId;if(!a.isEqual(s))throw i.Sc(`Document reference is for database ${a.projectId}/${a.database} but should be for database ${s.projectId}/${s.database}`);return{referenceValue:Ha(r.firestore._databaseId||i.databaseId,r._key.path)}}if(r instanceof it)return(function(a,c){return{mapValue:{fields:{[sp]:{stringValue:op},[ss]:{arrayValue:{values:a.toArray().map((h=>{if(typeof h!="number")throw c.Sc("VectorValues must only contain numeric values.");return ja(c.serializer,h)}))}}}}}})(r,i);throw i.Sc(`Unsupported field value: ${bs(r)}`)})(n,e)}function _m(n,e){const t={};return Zf(n)?e.path&&e.path.length>0&&e.fieldMask.push(e.path):Kt(n,((r,i)=>{const s=ei(i,e.mc(r));s!=null&&(t[r]=s)})),{mapValue:{fields:t}}}function ym(n){return!(typeof n!="object"||n===null||n instanceof Array||n instanceof Date||n instanceof ne||n instanceof rt||n instanceof xe||n instanceof ie||n instanceof ac||n instanceof it)}function lc(n,e,t){if(!ym(t)||!Jf(t)){const r=bs(t);throw r==="an object"?e.Sc(n+" a custom object"):e.Sc(n+" "+r)}}function ua(n,e,t){if((e=de(e))instanceof nt)return e._internalPath;if(typeof e=="string")return uc(n,e);throw ms("Field path arguments must be of type string or ",n,!1,void 0,t)}const $b=new RegExp("[~\\*/\\[\\]]");function uc(n,e,t){if(e.search($b)>=0)throw ms(`Invalid field path (${e}). Paths must not contain '~', '*', '/', '[', or ']'`,n,!1,void 0,t);try{return new nt(...e.split("."))._internalPath}catch{throw ms(`Invalid field path (${e}). Paths must not be empty, begin with '.', end with '.', or contain '..'`,n,!1,void 0,t)}}function ms(n,e,t,r,i){const s=r&&!r.isEmpty(),a=i!==void 0;let c=`Function ${e}() called with invalid data`;t&&(c+=" (via `toFirestore()`)"),c+=". ";let u="";return(s||a)&&(u+=" (found",s&&(u+=` in field ${r}`),a&&(u+=` in document ${i}`),u+=")"),new U(D.INVALID_ARGUMENT,c+n+u)}function Em(n,e){return n.some((t=>t.isEqual(e)))}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class gs{constructor(e,t,r,i,s){this._firestore=e,this._userDataWriter=t,this._key=r,this._document=i,this._converter=s}get id(){return this._key.path.lastSegment()}get ref(){return new ie(this._firestore,this._converter,this._key)}exists(){return this._document!==null}data(){if(this._document){if(this._converter){const e=new Hb(this._firestore,this._userDataWriter,this._key,this._document,null);return this._converter.fromFirestore(e)}return this._userDataWriter.convertValue(this._document.data.value)}}get(e){if(this._document){const t=this._document.data.field(hc("DocumentSnapshot.get",e));if(t!==null)return this._userDataWriter.convertValue(t)}}}class Hb extends gs{data(){return super.data()}}function hc(n,e){return typeof e=="string"?uc(n,e):e instanceof nt?e._internalPath:e._delegate._internalPath}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function zb(n){if(n.limitType==="L"&&n.explicitOrderBy.length===0)throw new U(D.UNIMPLEMENTED,"limitToLast() queries require specifying at least one orderBy() clause")}class dc{}class Kb extends dc{}function Wb(n,e,...t){let r=[];e instanceof dc&&r.push(e),r=r.concat(t),(function(s){const a=s.filter((u=>u instanceof fc)).length,c=s.filter((u=>u instanceof Fs)).length;if(a>1||a>0&&c>0)throw new U(D.INVALID_ARGUMENT,"InvalidQuery. When using composite filters, you cannot use more than one filter at the top level. Consider nesting the multiple filters within an `and(...)` statement. For example: change `query(query, where(...), or(...))` to `query(query, and(where(...), or(...)))`.")})(r);for(const i of r)n=i._apply(n);return n}class Fs extends Kb{constructor(e,t,r){super(),this._field=e,this._op=t,this._value=r,this.type="where"}static _create(e,t,r){return new Fs(e,t,r)}_apply(e){const t=this._parse(e);return Im(e._query,t),new Zn(e.firestore,e.converter,Zo(e._query,t))}_parse(e){const t=xs(e.firestore);return(function(s,a,c,u,h,f,p){let g;if(h.isKeyField()){if(f==="array-contains"||f==="array-contains-any")throw new U(D.INVALID_ARGUMENT,`Invalid Query. You can't perform '${f}' queries on documentId().`);if(f==="in"||f==="not-in"){yd(p,f);const P=[];for(const R of p)P.push(_d(u,s,R));g={arrayValue:{values:P}}}else g=_d(u,s,p)}else f!=="in"&&f!=="not-in"&&f!=="array-contains-any"||yd(p,f),g=qb(c,a,p,f==="in"||f==="not-in");return ue.create(h,f,g)})(e._query,"where",t,e.firestore._databaseId,this._field,this._op,this._value)}}function Yb(n,e,t){const r=e,i=hc("where",n);return Fs._create(i,r,t)}class fc extends dc{constructor(e,t){super(),this.type=e,this._queryConstraints=t}static _create(e,t){return new fc(e,t)}_parse(e){const t=this._queryConstraints.map((r=>r._parse(e))).filter((r=>r.getFilters().length>0));return t.length===1?t[0]:Ye.create(t,this._getOperator())}_apply(e){const t=this._parse(e);return t.getFilters().length===0?e:((function(i,s){let a=i;const c=s.getFlattenedFilters();for(const u of c)Im(a,u),a=Zo(a,u)})(e._query,t),new Zn(e.firestore,e.converter,Zo(e._query,t)))}_getQueryConstraints(){return this._queryConstraints}_getOperator(){return this.type==="and"?"and":"or"}}function _d(n,e,t){if(typeof(t=de(t))=="string"){if(t==="")throw new U(D.INVALID_ARGUMENT,"Invalid query. When querying with documentId(), you must provide a valid document ID, but it was an empty string.");if(!pp(e)&&t.indexOf("/")!==-1)throw new U(D.INVALID_ARGUMENT,`Invalid query. When querying a collection by documentId(), you must provide a plain document ID, but '${t}' contains a '/' character.`);const r=e.path.child(Z.fromString(t));if(!j.isDocumentKey(r))throw new U(D.INVALID_ARGUMENT,`Invalid query. When querying a collection group by documentId(), the value provided must result in a valid document path, but '${r}' is not because it has an odd number of segments (${r.length}).`);return Dh(n,new j(r))}if(t instanceof ie)return Dh(n,t._key);throw new U(D.INVALID_ARGUMENT,`Invalid query. When querying with documentId(), you must provide a valid string or a DocumentReference, but it was: ${bs(t)}.`)}function yd(n,e){if(!Array.isArray(n)||n.length===0)throw new U(D.INVALID_ARGUMENT,`Invalid Query. A non-empty array is required for '${e.toString()}' filters.`)}function Im(n,e){const t=(function(i,s){for(const a of i)for(const c of a.getFlattenedFilters())if(s.indexOf(c.op)>=0)return c.op;return null})(n.filters,(function(i){switch(i){case"!=":return["!=","not-in"];case"array-contains-any":case"in":return["not-in"];case"not-in":return["array-contains-any","in","not-in","!="];default:return[]}})(e.op));if(t!==null)throw t===e.op?new U(D.INVALID_ARGUMENT,`Invalid query. You cannot use more than one '${e.op.toString()}' filter.`):new U(D.INVALID_ARGUMENT,`Invalid query. You cannot use '${e.op.toString()}' filters with '${t.toString()}' filters.`)}class Tm{convertValue(e,t="none"){switch($t(e)){case 0:return null;case 1:return e.booleanValue;case 2:return ce(e.integerValue||e.doubleValue);case 3:return this.convertTimestamp(e.timestampValue);case 4:return this.convertServerTimestamp(e,t);case 5:return e.stringValue;case 6:return this.convertBytes(qt(e.bytesValue));case 7:return this.convertReference(e.referenceValue);case 8:return this.convertGeoPoint(e.geoPointValue);case 9:return this.convertArray(e.arrayValue,t);case 11:return this.convertObject(e.mapValue,t);case 10:return this.convertVectorValue(e.mapValue);default:throw G(62114,{value:e})}}convertObject(e,t){return this.convertObjectMap(e.fields,t)}convertObjectMap(e,t="none"){const r={};return Kt(e,((i,s)=>{r[i]=this.convertValue(s,t)})),r}convertVectorValue(e){var r,i,s;const t=(s=(i=(r=e.fields)==null?void 0:r[ss].arrayValue)==null?void 0:i.values)==null?void 0:s.map((a=>ce(a.doubleValue)));return new it(t)}convertGeoPoint(e){return new rt(ce(e.latitude),ce(e.longitude))}convertArray(e,t){return(e.values||[]).map((r=>this.convertValue(r,t)))}convertServerTimestamp(e,t){switch(t){case"previous":const r=Ss(e);return r==null?null:this.convertValue(r,t);case"estimate":return this.convertTimestamp(Vr(e));default:return null}}convertTimestamp(e){const t=Gt(e);return new ne(t.seconds,t.nanos)}convertDocumentKey(e,t){const r=Z.fromString(e);X(Fp(r),9688,{name:e});const i=new Mr(r.get(1),r.get(3)),s=new j(r.popFirst(5));return i.isEqual(t)||_t(`Document ${s} contains a document reference within a different database (${i.projectId}/${i.database}) which is not supported. It will be treated as a reference in the current database (${t.projectId}/${t.database}) instead.`),s}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function wm(n,e,t){let r;return r=n?t&&(t.merge||t.mergeFields)?n.toFirestore(e,t):n.toFirestore(e):e,r}class Qb extends Tm{constructor(e){super(),this.firestore=e}convertBytes(e){return new xe(e)}convertReference(e){const t=this.convertDocumentKey(e,this.firestore._databaseId);return new ie(this.firestore,null,t)}}class Cn{constructor(e,t){this.hasPendingWrites=e,this.fromCache=t}isEqual(e){return this.hasPendingWrites===e.hasPendingWrites&&this.fromCache===e.fromCache}}class Bt extends gs{constructor(e,t,r,i,s,a){super(e,t,r,i,a),this._firestore=e,this._firestoreImpl=e,this.metadata=s}exists(){return super.exists()}data(e={}){if(this._document){if(this._converter){const t=new ji(this._firestore,this._userDataWriter,this._key,this._document,this.metadata,null);return this._converter.fromFirestore(t,e)}return this._userDataWriter.convertValue(this._document.data.value,e.serverTimestamps)}}get(e,t={}){if(this._document){const r=this._document.data.field(hc("DocumentSnapshot.get",e));if(r!==null)return this._userDataWriter.convertValue(r,t.serverTimestamps)}}toJSON(){if(this.metadata.hasPendingWrites)throw new U(D.FAILED_PRECONDITION,"DocumentSnapshot.toJSON() attempted to serialize a document with pending writes. Await waitForPendingWrites() before invoking toJSON().");const e=this._document,t={};return t.type=Bt._jsonSchemaVersion,t.bundle="",t.bundleSource="DocumentSnapshot",t.bundleName=this._key.toString(),!e||!e.isValidDocument()||!e.isFoundDocument()?t:(this._userDataWriter.convertObjectMap(e.data.value.mapValue.fields,"previous"),t.bundle=(this._firestore,this.ref.path,"NOT SUPPORTED"),t)}}Bt._jsonSchemaVersion="firestore/documentSnapshot/1.0",Bt._jsonSchema={type:he("string",Bt._jsonSchemaVersion),bundleSource:he("string","DocumentSnapshot"),bundleName:he("string"),bundle:he("string")};class ji extends Bt{data(e={}){return super.data(e)}}class Mn{constructor(e,t,r,i){this._firestore=e,this._userDataWriter=t,this._snapshot=i,this.metadata=new Cn(i.hasPendingWrites,i.fromCache),this.query=r}get docs(){const e=[];return this.forEach((t=>e.push(t))),e}get size(){return this._snapshot.docs.size}get empty(){return this.size===0}forEach(e,t){this._snapshot.docs.forEach((r=>{e.call(t,new ji(this._firestore,this._userDataWriter,r.key,r,new Cn(this._snapshot.mutatedKeys.has(r.key),this._snapshot.fromCache),this.query.converter))}))}docChanges(e={}){const t=!!e.includeMetadataChanges;if(t&&this._snapshot.excludesMetadataChanges)throw new U(D.INVALID_ARGUMENT,"To include metadata changes with your document changes, you must also pass { includeMetadataChanges:true } to onSnapshot().");return this._cachedChanges&&this._cachedChangesIncludeMetadataChanges===t||(this._cachedChanges=(function(i,s){if(i._snapshot.oldDocs.isEmpty()){let a=0;return i._snapshot.docChanges.map((c=>{const u=new ji(i._firestore,i._userDataWriter,c.doc.key,c.doc,new Cn(i._snapshot.mutatedKeys.has(c.doc.key),i._snapshot.fromCache),i.query.converter);return c.doc,{type:"added",doc:u,oldIndex:-1,newIndex:a++}}))}{let a=i._snapshot.oldDocs;return i._snapshot.docChanges.filter((c=>s||c.type!==3)).map((c=>{const u=new ji(i._firestore,i._userDataWriter,c.doc.key,c.doc,new Cn(i._snapshot.mutatedKeys.has(c.doc.key),i._snapshot.fromCache),i.query.converter);let h=-1,f=-1;return c.type!==0&&(h=a.indexOf(c.doc.key),a=a.delete(c.doc.key)),c.type!==1&&(a=a.add(c.doc),f=a.indexOf(c.doc.key)),{type:Jb(c.type),doc:u,oldIndex:h,newIndex:f}}))}})(this,t),this._cachedChangesIncludeMetadataChanges=t),this._cachedChanges}toJSON(){if(this.metadata.hasPendingWrites)throw new U(D.FAILED_PRECONDITION,"QuerySnapshot.toJSON() attempted to serialize a document with pending writes. Await waitForPendingWrites() before invoking toJSON().");const e={};e.type=Mn._jsonSchemaVersion,e.bundleSource="QuerySnapshot",e.bundleName=Va.newId(),this._firestore._databaseId.database,this._firestore._databaseId.projectId;const t=[],r=[],i=[];return this.docs.forEach((s=>{s._document!==null&&(t.push(s._document),r.push(this._userDataWriter.convertObjectMap(s._document.data.value.mapValue.fields,"previous")),i.push(s.ref.path))})),e.bundle=(this._firestore,this.query._query,e.bundleName,"NOT SUPPORTED"),e}}function Jb(n){switch(n){case 0:return"added";case 2:case 3:return"modified";case 1:return"removed";default:return G(61501,{type:n})}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function at(n){n=We(n,ie);const e=We(n.firestore,pn);return Mb(Us(e),n._key).then((t=>bm(e,n,t)))}Mn._jsonSchemaVersion="firestore/querySnapshot/1.0",Mn._jsonSchema={type:he("string",Mn._jsonSchemaVersion),bundleSource:he("string","QuerySnapshot"),bundleName:he("string"),bundle:he("string")};class pc extends Tm{constructor(e){super(),this.firestore=e}convertBytes(e){return new xe(e)}convertReference(e){const t=this.convertDocumentKey(e,this.firestore._databaseId);return new ie(this.firestore,null,t)}}function In(n,e,t){n=We(n,ie);const r=We(n.firestore,pn),i=wm(n.converter,e,t);return Am(r,[pm(xs(r),"setDoc",n._key,i,n.converter!==null,t).toMutation(n._key,Le.none())])}function Tn(n,e,t,...r){n=We(n,ie);const i=We(n.firestore,pn),s=xs(i);let a;return a=typeof(e=de(e))=="string"||e instanceof nt?gm(s,"updateDoc",n._key,e,t,r):mm(s,"updateDoc",n._key,e),Am(i,[a.toMutation(n._key,Le.exists(!0))])}function en(n,...e){var u,h,f;n=de(n);let t={includeMetadataChanges:!1,source:"default"},r=0;typeof e[r]!="object"||gd(e[r])||(t=e[r++]);const i={includeMetadataChanges:t.includeMetadataChanges,source:t.source};if(gd(e[r])){const p=e[r];e[r]=(u=p.next)==null?void 0:u.bind(p),e[r+1]=(h=p.error)==null?void 0:h.bind(p),e[r+2]=(f=p.complete)==null?void 0:f.bind(p)}let s,a,c;if(n instanceof ie)a=We(n.firestore,pn),c=Rs(n._key.path),s={next:p=>{e[r]&&e[r](bm(a,n,p))},error:e[r+1],complete:e[r+2]};else{const p=We(n,Zn);a=We(p.firestore,pn),c=p._query;const g=new pc(a);s={next:y=>{e[r]&&e[r](new Mn(a,g,p,y))},error:e[r+1],complete:e[r+2]},zb(n._query)}return(function(g,y,P,R){const A=new cm(R),O=new Zp(y,A,P);return g.asyncQueue.enqueueAndForget((async()=>Jp(await la(g),O))),()=>{A.Nu(),g.asyncQueue.enqueueAndForget((async()=>Xp(await la(g),O)))}})(Us(a),c,i,s)}function Am(n,e){return(function(r,i){const s=new pt;return r.asyncQueue.enqueueAndForget((async()=>Tb(await Lb(r),i,s))),s.promise})(Us(n),e)}function bm(n,e,t){const r=t.docs.get(e._key),i=new pc(n);return new Bt(n,i,e._key,r,new Cn(t.hasPendingWrites,t.fromCache),e.converter)}/**
 * @license
 * Copyright 2022 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const Xb={maxAttempts:5};function Tr(n,e){if((n=de(n)).firestore!==e)throw new U(D.INVALID_ARGUMENT,"Provided document reference is from a different Firestore instance.");return n}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Zb{constructor(e,t){this._firestore=e,this._transaction=t,this._dataReader=xs(e)}get(e){const t=Tr(e,this._firestore),r=new Qb(this._firestore);return this._transaction.lookup([t._key]).then((i=>{if(!i||i.length!==1)return G(24041);const s=i[0];if(s.isFoundDocument())return new gs(this._firestore,r,s.key,s,t.converter);if(s.isNoDocument())return new gs(this._firestore,r,t._key,null,t.converter);throw G(18433,{doc:s})}))}set(e,t,r){const i=Tr(e,this._firestore),s=wm(i.converter,t,r),a=pm(this._dataReader,"Transaction.set",i._key,s,i.converter!==null,r);return this._transaction.set(i._key,a),this}update(e,t,r,...i){const s=Tr(e,this._firestore);let a;return a=typeof(t=de(t))=="string"||t instanceof nt?gm(this._dataReader,"Transaction.update",s._key,t,r,i):mm(this._dataReader,"Transaction.update",s._key,t),this._transaction.update(s._key,a),this}delete(e){const t=Tr(e,this._firestore);return this._transaction.delete(t._key),this}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class ev extends Zb{constructor(e,t){super(e,t),this._firestore=e}get(e){const t=Tr(e,this._firestore),r=new pc(this._firestore);return super.get(e).then((i=>new Bt(this._firestore,r,t._key,i._document,new Cn(!1,!1),t.converter)))}}function tv(n,e,t){n=We(n,pn);const r={...Xb,...t};return(function(s){if(s.maxAttempts<1)throw new U(D.INVALID_ARGUMENT,"Max attempts must be at least 1")})(r),(function(s,a,c){const u=new pt;return s.asyncQueue.enqueueAndForget((async()=>{const h=await Vb(s);new Nb(s.asyncQueue,h,c,a,u).ju()})),u.promise})(Us(n),(i=>e(new ev(n,i))),r)}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function ha(){return new Zr("deleteField")}(function(e,t=!0){(function(i){Yn=i})(Kn),Fn(new ln("firestore",((r,{instanceIdentifier:i,options:s})=>{const a=r.getProvider("app").getImmediate(),c=new pn(new $T(r.getProvider("auth-internal")),new KT(a,r.getProvider("app-check-internal")),(function(h,f){if(!Object.prototype.hasOwnProperty.apply(h.options,["projectId"]))throw new U(D.INVALID_ARGUMENT,'"projectId" not provided in firebase.initializeApp.');return new Mr(h.options.projectId,f)})(a,i),a);return s={useFetchStreams:t,...s},c._setSettings(s),c}),"PUBLIC").setMultipleInstances(!0)),Mt(Ih,Th,e),Mt(Ih,Th,"esm2020")})();const jv=[{id:"loved",label:"Loved it"},{id:"ok",label:"Okay"},{id:"disliked",label:"Didn’t like it"}],nv={disliked:2,ok:4,loved:5};function rv(n){return n==="loved"||n==="ok"||n==="disliked"}function vm(n){return Array.isArray(n)?n.filter(e=>!!e&&typeof e=="object"&&typeof e.userId=="string"):[]}function iv(n){return rv(n.outcome)?n.outcome:typeof n.rating!="number"?null:n.rating>=5?"loved":n.rating>=3?"ok":"disliked"}function Sm(n,e){return Date.parse(e.updatedAt??e.createdAt)-Date.parse(n.updatedAt??n.createdAt)}function sv(n,e){return[...n].filter(t=>t.userId===e).sort(Sm)[0]??null}function Gv(n){const e=new Map;for(const t of vm(n).sort(Sm)){if(e.has(t.userId))continue;const r=iv(t);r&&e.set(t.userId,{userId:t.userId,userName:t.userName,verdict:r})}return[...e.values()]}function ov(n,e){const t=sv(n,e.userId);if(e.verdict===null)return!t||t.comment||t.photoUrl?[...n]:n.filter(i=>i!==t);const r={outcome:e.verdict,rating:nv[e.verdict]};return t?n.map(i=>i===t?{...i,...r,updatedAt:e.now}:i):[...n,{id:`${e.userId}-${Date.parse(e.now)}`,recipeId:e.recipeId,userId:e.userId,userName:e.userName,...r,source:"detail",createdAt:e.now}]}const $e="test-family",dt={id:"test-user",email:"test@emilioharrison.com",displayName:"Emilio Test",photoURL:"",familyId:$e,role:"admin",joinedAt:"2026-01-01T00:00:00.000Z"},mc={id:"test-partner",email:"partner@emilioharrison.com",displayName:"Lieffort Test",photoURL:"",familyId:$e,role:"user",joinedAt:"2026-01-02T00:00:00.000Z"};function av(){return{id:$e,name:"Lieffort Harrison",members:[dt.id,mc.id],createdBy:dt.id,createdAt:"2026-01-01T00:00:00.000Z",lastUpdated:"2026-12-22T00:00:00.000Z",dietaryExclusions:[],aisleOrder:[...Mg],pantryStaples:[...Bg]}}function cv(){const n=(a,c,u)=>{const[h]=Vg([{name:c,amount:a,...u?{prep:u}:{}}]);return{...h,aisle:Fg(c)}},e=(a,c)=>({leadIn:a,segments:An(c)}),t=[n("5 tbsp","unsalted butter","divided"),n("1","yellow onion","diced"),n("3","carrots","peeled and sliced"),n("2 stalks","celery","sliced"),n("3 cloves","garlic","minced"),n("1 tbsp","fresh thyme","leaves only"),n("1/3 cup","all-purpose flour"),n("2 cups","chicken broth"),n("1/2 cup","heavy cream"),n("1 tsp","kosher salt"),n("1/2 tsp","black pepper"),n("3 cups","cooked chicken","shredded"),n("1 cup","frozen peas")],r=[n("1 sheet","puff pastry","thawed"),n("1","egg","beaten")],i=["Preheat the oven to 400°F and put a rack in the middle.","Melt 4 tbsp of the butter in a Dutch oven over medium heat. Add the onion, carrots, celery and salt and cook until soft but not browned, about 8 minutes.","Stir in the garlic and thyme until fragrant, about 1 minute.","Sprinkle in the flour and stir until it smells a little nutty, about 2 minutes.","Pour in the broth a little at a time, stirring. Add the cream and pepper and simmer until it coats the back of a spoon, about 5 minutes.","Take the pot off the heat. Fold in the chicken, the peas and the remaining butter.","Lay the puff pastry over the pot, tuck in the edges and cut three slits in the top.","Brush with the egg and bake until deep golden, 30 to 35 minutes.","Rest for 10 minutes before serving."],s=a=>`- ${a.amount} ${a.name}${a.prep?`, ${a.prep}`:""}`;return{id:"recipe-potpie",familyId:$e,createdBy:dt.id,title:"Sunday Chicken Pot Pie",subtitle:"Puff pastry lid, thyme cream sauce",protein:"Chicken",servings:6,prepTime:35,cookTime:45,equipment:["Dutch Oven"],tags:["Comfort Food"],ingredients:[...t,...r],steps:i,sourceText:["Sunday Chicken Pot Pie","Serves 6 | Prep 35 min | Cook 45 min","Ingredients:",...[...t,...r].map(s),"Directions:",...i.map((a,c)=>`${c+1}. ${a}`)].join(`
`),normalizationStatus:"complete",createdAt:"2026-12-09T12:00:00.000Z",updatedAt:"2026-12-19T12:00:00.000Z",cookingLayout:{activeMinutes:35,totalMinutes:80,servings:6,equipment:["Dutch Oven"],tags:["Comfort Food"],allergens:["Dairy","Gluten","Eggs"],ingredientGroups:[{label:"Filling",items:t},{label:"Pastry top",items:r}],stepPhases:[{title:"Make the filling",steps:[e("Preheat the oven","Preheat the oven to 400°F and put a rack in the middle."),e("Melt the butter","Melt {{4 tbsp}} unsalted butter in a Dutch oven over medium heat. Add the yellow onion, carrots, celery and kosher salt and cook until *soft but not browned*, about 8 minutes."),e("Stir in the garlic","Stir in the garlic and fresh thyme until *fragrant*, about 1 minute."),e("Sprinkle in the flour","Sprinkle in the all-purpose flour and stir until it *smells a little nutty*, about 2 minutes."),e("Pour in the broth","Pour in the chicken broth a little at a time, stirring. Add the heavy cream and black pepper and simmer until it *coats the back of a spoon*, about 5 minutes."),e("Take the pot off the heat","Take the pot off the heat. Fold in the cooked chicken, frozen peas and the remaining butter.")]},{title:"Top and bake",steps:[e("Lay the puff pastry","Lay the puff pastry over the pot, tuck in the edges and cut three slits in the top."),e("Brush with the egg","Brush with the egg and bake until *deep golden*, 30 to 35 minutes."),e("Rest for 10 minutes","Rest for 10 minutes before serving.")]}]}}}function lv(){return[{id:"recipe-chicken",familyId:$e,createdBy:dt.id,title:"Skillet Lemon Herb Chicken Thighs",subtitle:"Crisp weeknight chicken with softened sweet onion",description:"Dredged chicken thighs seared golden in a cast-iron skillet with sliced yellow onion.",protein:"Chicken",images:["/protected/meals/api/uploads/fixture-chicken-1.png","/protected/meals/api/uploads/fixture-chicken-2.png"],thumbUrl:"/protected/meals/api/uploads/fixture-chicken-1.png",servings:4,prepTime:20,cookTime:20,equipment:["Skillet","Mixing Bowl"],tags:["Weeknight","Kid-Friendly"],ingredients:[{id:"c1",name:"boneless chicken thighs",amount:"1 lb",quantity:1,unit:"lb",aisle:"Meat & Seafood",original:"1 lb boneless chicken thighs"},{id:"c2",name:"all-purpose flour",amount:"1 cup",quantity:1,unit:"cup",aisle:"Pantry",original:"1 cup all-purpose flour"},{id:"c3",name:"yellow onion",amount:"1",quantity:1,unit:"piece",prep:"thinly sliced",aisle:"Produce",original:"1 yellow onion, thinly sliced"},{id:"c4",name:"olive oil",amount:"2 tbsp",quantity:2,unit:"tbsp",aisle:"Pantry",original:"2 tbsp olive oil"},{id:"c5",name:"kosher salt",amount:"1/2 tsp",quantity:.5,unit:"tsp",aisle:"Pantry",original:"1/2 tsp kosher salt"}],steps:["Pat 1 lb boneless chicken thighs dry and toss with 1 cup all-purpose flour and 1/2 tsp kosher salt.","Warm 2 tbsp olive oil over medium-high heat and sear the chicken until deep golden brown, about 5 minutes per side.","Add 1 sliced yellow onion and cook until fragrant and translucent, about 4 minutes."],sourceText:["Skillet Lemon Herb Chicken Thighs","Serves 4 | Prep 20 min | Cook 20 min","Ingredients:","- 1 lb boneless chicken thighs","- 1 cup all-purpose flour","- 1 yellow onion, thinly sliced","- 2 tbsp olive oil","- 1/2 tsp kosher salt","Directions:","1. Pat chicken thighs dry and dredge in flour and kosher salt.","2. Sear in olive oil until deep golden brown, about 5 minutes per side.","3. Cook sliced yellow onion until fragrant and translucent."].join(`
`),normalizationStatus:"complete",normalizedAt:"2026-12-20T12:00:00.000Z",createdAt:"2026-12-10T12:00:00.000Z",updatedAt:"2026-12-20T12:00:00.000Z",cookingLayout:{activeMinutes:20,totalMinutes:40,servings:4,equipment:["Skillet","Mixing Bowl"],tags:["Weeknight","Kid-Friendly"],allergens:["gluten"],ingredientGroups:[{label:"For the Chicken",items:[{name:"boneless chicken thighs",amount:"1 lb",quantity:1,unit:"lb",aisle:"Meat & Seafood"},{name:"all-purpose flour",amount:"1 cup",quantity:1,unit:"cup",aisle:"Pantry"},{name:"yellow onion",amount:"1",quantity:1,unit:"piece",prep:"thinly sliced",aisle:"Produce"},{name:"olive oil",amount:"2 tbsp",quantity:2,unit:"tbsp",aisle:"Pantry"},{name:"kosher salt",amount:"1/2 tsp",quantity:.5,unit:"tsp",aisle:"Pantry"}]}],stepPhases:[{title:"Prepare & Dredge",steps:[{leadIn:"Coat the chicken",segments:An("Pat {{1 lb}} boneless chicken thighs dry and toss with {{1 cup}} all-purpose flour and {{1/2 tsp}} kosher salt."),techniqueNote:"Drying the thighs first keeps the crust crisp instead of steaming."}]},{title:"Sear & Finish",steps:[{leadIn:"Sear until golden",segments:An("Warm {{2 tbsp}} olive oil over medium-high heat and sear the chicken until *deep golden brown*, about 5 minutes per side."),techniqueNote:"Avoid crowding the skillet so the exterior browns evenly."},{leadIn:"Soften the onion",segments:An("Add {{1}} yellow onion and cook until *fragrant and translucent*, about 4 minutes.")}]}]}},{id:"recipe-pasta",familyId:$e,createdBy:mc.id,title:"Garlicky Chicken & Cilantro Pasta",subtitle:"Bright weeknight skillet pasta with fresh herbs",description:"Quick pasta tossed with browned chicken thighs, diced onion, olive oil, and cilantro.",protein:"Chicken",servings:4,prepTime:25,cookTime:10,equipment:["Dutch Oven","Skillet"],tags:["Weeknight"],ingredients:[{id:"p1",name:"boneless chicken thighs",amount:"1 lb",quantity:1,unit:"lb",aisle:"Meat & Seafood",original:"1 lb boneless chicken thighs"},{id:"p2",name:"yellow onion",amount:"1/2",quantity:.5,unit:"piece",prep:"diced",aisle:"Produce",original:"1/2 yellow onion, diced"},{id:"p3",name:"olive oil",amount:"1/4 cup",quantity:.25,unit:"cup",aisle:"Pantry",original:"1/4 cup olive oil"},{id:"p4",name:"fresh cilantro",amount:"1 bunch",quantity:1,unit:"bunch",aisle:"Produce",original:"1 bunch fresh cilantro"},{id:"p5",name:"dried pasta",amount:"8 oz",quantity:8,unit:"oz",aisle:"Pantry",original:"8 oz dried pasta"}],steps:["Boil 8 oz dried pasta in salted water until al dente, reserving half a cup of pasta water.","Warm 1/4 cup olive oil in a skillet, cook 1 lb chicken thighs with 1/2 yellow onion until browned, then fold in pasta and 1 bunch fresh cilantro."],sourceText:["Garlicky Chicken & Cilantro Pasta","Serves 4 | Prep 25 min | Cook 10 min","Ingredients:","- 1 lb boneless chicken thighs","- 1/2 yellow onion, diced","- 1/4 cup olive oil","- 1 bunch fresh cilantro","- 8 oz dried pasta","Directions:","1. Boil dried pasta until al dente.","2. Cook chicken and onion in olive oil, then toss with pasta and fresh cilantro."].join(`
`),normalizationStatus:"complete",normalizedAt:"2026-12-21T12:00:00.000Z",createdAt:"2026-12-12T12:00:00.000Z",updatedAt:"2026-12-21T12:00:00.000Z",cookingLayout:{activeMinutes:25,totalMinutes:35,servings:4,equipment:["Dutch Oven","Skillet"],tags:["Weeknight"],allergens:["gluten"],ingredientGroups:[{label:"Pasta & Skillet",items:[{name:"boneless chicken thighs",amount:"1 lb",quantity:1,unit:"lb",aisle:"Meat & Seafood"},{name:"yellow onion",amount:"1/2",quantity:.5,unit:"piece",prep:"diced",aisle:"Produce"},{name:"olive oil",amount:"1/4 cup",quantity:.25,unit:"cup",aisle:"Pantry"},{name:"fresh cilantro",amount:"1 bunch",quantity:1,unit:"bunch",aisle:"Produce"},{name:"dried pasta",amount:"8 oz",quantity:8,unit:"oz",aisle:"Pantry"}]}],stepPhases:[{title:"Boil & Toss",steps:[{leadIn:"Cook the pasta",segments:An("Boil {{8 oz}} dried pasta in salted water until *al dente*, reserving half a cup of pasta water.")},{leadIn:"Brown chicken & aromatics",segments:An("Warm {{1/4 cup}} olive oil in a skillet, cook {{1 lb}} boneless chicken thighs with {{1/2}} yellow onion until cooked through, then fold in pasta and {{1 bunch}} fresh cilantro.")}]}]}},cv(),{id:"recipe-legacy",familyId:$e,createdBy:dt.id,title:"Sheet Pan Roasted Sausage & Peppers",description:"An un-normalized legacy recipe ready to read, plan, and shop immediately.",protein:"Pork",servings:4,prepTime:15,cookTime:30,equipment:["Sheet Pan"],tags:["Leftovers"],ingredients:[{id:"l1",name:"italian sausage",amount:"1 lb",quantity:1,unit:"lb",aisle:"Meat & Seafood",original:"1 lb italian sausage"},{id:"l2",name:"bell pepper",amount:"2",quantity:2,unit:"piece",prep:"sliced",aisle:"Produce",original:"2 bell peppers, sliced"},{id:"l3",name:"olive oil",amount:"2 tbsp",quantity:2,unit:"tbsp",aisle:"Pantry",original:"2 tbsp olive oil"}],structuredIngredients:[{original:"1 lb italian sausage",name:"italian sausage",amount:1,unit:"lb",category:"Meat & Seafood"},{original:"2 bell peppers, sliced",name:"bell pepper",amount:2,unit:"piece",category:"Produce"},{original:"2 tbsp olive oil",name:"olive oil",amount:2,unit:"tbsp",category:"Pantry"}],steps:["Preheat the oven to 425°F and line a sheet pan.","Toss sliced bell peppers and Italian sausage with olive oil and roast 25 to 30 minutes until browned."],normalizationStatus:"idle",createdAt:"2026-12-01T12:00:00.000Z",updatedAt:"2026-12-01T12:00:00.000Z"}]}function ae(n){return structuredClone(n)}function uv(n,e){for(const t of n)t(ae(e))}function hv(){const n=new Map([[$e,av()]]),e=new Map([[$e,[ae(dt),ae(mc)]]]),t=new Map(lv().map(C=>[C.id,C])),r=new Map,i=new Map,s=new Map;function a(C){const N={};for(const V of t.values())V.familyId===C&&(N[V.id]=sy(V));return{lastSyncedAt:new Date().toISOString(),recipes:N}}const c=new Map([[$e,a($e)]]),u=new Map,h=new Map,f=new Map,p=new Map,g=new Map,y=new Map,P=new Map;function R(C,N,V,B){let F=C.get(N);return F||(F=new Set,C.set(N,F)),F.add(V),V(ae(B)),()=>{F==null||F.delete(V),F&&F.size===0&&C.delete(N)}}function A(C,N,V){const B=C.get(N);B&&uv(B,V)}const O=(C,N)=>`${C}::${N}`;return{subscribeHousehold(C,N){return R(u,C,N,n.get(C)??null)},async updateHouseholdSettings(C,N){const V=n.get(C);if(!V)throw new Error(`Household ${C} not found`);const B={...V,...N.name!==void 0?{name:N.name}:{},...N.dietaryExclusions!==void 0?{dietaryExclusions:[...N.dietaryExclusions]}:{},...N.aisleOrder!==void 0?{aisleOrder:[...N.aisleOrder]}:{},...N.pantryStaples!==void 0?{pantryStaples:[...N.pantryStaples]}:{},lastUpdated:new Date().toISOString()};n.set(C,B),A(u,C,B)},subscribeMembers(C,N){return R(h,C,N,e.get(C)??[])},async getIndexDoc(C){const N=c.get(C);return N?ae(N):null},subscribeIndexDoc(C,N){return R(f,C,N,c.get(C)??null)},async setIndexDoc(C,N){const V={lastSyncedAt:N.lastSyncedAt||new Date().toISOString(),recipes:ae(N.recipes)};c.set(C,V),A(f,C,V)},async upsertIndexEntry(C,N){const V=c.get(C)??{lastSyncedAt:new Date().toISOString(),recipes:{}},B={lastSyncedAt:new Date().toISOString(),recipes:{...V.recipes,[N.id]:ae(N)}};c.set(C,B),A(f,C,B)},async removeIndexEntry(C,N){const V=c.get(C);if(!V)return;const B={...V.recipes};delete B[N];const F={lastSyncedAt:new Date().toISOString(),recipes:B};c.set(C,F),A(f,C,F)},async syncIndexNow(C){const N=a(C);return c.set(C,N),A(f,C,N),{count:Object.keys(N.recipes).length,lastSyncedAt:N.lastSyncedAt}},async getRecipeDoc(C){const N=t.get(C);return N?ae(N):null},subscribeRecipe(C,N){return R(p,C,N,t.get(C)??null)},async saveRecipeDoc(C,N,V){var E;const B=new Date().toISOString(),F=t.get(C),T=(V==null?void 0:V.isCreate)??!F;let _;if(T)_={...ae(N),id:C,familyId:(V==null?void 0:V.familyId)??N.familyId??$e,createdBy:(V==null?void 0:V.createdBy)??N.createdBy??dt.id,title:((E=N.title)==null?void 0:E.trim())||"Untitled Recipe",createdAt:N.createdAt??B,updatedAt:B};else{if(!F)throw new Error(`Recipe ${C} not found`);const b=typeof F.sourceText=="string"&&F.sourceText.length>0?F.sourceText:N.sourceText;_={...ae(F),...ae(N),id:F.id,familyId:F.familyId,createdBy:F.createdBy,createdAt:F.createdAt,...b!==void 0?{sourceText:b}:{},updatedAt:B}}return t.set(C,_),A(p,C,_),ae(_)},async getRecipeData(C,N){const V=r.get(O(C,N));return V?ae(V):null},subscribeRecipeData(C,N,V){const B=O(C,N);return R(g,B,V,r.get(B)??null)},async saveRecipeData(C,N,V){const B=O(C,N),F=r.get(B),T=new Date().toISOString(),_={...F?ae(F):{id:N},...V.pinnedNote!==void 0?{pinnedNote:V.pinnedNote}:{},updatedAt:T};r.set(B,_),A(g,B,_)},async saveVerdict(C,N,V){const B=O(C,N),F=r.get(B),T={...F?ae(F):{id:N},reviews:ov(vm(F==null?void 0:F.reviews),{recipeId:N,userId:dt.id,userName:dt.displayName,verdict:V,now:new Date().toISOString()})};r.set(B,T),A(g,B,T)},subscribeWeeklyPlan(C,N,V){const B=O(C,N);return R(y,B,V,i.get(B)??null)},async updateWeeklyPlan(C,N,V){var E;const B=O(C,N),F=ae(((E=i.get(B))==null?void 0:E.meals)??[]),T=V(F);if(T===null)return F;const _={weekStartDate:N,updatedAt:new Date().toISOString(),meals:ae(T)};return i.set(B,_),A(y,B,_),ae(_.meals)},subscribeGroceryList(C,N,V){const B=O(C,N);return R(P,B,V,s.get(B)??null)},async saveGroceryList(C,N,V){const B=O(C,N),F={weekStartDate:N,updatedAt:new Date().toISOString(),itemsByKey:ae(V)};s.set(B,F),A(P,B,F)},async applyGroceryPatch(C,N,V,B){const F=O(C,N),T=s.get(F),_=ae((T==null?void 0:T.itemsByKey)??(B==null?void 0:B.itemsByKey)??{}),E=new Date().toISOString();let b=!1;if(V.set)for(const[v,I]of Object.entries(V.set))_[v]=ae(I),b=!0;if(V.fields)for(const v of V.fields){const I=_[v.key];if(!I)continue;const ge={...I};for(const[Qe,ti]of Object.entries(v.fields))ti===void 0?delete ge[Qe]:ge[Qe]=ae(ti);_[v.key]=ge,b=!0}if(V.remove)for(const v of V.remove)delete _[v],b=!0;if(T&&!b)return;const w={weekStartDate:N,updatedAt:E,itemsByKey:_};s.set(F,w),A(P,F,w)}}}const Un={},dv="/protected/meals";function Ed(n){const e=n.startsWith("/")?n:`/${n}`;return`${dv}${e}`}const fv=/^\d{4}-\d{2}-\d{2}$/;function da(n){return fv.test(n)}function Ge(n){if(Array.isArray(n))return n.map(e=>Ge(e));if(n!==null&&typeof n=="object"){const e={};for(const[t,r]of Object.entries(n))r!==void 0&&(e[t]=Ge(r));return e}return n}const pv=new Set(["id","familyId","createdBy","title","subtitle","description","servings","prepTime","cookTime","equipment","tags","dietary","protein","mealType","dishType","cuisine","difficulty","creationMethod","ingredients","structuredIngredients","ingredientGroups","steps","stepGroups","sourceUrl","sourceLabel","sourceText","sourceImage","finishedImage","images","thumbUrl","normalizationStatus","cookingLayout","createdAt","updatedAt"]),mv=new Set(["title","subtitle","description","servings","prepTime","cookTime","equipment","tags","dietary","protein","mealType","dishType","cuisine","difficulty","ingredients","structuredIngredients","ingredientGroups","steps","stepGroups","sourceUrl","sourceLabel","sourceText","sourceImage","finishedImage","images","thumbUrl","normalizationStatus","cookingLayout","updatedAt"]);function Id(n,e){const t={};for(const[r,i]of Object.entries(n))e.has(r)&&i!==void 0&&(t[r]=Ge(i));return t}function tn(n){return n instanceof Error?n:new Error(String(n))}let fa=null;function qv(n){fa=n}function Rm(){return fa!==null?fa:(Un==null?void 0:Un.PUBLIC_TEST_MODE)==="true"}const gv=(Un==null?void 0:Un.PUBLIC_TEST_MODE)==="true",Pm={apiKey:"",authDomain:void 0,projectId:void 0,storageBucket:void 0,messagingSenderId:void 0,appId:void 0};let Cm=!!Pm.apiKey;const _v=typeof window<"u"&&!gv&&Cm;let Dt=_v?af()[0]??ba(Pm):null,Gi=Dt?jf(Dt):null,pa=Dt?hm(Dt):null;const $v=new ct;function Hv(n){typeof window>"u"||Rm()||Dt||!(n!=null&&n.apiKey)||(Dt=af()[0]??ba(n),Gi=jf(Dt),pa=hm(Dt),Cm=!0)}function pe(){if(!pa)throw new Error("Firebase Firestore is not initialized in this environment");return pa}const qi="Couldn't save to your meal plan. Check your signal and try again.",yv=12e3,Ev=new Set(["unavailable","deadline-exceeded","cancelled","aborted"]);async function Iv(n,e,t,r,i=yv){if(!da(t))throw new Error(`Invalid week ID: ${t}`);const s=ye(n,"families",e,"weeklyPlans",t);let a=!1,c;const u=tv(n,async f=>{const p=await f.get(s);if(a)throw new Error(qi);const g=p.exists()?p.data().meals:void 0,y=Array.isArray(g)?g:[],P=r(y);if(P===null)return y;const R=P.map(A=>Ge({recipeId:A.recipeId,day:A.day??null,servingsMultiplier:A.servingsMultiplier,isCooked:A.isCooked,addedAt:A.addedAt}));return f.set(s,{weekStartDate:t,updatedAt:new Date().toISOString(),meals:R}),R}),h=new Promise((f,p)=>{c=setTimeout(()=>{a=!0,p(new Error(qi))},i)});try{return await Promise.race([u,h])}catch(f){const p=String((f==null?void 0:f.code)??"");throw Ev.has(p)?new Error(qi):f}finally{clearTimeout(c),u.catch(()=>{})}}const Tv={subscribeHousehold(n,e,t){const r=ye(pe(),"families",n);return en(r,i=>{if(!i.exists()){e(null);return}e({id:i.id,...i.data()})},i=>t==null?void 0:t(tn(i)))},async updateHouseholdSettings(n,e){const t=ye(pe(),"families",n),r={lastUpdated:new Date().toISOString()};e.name!==void 0&&(r.name=e.name),e.dietaryExclusions!==void 0&&(r.dietaryExclusions=[...e.dietaryExclusions]),e.aisleOrder!==void 0&&(r.aisleOrder=[...e.aisleOrder]),e.pantryStaples!==void 0&&(r.pantryStaples=[...e.pantryStaples]),await Tn(t,r)},subscribeMembers(n,e,t){const r=Wb(xb(pe(),"users"),Yb("familyId","==",n));return en(r,i=>{const s=i.docs.map(a=>{const c=a.data();return{id:a.id,email:typeof c.email=="string"?c.email:void 0,displayName:typeof c.displayName=="string"&&c.displayName||typeof c.email=="string"&&c.email||a.id,photoURL:typeof c.photoURL=="string"?c.photoURL:void 0,familyId:typeof c.familyId=="string"?c.familyId:null,role:typeof c.role=="string"?c.role:void 0,joinedAt:typeof c.joinedAt=="string"?c.joinedAt:void 0}});e(s)},i=>t==null?void 0:t(tn(i)))},async getIndexDoc(n){const e=ye(pe(),"families",n,"meta","recipeIndex"),t=await at(e);return t.exists()?t.data():null},subscribeIndexDoc(n,e,t){const r=ye(pe(),"families",n,"meta","recipeIndex");return en(r,i=>e(i.exists()?i.data():null),i=>t==null?void 0:t(tn(i)))},async setIndexDoc(n,e){const t=ye(pe(),"families",n,"meta","recipeIndex");await In(t,{lastSyncedAt:e.lastSyncedAt||new Date().toISOString(),recipes:Ge(e.recipes)})},async upsertIndexEntry(n,e){const t=ye(pe(),"families",n,"meta","recipeIndex"),r=new Date().toISOString(),i=Ge(e);if(!(await at(t)).exists()){await In(t,{lastSyncedAt:r,recipes:{[e.id]:i}});return}await Tn(t,new nt("recipes",e.id),i,"lastSyncedAt",r)},async removeIndexEntry(n,e){const t=ye(pe(),"families",n,"meta","recipeIndex");(await at(t)).exists()&&await Tn(t,new nt("recipes",e),ha(),"lastSyncedAt",new Date().toISOString())},async syncIndexNow(n){const e=await fetch(Ed("/api/sync-index"),{method:"POST",credentials:"include"});if(!e.ok){const t=await e.json().catch(()=>null);throw new Error((t==null?void 0:t.error)||`Failed to sync library index (${e.status})`)}return await e.json()},async getRecipeDoc(n){const e=ye(pe(),"recipes",n),t=await at(e);return t.exists()?{id:t.id,...t.data()}:null},subscribeRecipe(n,e,t){const r=ye(pe(),"recipes",n);return en(r,i=>{if(!i.exists()){e(null);return}e({id:i.id,...i.data()})},i=>t==null?void 0:t(tn(i)))},async saveRecipeDoc(n,e,t){var c,u,h;const r=ye(pe(),"recipes",n),i=new Date().toISOString();if(t!=null&&t.isCreate){const f=t.familyId??e.familyId,p=t.createdBy??e.createdBy??((c=Gi==null?void 0:Gi.currentUser)==null?void 0:c.uid);if(!f||!p)throw new Error("Creating a recipe requires familyId and createdBy");const g=Id({...e,id:n,familyId:f,createdBy:p,title:((u=e.title)==null?void 0:u.trim())||"Untitled Recipe",createdAt:e.createdAt??i,updatedAt:i},pv);return await In(r,g),g}const s=Id({...e,updatedAt:i},mv);if("sourceText"in s){const f=await at(r),p=f.exists()?(h=f.data())==null?void 0:h.sourceText:void 0;typeof p=="string"&&p.length>0&&delete s.sourceText}await Tn(r,s);const a=await at(r);return a.exists()?{id:a.id,...a.data()}:{id:n,...e,updatedAt:i}},async getRecipeData(n,e){const t=ye(pe(),"families",n,"recipeData",e),r=await at(t);return r.exists()?{id:r.id,...r.data()}:null},subscribeRecipeData(n,e,t,r){const i=ye(pe(),"families",n,"recipeData",e);return en(i,s=>{if(!s.exists()){t(null);return}t({id:s.id,...s.data()})},s=>r==null?void 0:r(tn(s)))},async saveRecipeData(n,e,t){const r=ye(pe(),"families",n,"recipeData",e),s={updatedAt:new Date().toISOString()};if(t.pinnedNote!==void 0&&(s.pinnedNote=t.pinnedNote),!(await at(r)).exists()){await In(r,{id:e,...s});return}await Tn(r,s)},async saveVerdict(n,e,t){const r=await fetch(Ed(`/api/recipes/${encodeURIComponent(e)}/verdict`),{method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify({verdict:t})});if(r.ok)return;const i=await r.json().catch(()=>null);throw new Error((i==null?void 0:i.error)||"Could not save your answer. Please try again.")},subscribeWeeklyPlan(n,e,t,r){const i=ye(pe(),"families",n,"weeklyPlans",e);return en(i,{includeMetadataChanges:!0},s=>s.exists()?t(s.data(),{confirmed:!0}):t(null,{confirmed:!s.metadata.fromCache}),s=>r==null?void 0:r(tn(s)))},async updateWeeklyPlan(n,e,t){if(typeof navigator<"u"&&navigator.onLine===!1)throw new Error(qi);return Iv(pe(),n,e,t)},subscribeGroceryList(n,e,t,r){const i=ye(pe(),"families",n,"groceryLists",e);return en(i,s=>t(s.exists()?s.data():null),s=>r==null?void 0:r(tn(s)))},async saveGroceryList(n,e,t){if(!da(e))throw new Error(`Invalid week ID: ${e}`);const r=ye(pe(),"families",n,"groceryLists",e);await In(r,{weekStartDate:e,updatedAt:new Date().toISOString(),itemsByKey:Ge(t)})},async applyGroceryPatch(n,e,t,r){var y;if(!da(e))throw new Error(`Invalid week ID: ${e}`);const i=ye(pe(),"families",n,"groceryLists",e),s=new Date().toISOString(),a=await at(i);if(!a.exists()){const P=r!=null&&r.itemsByKey?Ge(structuredClone(r.itemsByKey)):{};if(t.set)for(const[R,A]of Object.entries(t.set))P[R]=Ge(A);if(t.fields)for(const R of t.fields){const A=P[R.key];if(!A)continue;const O={...A};for(const[C,N]of Object.entries(R.fields))N===void 0?delete O[C]:O[C]=Ge(N);P[R.key]=O}if(t.remove)for(const R of t.remove)delete P[R];await In(i,{weekStartDate:e,updatedAt:s,itemsByKey:P});return}const c=(y=a.data())==null?void 0:y.itemsByKey,u=wv(c,t);if(u.length===0)return;const h=[];for(const[P,R]of u)h.push(P,R);h.push("weekStartDate",e,"updatedAt",s);const[f,p,...g]=h;await Tn(i,f,p,...g)}};function wv(n,e){const t=iy(n),r=new Set(e.remove??[]),i=[];if(e.set)for(const[s,a]of Object.entries(e.set))r.has(s)||i.push([new nt("itemsByKey",s),Ge(a)]);if(e.fields){for(const s of e.fields)if(!(r.has(s.key)||!(Object.prototype.hasOwnProperty.call(t,s.key)&&t[s.key]!=null)))for(const[c,u]of Object.entries(s.fields))i.push([new nt("itemsByKey",s.key,c),u===void 0?ha():Ge(u)])}if(e.remove)for(const s of e.remove)i.push([new nt("itemsByKey",s),ha()]);return i}let So=null;function zv(){return Rm()?(So||(So=hv()),So):Tv}export{bv as A,Rv as B,Pv as C,Mg as D,iy as E,ga as F,Av as G,ug as H,vv as I,Bg as J,da as K,Sv as L,qv as M,Hv as N,Gv as O,bd as P,Cv as Q,kv as R,$e as T,Vv as U,jv as V,Rm as a,dt as b,Gi as c,xv as d,Fv as e,Td as f,zv as g,$v as h,Lv as i,sy as j,Pg as k,Dv as l,Ed as m,vd as n,Uv as o,An as p,Be as q,_a as r,Mv as s,Fg as t,cg as u,Nv as v,Vg as w,Po as x,ma as y,Ov as z};
