const yr=[{id:"tsp",family:"volume",label:"tsp",base:4.92892,system:"us",promote:!0},{id:"tbsp",family:"volume",label:"tbsp",base:14.7868,system:"us",promote:!0},{id:"cup",family:"volume",label:"cup",base:236.588,system:"us",promote:!0,plural:"cups"},{id:"floz",family:"volume",label:"fl oz",base:29.5735,system:"us",promote:!1},{id:"pint",family:"volume",label:"pint",base:473.176,system:"us",promote:!1,plural:"pints"},{id:"quart",family:"volume",label:"quart",base:946.353,system:"us",promote:!1,plural:"quarts"},{id:"gallon",family:"volume",label:"gallon",base:3785.41,system:"us",promote:!1,plural:"gallons"},{id:"ml",family:"volume",label:"ml",base:1,system:"metric",promote:!0},{id:"l",family:"volume",label:"l",base:1e3,system:"metric",promote:!0},{id:"g",family:"weight",label:"g",base:1,system:"metric",promote:!0},{id:"kg",family:"weight",label:"kg",base:1e3,system:"metric",promote:!0},{id:"oz",family:"weight",label:"oz",base:28.3495,system:"us",promote:!0},{id:"lb",family:"weight",label:"lb",base:453.592,system:"us",promote:!0,plural:"lbs"},{id:"piece",family:"count",label:""},{id:"clove",family:"count",label:"clove",plural:"cloves"},{id:"bunch",family:"count",label:"bunch",plural:"bunches"},{id:"head",family:"count",label:"head",plural:"heads"},{id:"sprig",family:"count",label:"sprig",plural:"sprigs"},{id:"stalk",family:"count",label:"stalk",plural:"stalks"},{id:"slice",family:"count",label:"slice",plural:"slices"},{id:"can",family:"count",label:"can",plural:"cans"},{id:"package",family:"count",label:"package",plural:"packages"},{id:"stick",family:"count",label:"stick",plural:"sticks"},{id:"jar",family:"count",label:"jar",plural:"jars"},{id:"box",family:"count",label:"box",plural:"boxes"},{id:"carton",family:"count",label:"carton",plural:"cartons"},{id:"bag",family:"count",label:"bag",plural:"bags"},{id:"bottle",family:"count",label:"bottle",plural:"bottles"},{id:"container",family:"count",label:"container",plural:"containers"},{id:"tube",family:"count",label:"tube",plural:"tubes"},{id:"loaf",family:"count",label:"loaf",plural:"loaves"},{id:"ear",family:"count",label:"ear",plural:"ears"},{id:"fillet",family:"count",label:"fillet",plural:"fillets"},{id:"leaf",family:"count",label:"leaf",plural:"leaves"},{id:"pinch",family:"imprecise",label:"pinch",plural:"pinches"},{id:"dash",family:"imprecise",label:"dash",plural:"dashes"},{id:"drizzle",family:"imprecise",label:"drizzle"},{id:"sprinkle",family:"imprecise",label:"sprinkle"},{id:"handful",family:"imprecise",label:"handful"},{id:"grating",family:"imprecise",label:"grating"},{id:"spoonful",family:"imprecise",label:"spoonful"},{id:"to_taste",family:"imprecise",label:"to taste"},{id:"as_needed",family:"imprecise",label:"as needed"}],Ln=new Map(yr.map(n=>[n.id,n])),bo={teaspoon:"tsp",teaspoons:"tsp",tsps:"tsp",t:"tsp",tablespoon:"tbsp",tablespoons:"tbsp",tbsps:"tbsp",tbs:"tbsp",T:"tbsp",cups:"cup",c:"cup","fl oz":"floz","fluid ounce":"floz","fluid ounces":"floz",floz:"floz",pints:"pint",pt:"pint",quarts:"quart",qt:"quart",gallons:"gallon",gal:"gallon",milliliter:"ml",milliliters:"ml",millilitre:"ml",mls:"ml",liter:"l",liters:"l",litre:"l",litres:"l",gram:"g",grams:"g",gr:"g",kilogram:"kg",kilograms:"kg",kilo:"kg",ounce:"oz",ounces:"oz",pound:"lb",pounds:"lb",lbs:"lb",cloves:"clove",bunches:"bunch",heads:"head",sprigs:"sprig",stalks:"stalk",slices:"slice",cans:"can",packages:"package",packet:"package",packets:"package",pkg:"package",pack:"package",packs:"package",sticks:"stick",jars:"jar",boxes:"box",cartons:"carton",bags:"bag",bottles:"bottle",containers:"container",tubes:"tube",loaves:"loaf",ears:"ear",fillets:"fillet",filet:"fillet",filets:"fillet",leaves:"leaf",piece:"piece",pieces:"piece",whole:"piece",unit:"piece",units:"piece",count:"piece",item:"piece",items:"piece",each:"piece",small:"piece",medium:"piece",large:"piece","medium-large":"piece",pinches:"pinch",dashes:"dash",drizzles:"drizzle",sprinkles:"sprinkle",handfuls:"handful",gratings:"grating",spoonfuls:"spoonful","to taste":"to_taste","as needed":"as_needed","as desired":"as_needed"},tg=new Set([...Object.keys(bo),...yr.map(n=>n.id),...yr.map(n=>n.label),...yr.map(n=>n.plural??"")].flatMap(n=>n.toLowerCase().split(/[\s_]+/)).filter(Boolean));function ng(n,e){const t=Ln.get(String(n??""));return t?e!==void 0&&e>1&&t.plural?t.plural:t.label:""}function rg(n){const e=String(n||"").trim(),t=/^([^(]*)\(([^)]*)\)\s*$/.exec(e);if(!t)return{unit:e,note:null};const r=t[1].trim(),i=t[2].trim();return{unit:r,note:i||null}}function Fe(n){const{unit:e,note:t}=rg(String(n??"")),r=e.toLowerCase().replace(/\./g,"").trim();if(!r)return{id:null,family:null,label:"",note:t,original:e};const i=Ln.has(r)?r:bo[r]||bo[e]||null;if(!i)return{id:null,family:null,label:e,note:t,original:e};const s=Ln.get(i);return{id:i,family:s.family,label:s.label,note:t,original:e}}function ha(n,e,t){const r=Ln.get(e),i=Ln.get(t);return!r||!i||r.family!==i.family||r.base===void 0||i.base===void 0?null:n*r.base/i.base}function ig(n,e){const t=Ln.get(e);if(!t||t.base===void 0)return{amount:n,unit:e};const r=yr.filter(s=>s.family===t.family&&s.base!==void 0&&s.system===t.system&&s.promote).sort((s,a)=>a.base-s.base),i=n*t.base;for(const s of r){const a=i/s.base;if(a>=1)return{amount:a,unit:s.id}}return{amount:n,unit:e}}const sg=[[.125,"⅛"],[.25,"¼"],[1/3,"⅓"],[.375,"⅜"],[.5,"½"],[.625,"⅝"],[2/3,"⅔"],[.75,"¾"],[.875,"⅞"]];function md(n){if(!Number.isFinite(n))return"";const e=Math.floor(n),t=n-e;if(t<.001)return String(e);for(const[r,i]of sg)if(Math.abs(t-r)<.02)return e?`${e}${i}`:i;return String(Math.round(n*100)/100)}const og=["chopped","minced","diced","sliced","grated","shredded","crushed","cubed","halved","quartered","julienned","crumbled","torn","trimmed","peeled","rinsed","drained","patted dry","melted","softened","chilled","room temperature","cooled","warmed","thinly","finely","coarsely","roughly","lightly","well","freshly","fresh","plus more","divided","packed","optional","to taste","as needed","for serving","for garnish","for dusting","for greasing","cut into pieces","at room"],ag=["large","small","medium","extra large","jumbo","baby"],cg=["cloves","clove","sprigs","sprig","stalks","stalk","leaves","leaf","heads","head","bunches","bunch","slices","slice","pieces","piece"],lg=new RegExp(`\\b(${og.join("|")})\\b`,"gi"),ug=new RegExp(`\\b(${ag.join("|")})\\b`,"gi"),hg=new RegExp(`\\s+(${cg.join("|")})\\s*$`,"i"),dg=new Set(["molasses","hummus","asparagus","couscous","watercress","cress","swiss","bass","greens","grits","oats","chives"]);function rn(n){return n.length<=3||dg.has(n)||/(ss|us|is)$/.test(n)?n:/oes$/.test(n)?n.slice(0,-2):/ies$/.test(n)?n.slice(0,-3)+"y":/(ch|sh|x)es$/.test(n)?n.slice(0,-2):/s$/.test(n)?n.slice(0,-1):n}function vo(n){let e=String(n??"").toLowerCase();return e=e.replace(/\([^)]*\)/g," "),e=e.split(",")[0],e=e.replace(lg," ").replace(ug," "),e=e.replace(/[^a-z0-9 ]+/g," ").replace(/\s+/g," ").trim(),e=e.replace(hg,""),e=e.split(" ").filter(Boolean).map(rn).join(" ").trim(),e}const ji={"¼":.25,"½":.5,"¾":.75,"⅓":1/3,"⅔":2/3,"⅕":.2,"⅖":.4,"⅗":.6,"⅘":.8,"⅙":1/6,"⅚":5/6,"⅛":.125,"⅜":.375,"⅝":.625,"⅞":.875},So=Object.keys(ji).join(""),fg={one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,a:1,an:1},pg=/^(about|approx\.?|approximately|around|roughly|a?\s*scant|heaping|generous|a little more than a?|a little less than a?|slightly more than a?|up to)\s+/i;function mg(n){const e=new RegExp(`^(\\d+)(?:\\s*[-–—&]\\s*|\\s+and\\s+)(?:(\\d+)\\s*/\\s*(\\d+)|([${So}]))`,"i").exec(n);if(!e)return null;const t=e[4]?ji[e[4]]:Number(e[2])/Number(e[3]);return!(t>0&&t<1)||Number(e[1])<1?null:{value:Number(e[1])+t,rest:n.slice(e[0].length)}}function Gi(n){let e=n.replace(/[⁄∕]/g,"/").trim();const t=pg.exec(e),r=t?t[0].trim():void 0;t&&(e=e.slice(t[0].length).trim());const i=[new RegExp("^(\\d+)\\s*(\\d+)\\s*/\\s*(\\d+)"),new RegExp(`^(\\d+)\\s*([${So}])`),new RegExp("^(\\d+)\\s*/\\s*(\\d+)"),new RegExp(`^([${So}])`),new RegExp("^(\\d+\\.\\d+)"),new RegExp("^(\\d+)")];let s=null,a=e;const c=mg(e);c&&(s=c.value,a=c.rest);for(const[h,f]of i.entries()){if(c)break;const p=f.exec(e);if(p){h===0?s=Number(p[1])+Number(p[2])/Number(p[3]):h===1?s=Number(p[1])+ji[p[2]]:h===2?s=Number(p[1])/Number(p[2]):h===3?s=ji[p[1]]:s=Number(p[1]),a=e.slice(p[0].length);break}}if(s===null){const h=/^([A-Za-z]+)\b/.exec(e),f=h?fg[h[1].toLowerCase()]:void 0;if(f===void 0)return null;const p=e.slice(h[0].length).trim();if(!/^[(\d]/.test(p)&&!Fe(p.split(/\s+/)[0]).id)return null;s=f,a=p}if(!Number.isFinite(s)||s<0)return null;const u=/^\s*(?:-|–|—|to|or)\s*(?:\d+(?:\s+|\s*-\s*|\s+and\s+)\d+\s*\/\s*\d+|\d+\s*[¼½¾⅓⅔⅕⅖⅗⅘⅙⅚⅛⅜⅝⅞]|\d+\s*\/\s*\d+|\d+(?:\.\d+)?|[¼½¾⅓⅔⅕⅖⅗⅘⅙⅚⅛⅜⅝⅞])\s*/i.exec(a);if(u){const h=a.slice(u[0].length);/^(inch|inches|cm|mm)\b/i.test(h.trim())||(a=h)}return{value:s,rest:a,...r?{hedge:r}:{}}}const gd=new RegExp("^("+["(?:very\\s+)?(?:thinly|thickly|finely|coarsely|roughly|lightly|well|freshly)?\\s*(?:chopped|minced|diced|sliced|grated|shredded|crushed|cubed|halved|quartered|julienned|crumbled|torn|trimmed|peeled|rinsed|drained|seeded|cored|stemmed|pitted|zested|juiced|squeezed|softened|melted|chilled|cooled|warmed|toasted|beaten|whisked|sifted|packed|thawed|deveined|scrubbed|patted dry|cut into .*|sliced .*|chopped .*|cut in .*)","divided","optional","to taste","as needed","as desired","at room temperature","room temperature","plus more.*","plus extra.*","for (?:serving|garnish|dusting|greasing|brushing|drizzling|frying|topping|the pan|sprinkling).*","if (?:desired|needed|using).*","preferably .*","such as .*","or more.*","drained and rinsed","rinsed and drained","peeled and .*","stems? (?:removed|discarded).*","skin(?:-| )on","bone(?:-| )in","boneless","skinless"].join("|")+")$","i");function pi(n){const e=String(n??"").split(",").map(i=>i.trim());if(e.length<=1)return{name:e[0]??""};const t=[];for(;e.length>1;){const i=e[e.length-1];if(!gd.test(i))break;t.unshift(e.pop())}const r=e.join(", ").trim();return r?t.length?{name:r,prep:t.join(", ")}:{name:r}:{name:String(n??"").trim()}}function qi(n){const e=n.trim().split(/\s+/);for(const t of[2,1]){if(e.length<t)continue;const r=e.slice(0,t).join(" ").replace(/[,;:]+$/,"");if(t>1&&/[()]/.test(r))continue;const i=Fe(r);if(!i.id)continue;const s=/[,;:]$/.test(e[t-1]??"")?", ":"",a=gg.test(r)?e.join(" "):s+e.slice(t).join(" ");return{id:i.id,rest:a}}return null}const gg=/^(small|medium|large|extra[- ]large|jumbo|baby|medium-large)$/i,_g=/^(\d+(?:\.\d+)?(?:\s*-\s*|\s+to\s+|\s*–\s*)?(?:\d+(?:\.\d+)?)?\s*-?\s*(?:ounce|oz|pound|lb|gram|g|kg|ml|liter|litre|l|inch)\b\.?)\s*/i,yg=/^([A-Za-z]+)\s*\/\s*(\d+(?:\.\d+)?\s*[A-Za-z]+)\s+/,Eg=/^(a\s+)?(pinch|dash|handful|drizzle|sprinkle|grating|spoonful|few grinds)( of)?\b/i,Ig=/^(to taste|as needed|as desired|optional|to serve|for (?:serving|garnish|garnishing|dusting|greasing|brushing|drizzling|frying|topping|sprinkling|the pan))$/i,Tg=/^(to taste|as needed|as desired|optional|to serve|(?:plus|and) (?:more|extra)(?: to taste| as needed| if needed| for \w+)?|for (?:serving|garnish|garnishing|dusting|greasing|brushing|drizzling|frying|deep frying|topping|sprinkling|squeezing|the pan)(?:\s+and\s+\w+)*)\s+(?=\S)/i;function fl(n,e){const t=Tg.exec(n);if(!t)return{rest:n};const r=t[1].trim(),i=n.slice(t[0].length).trim(),s=Fe(r);return s.id?{rest:i,unit:s.id}:(e.push(r.toLowerCase()),{rest:i})}function wg(n){const e=Sg(n);if(!e)return{original:"",name:""};if(Ig.test(e))return{original:e,name:e};const t=[],r=[],i=fl(e,r);let s=i.rest;if(i.unit){s=ao(s,t,r);const{name:O,prep:C}=pi(s),N=[C,...r].filter(Boolean).join(", ");return{original:e,unit:i.unit,name:O,...N?{prep:N}:{},...t.length?{note:t.join("; ")}:{}}}const a=Eg.exec(s);if(a){const O=s.slice(a[0].length).trim(),C=Fe(a[2]),{name:N,prep:V}=pi(O.replace(/^of\s+/i,""));return{original:e,...C.id?{unit:C.id}:{},name:N||O,...V?{prep:V}:{}}}const c=Gi(s);if(!c){const{name:O,prep:C}=pi(ao(s,t,r)),N=[C,...r].filter(Boolean).join(", ");return{original:e,name:O,...N?{prep:N}:{},...t.length?{note:t.join("; ")}:{}}}c.hedge&&t.push(c.hedge),s=c.rest.trim(),s=pl(s,t,r);const u=yg.exec(s);u&&Fe(u[1]).id&&(t.push(u[2].trim()),s=`${u[1]} ${s.slice(u[0].length)}`.trim());const h=_g.exec(s);if(h){const O=s.slice(h[0].length).replace(/^\([^)]*\)\s*/,"");qi(O)&&(t.push(h[1].trim()),s=O.trim())}const f=qi(s);f&&(s=f.rest.trim());const p=Gi(s);p&&p.value===c.value&&p.rest.trim()&&(s=p.rest.trim()),s=pl(s,t,r),s=Pg(s,r);let g=c.value;if(f){const O=Ag(s,f.id);O&&(g=Math.round((g+O.amount)*1e3)/1e3,s=O.rest)}f&&(s=bg(s,g,f.id,t)),s=ao(s,t,r).replace(/^of\s+/i,"").trim();const y=fl(s,r);y.rest&&(s=y.rest);const{name:R,prep:P}=pi(s),b=[P,...r].filter(Boolean).join(", ");return{original:e,quantity:g,...f?{unit:f.id}:{},name:R,...b?{prep:b}:{},...t.length?{note:t.join("; ")}:{}}}function Ag(n,e){const t=/^\s*(?:\+|plus)\s+/i.exec(n);if(!t)return null;const r=Gi(n.slice(t[0].length));if(!r)return null;const i=qi(r.rest);if(!i)return null;const s=ha(r.value,i.id,e);return s===null?null:{amount:s,rest:i.rest.trim()}}function bg(n,e,t,r){const i=Gi(n);if(!i)return n;const s=qi(i.rest);if(!s||!s.rest.trim())return n;const a=Fe(t).family,c=Fe(s.id).family;if(!a||!c)return n;let u=a!==c;if(!u&&(a==="volume"||a==="weight")){const h=ha(i.value,s.id,t);h!==null&&e>0&&(u=Math.abs(h-e)/e<.12)}return u?(r.push(n.slice(0,n.length-s.rest.length).trim()),s.rest.trim()):n}const vg=/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g;function Sg(n){return String(n??"").replace(vg," ").replace(/\s+/g," ").trim()}function _d(n,e,t){const r=n.trim();r&&(gd.test(r)?t.push(r):e.push(r))}function pl(n,e,t){const r=/^\(([^)]*)\)\s*/.exec(n);return r?(_d(r[1],e,t),n.slice(r[0].length).trim()):n}const Rg=new RegExp("^("+["divided","drained","rinsed","softened","melted","trimmed","peeled","halved","quartered","crumbled","packed","seeded","cored","thawed","cut into \\d+ [a-z-]+","cut into [a-z-]+ (?:pieces|cubes|slices|wedges|strips)"].join("|")+")\\s+(?=\\S)","i");function Pg(n,e){const t=n.replace(/^\s*,\s*/,"");if(t===n)return n;const r=Rg.exec(t);return r?(e.push(r[1].trim().toLowerCase()),t.slice(r[0].length).trim()):t}function ao(n,e,t){return n.replace(/\(([^()]*(?:\([^()]*\)[^()]*)*)\)/g,(r,i)=>(_d(i,e,t)," ")).replace(/\s+/g," ").replace(/\s+([,.])/g,"$1").trim()}function da(n){const e=String(n??"").trim();if(!e)return{};const t=wg(`${e} ingredient`);return t.name.trim().toLowerCase()!=="ingredient"?{}:{...t.quantity!==void 0?{quantity:t.quantity}:{},...t.unit?{unit:t.unit}:{},...t.note?{note:t.note}:{}}}function Cg(n){return Array.isArray(n)?n.map(e=>{if(!e||typeof e!="object"||typeof e.quantity=="number"||e.unit||typeof e.amount!="string"||!e.amount.trim())return e;const t=da(e.amount);return t.quantity===void 0?e:{...e,...t,...e.note?{note:e.note}:{}}}):n}const yv={garlic:136,"ground black pepper":110.4,"all purpose flour":125,"olive oil":216,salt:292,water:237,carrot:110,"table salt":292,cilantro:16,pepper:110.4,parsley:60,onion:160,"ground cumin":96,"black pepper":110.4,"vanilla extract":208,"chicken broth":249,scallion:100,"garlic powder":155.2,"vegetable oil":218,"lemon juice":244,"dried oregano":48,"red pepper flake":84.8,"baking soda":220.8,sugar:200,"salted butter":227,"baking powder":220.8,"light brown sugar":220,"granulated sugar":200,basil:24,ginger:96,"smoked paprika":108.8,"dry white wine":235.2,tomato:242,thyme:38.4,honey:339,celery:101,"cane sugar":200,"soy sauce":255,"chili powder":128,"tomato paste":264,shallot:160,"cayenne pepper":84.8,paprika:108.8,rosemary:27.2,"dried thyme":68.8,cornstarch:128,"toasted sesame oil":218,"onion powder":110.4,butter:227,"chicken stock":240,"sour cream":230,"red bell pepper":92,"neutral oil":218,"powdered sugar":100,"low sodium chicken broth":240,"lime juice":242,"worcestershire sauce":275,"ground cinnamon":124.8,"dark brown sugar":220,dill:8.9,"flat leaf parsley":60,"canola oil":218,"feta cheese":150,"ground turmeric":150.4,corn:166,chives:48,"fennel seed":92.8,"sesame seed":144,"panko bread crumb":108,"cold water":237,"ground coriander":80,"white onion":160,"mozzarella cheese":86,leek:89,"dried basil":33.6,zucchini:124,"sweet paprika":108.8,cinnamon:124.8,"peanut oil":216,mayonnaise:220,"squeezed lemon juice":244,"low sodium soy sauce":255,"apple cider vinegar":239,"pure vanilla extract":208,buttermilk:245,"green bell pepper":149,"balsamic vinegar":255,"red pepper":92,"ground nutmeg":112,"butternut squash":140,"broccoli floret":71,"red wine vinegar":239,"brown sugar":220,ketchup:240,"maple syrup":315,"sesame oil":218,"long grain white rice":158,"high heat oil":218,"monterey jack cheese":132,"whole milk ricotta cheese":248,"half and half":242,raisin:165,"reduced sodium soy sauce":255,clove:104,"sugar snap pea":63,"semisweet chocolate chip":173,"dried rosemary":52.8,"beef broth":240,arugula:20,"cumin seed":96,"cotija cheese":120,"chicken broth or water":241,"hoisin sauce":256,"plain whole milk yogurt":245,"low sodium chicken stock":240,"corn kernel":164,"whole chicken broth":249,"tabasco sauce":225.6,"orzo pasta":64,allspice:96,"dried tarragon":28.8,pecan:109,"white chocolate chip":170,"sun dried tomato":54,"oil sun dried tomato":110,radish:116,"heavy cream or half and half":242,"or frozen corn kernel":165,"homemade roasted vegetable broth or store bought low sodium vegetable broth":221,"cracked black pepper":110.4,"ground ginger":83.2,"dried cranberry":160,"asian fish sauce":288,"israeli couscous":173,"frozen corn kernel":165,parmesan:100,blueberry:155,"ricotta cheese":248,couscous:173,cumin:96,kale:21,"pomegranate seed":174,oil:218,"grapeseed or other neutral oil":218,"hot sauce":230.4,"white sugar":200,"tamari or low sodium soy sauce":288,"reduced sodium chicken broth":240,"warm water":237,"red wine":235.2,"dry red wine":235.2,"shelled pistachio":123,"oat flour":104,"avocado oil":218,"shaoxing wine":232,"dark soy sauce":255,"oyster sauce":288,peanut:218,"white pepper":113.6,sriracha:312,"milk chocolate":168,"pearl couscous":173,"bread crumb":108,"snow pea":63,"clear vanilla extract":208,"canned tomato sauce":245,"demerara sugar":202,"chili flake":128,"simple ricotta or store bought ricotta":248,"ground allspice":96,pea:145,"whole milk or half and half":242,"vegetable broth":221,"strong brewed coffee":237,sake:232.8,"neutral vegetable oil":218,"dried parsley":25.6,"king arthur unbleached cake flour":137,"lawry s seasoned salt":292,"calabrian chily":128,"unbleached all purpose flour":125,nutmeg:112,"white wine":235.2,"fine grind bulgur":140,lettuce:72,"white chocolate":170,"beef stock":240,"barbecue sauce":279,"sun dried tomato in oil":110,"taco seasoning":136.8,"cold salted butter":227,"hot honey":339,"long grain rice":185,"chicken or vegetable stock":240,"pickled sushi ginger":200,turmeric:150.4,"cider vinegar":239,"green chili":139,"ice water":237,"rosemary or teaspoon dried":27.2,"white vinegar":238,"green pepper":149,ground:104,"yellow mustard":249,"or 1 teaspoon dried rosemary or dried rosemary":27.2,vodka:222.4,"avocado oil or vegan butter":218,"runny almond butter":250,"light soy sauce or shoyu":255,"light soy sauce":255,"light miso":275,"white sesame seed":144,"poppy seed":140.8,"runny honey":339,tamari:288,"microplaned carrot":110,"dried mint":25.6,"ground paprika":108.8,"parsley and mint":60,cardamom:92.8,"olive oil or unsalted butter":216,"beef broth or stock":240,"cooked long grain white rice":158,"unseasoned bread crumb":108,"jarred banana pepper ring":124,"mineral or filtered water":237,"ground cumin seed":96,cayenne:84.8,"beef or chicken broth":249,walnut:80,"sweetened condensed milk":306,"dried dill":49.6,"peanut butter":258,"lard or unsalted butter":205,"slivered almond":143,"snipped dill weed":8.9,"vegetable or chicken stock":240,"cooked sushi rice":205,"smooth peanut butter":258,"maple or agave syrup":315,"unbleached white flour":125,"canned or tomato":240,"beef or chicken stock or a combination of stock and water":240,"unrefined salt":292,"seafood stock or chicken broth":240,"sweet rice flour or all purpose flour":125,vermicelli:140,"store bought pesto":248,"neutral cooking oil":218,squash:140,"uncooked white rice":200,"sun dried tomato in olive oil":110,"yellow cornmeal":122,"white whole wheat flour or all purpose flour":125,"uncooked wild and brown rice blend":160,"raw pecan or walnut":109,vanilla:208,"cocoa powder":86,"light corn syrup":341,"fine cornmeal":157,"dry whole wheat miniature pasta":96,"low sodium chicken or vegetable stock":240,"light miso paste":275,"uncooked white or yellow stone ground grits":156,"mexican blend cheese or cheddar cheese":112,"butter or margarine":227,"leek or onion":89,"brown lentil":192,"spinach firmly":30,"cooked white or brown rice":186,"low fat cottage cheese or part skim ricotta cheese":248,"part skim mozzarella cheese":86,"prewashed white quinoa":170,"garlic hummus":246,"loosely basil":24,"cold butter":227,"or frozen and thawed corn":141,"cilantro or parsley":60,"filtered water":237,"dried thyme or oregano":68.8,"pecorino or parmesan cheese":100,macaroni:84,"white miso":275,"quick cooking grits":156,"unsalted chicken stock":240,"long grain brown rice or brown and wild rice blend":185,"jarred tomatillo salsa":240,"fenugreek seed":177.6,"dried marjoram":27.2,"dried dill weed":49.6,"italian parsley":60,"dill weed":8.9,"lime zest plus cup juice":242,"coconut oil":218,"cooked chicken breast":140,"reduced sodium chicken broth or water":240,"bouquet garni seasoning or dried oregano":48,"pineapple juice":250,"uncooked arborio rice":200,"cream of tartar":144,"short grain sushi rice":200,"granulated white sugar":200,"duck fat or light olive oil":216,"loosely kale":21,"saffron thread":33.6,"pitted date":147,"zest plus 6 tablespoon juice lemon zest plus lemon juice":244,"chinese light soy sauce":255,"chinese chives or scallion":48,"prepared yellow mustard":249,"cake flour":137,"pure maple syrup":315,"whole chicken broth or low sodium store bought chicken broth":249,"cheddar cheese or mexican cheese blend":112,"or teaspoon oregano or dried oregano":48,"or frozen pea":160,"slivered basil":24,"provolone cheese":132,"old fashioned grits":156,"canola or neutral oil":218,"chicken or veggie broth":249,"caraway seed":107.2,"uncooked pearled barley":200,"high quality apricot preserve or jam":320,"billion island dressing or store bought thousand island or russian dressing":250,"mild salsa":259,leave:38.4,"apricot jam":320,"sriracha sauce":312,"less sodium soy sauce":255,quinoa:170,"short grain rice":200,"beef broth or chicken broth":96,"evaporated milk":252,"mexican cheese blend":112,"apricot preserve":320,"ground cayenne pepper":84.8,unsalted:146,"agave syrup":220,"snipped italian parsley":60,"shelled english pea or frozen pea":145,"dry white wine or stock":235.2,"parsley leave and tender stem":60,cream:240,"milk chocolate chip":168,"sushi or glutinous rice":185,"palm sugar or light brown sugar":220,"buttermilk or natural yogurt":245,"collard greens":36,"matzo meal":115,"frozen corn":165,"toasted pumpkin seed":118,"dried rosemary or 1 tablespoon":52.8,"soy sauce or tamari":288,"curry powder":100.8,"chicken bouillon paste":96,"seagram s 7 american blended whiskey":336,"parsley or dill":60,"jalape o cilantro lime sauce":242,"low sodium chicken broth or water":240,"spanish smoked paprika":108.8,"chicken broth or stock":240,"thyme or 1 teaspoon dried":68.8,"sweet hungarian paprika":108.8,"toasted and ground caraway seed":107.2,"beef or chicken stock":240,"dried apricot":130,"summer savory":70.4,"safflower or grapeseed oil":218,"plus 2 teaspoon powdered sugar":100,"1 milk":244,"uncooked glutinous white rice":185,"dry quinoa":170,"pitted dried date":147,"hot chicken stock":240,"frozen shelled edamame":118,"black peppercorn":110.4,"dried bread crumb":108,"toasted pine nut":135,"spinach or regular spinach":30,"caramel sauce":328,"seasoned panko bread crumb":120,"colored sugar":200,"mexican blend cheese":112,"soy sauce blend":255,lard:205,"rubbed sage":32,"unsweetened almond milk or nonfat milk":262,"grapeseed or neutral oil":218,"zest plus 1 tablespoon juice from 1 lemon":244,"white or yellow miso":275,"ground fenugreek":177.6,"walnut or pecan":80,"italian seasoned bread crumb":120,"unsweetened applesauce":244,"fig preserve":320,"vegetable or canola oil":218,"sake or dry sherry":232.8,"cornstarch or all purpose flour":128,"chicken or ham broth":96,"garlic paste":136,"paprika or tsp ground cayenne pepper":108.8,"seasoned bread crumb":120,"parsley or cilantro":60,"pearled barley":200,"red miso":275,"bean sprout":104,"grind cornmeal":157,"cooked chickpea":164,"tomato puree":250,"chicken or vegetable broth":221,"raw pistachio":123,"flavor extract":208,"light lager":236,"sweet rice wine":235.4,"or more if needed warm water":237,"marsala wine":235.4,"dry white wine such as pinot grigio":235.2,"sherry wine":235.4};function fa(n){return!Number.isFinite(n)||n<=0?n:n<1?Math.round(n*8)/8:n<10?Math.round(n*4)/4:n<100?Math.round(n*2)/2:Math.round(n)}function Ev(n,e){if(typeof n.quantity!="number"||!Number.isFinite(n.quantity))return n;const t=fa(n.quantity*e);return{...n,quantity:t,amount:`${md(t)}${n.unit?` ${n.unit}`:""}`.trim()}}const kg=["Produce","Meat & Seafood","Dairy & Eggs","Bakery","Pantry","Frozen","Household","Other"],Ng={produce:"Produce",herb:"Produce",herbs:"Produce",vegetable:"Produce",vegetables:"Produce",fruit:"Produce",fruits:"Produce",garnish:"Produce",meat:"Meat & Seafood","meat & seafood":"Meat & Seafood",seafood:"Meat & Seafood","deli & prepared":"Meat & Seafood",protein:"Meat & Seafood",proteins:"Meat & Seafood",poultry:"Meat & Seafood",beef:"Meat & Seafood",pork:"Meat & Seafood",fish:"Meat & Seafood",dairy:"Dairy & Eggs","dairy & eggs":"Dairy & Eggs",cheese:"Dairy & Eggs",eggs:"Dairy & Eggs",bakery:"Bakery","bakery & bread":"Bakery",bread:"Bakery",frozen:"Frozen","frozen foods":"Frozen",pantry:"Pantry",spices:"Pantry",spice:"Pantry",seasoning:"Pantry",seasonings:"Pantry","baking & spices":"Pantry","pantry & condiments":"Pantry","canned & dry goods":"Pantry","breakfast & cereal":"Pantry",snacks:"Pantry",liquid:"Pantry",liquids:"Pantry",fat:"Pantry",fats:"Pantry",oil:"Pantry",oils:"Pantry",condiment:"Pantry",condiments:"Pantry",sauce:"Pantry",sauces:"Pantry",grain:"Pantry",grains:"Pantry",baking:"Pantry",canned:"Pantry",household:"Household","paper & household":"Household",cleaning:"Household","personal care":"Household",other:"Other","beer & wine":"Other",beverages:"Other",pet:"Other",baby:"Other","health & pharmacy":"Other"},Og=[[/\b(broth|stock|bouillon)\b/i,"Pantry"],[/\b(paper towels?|toilet paper|dish soap|laundry detergent|parchment paper|wax paper|aluminum foil|tin foil|plastic wrap|trash bags?|sponges?|napkins?|ziploc)\b/i,"Household"],[/\b(chicken|beef|pork|steak|bacon|sausage|turkey|lamb|shrimp|salmon|cod|fish|tuna|halibut|crab|lobster|scallops?|tofu)\b/i,"Meat & Seafood"],[/\b(milk|cream|butter|cheese|yogurt|yoghurt|eggs?|buttermilk|parmesan|mozzarella|cheddar|feta|ricotta)\b/i,"Dairy & Eggs"],[/\b(bread|tortillas?|buns?|rolls?|baguette|pita|naan|bagels?)\b/i,"Bakery"],[/\b(frozen|ice cream)\b/i,"Frozen"],[/\b(salt|black pepper|white pepper|peppercorns?|paprika|cumin|coriander|cinnamon|oregano|chili powder|turmeric|nutmeg|cayenne|garlic powder|onion powder|seasoning|spices?)\b/i,"Pantry"],[/\b(onions?|garlic|ginger|peppers?|tomato(?:es)?|potato(?:es)?|carrots?|celery|lemons?|limes?|cilantro|parsley|basil|thyme|spinach|lettuce|cabbage|broccoli|cauliflower|mushrooms?|avocados?|apples?|scallions?|shallots?|herbs?|corn|cucumbers?|zucchini|peas|arugula|kale)\b/i,"Produce"],[/\b(oil|vinegar|flour|sugar|rice|pasta|beans?|chickpeas?|lentils?|sauce|paste|honey|syrup|canned|powder|extract|water|broth|oats)\b/i,"Pantry"]];function Dg(n,e){const t=String(e??"").trim().toLowerCase();if(t){const i=Ng[t];if(i&&i!=="Other")return i}const r=String(n??"");for(const[i,s]of Og)if(i.test(r))return s;return"Other"}const Lg=["salt","kosher salt","table salt","sea salt","black pepper","olive oil","vegetable oil","canola oil","sesame oil","butter","garlic","garlic powder","onion","onion powder","all-purpose flour","sugar","brown sugar","baking powder","baking soda","soy sauce","white vinegar","apple cider vinegar","balsamic vinegar","rice vinegar","honey","dijon mustard","vanilla extract","cornstarch","dried oregano","paprika","smoked paprika","ground cumin","chili powder","red pepper flakes","cinnamon","bay leaf","water"],Vg=["organic"],Mg={salt:["kosher","sea","table","flaky","flake","maldon","fine","coarse","iodized","pink","himalayan","celtic","fleur de sel","finishing","pickling"],"kosher salt":["coarse","fine","diamond crystal","morton"],"sea salt":["flaky","flake","fine","coarse","maldon","fleur de sel","grey","gray"],"table salt":["iodized","fine","plain"],pepper:["black","cracked","ground","whole","coarse","fine","tellicherry","lampong"],"black pepper":["cracked","ground","whole","coarse","fine","tellicherry","lampong"],"olive oil":["extra virgin","extra light","virgin","pure","light","cold pressed","first cold pressed","unfiltered","refined","evoo","robust","mild","classic","regular"],"vegetable oil":["neutral","pure","light","refined"],"canola oil":["neutral","pure","light","refined","expeller pressed"],"sesame oil":["toasted","dark","light","roasted","pure","untoasted"],oil:["olive","extra virgin olive","vegetable","canola","neutral","cooking"],butter:["unsalted","salted","sweet cream","cultured","european","european style","irish","grass fed","whipped","stick","clarified"],garlic:["raw","whole"],"garlic powder":["granulated","fine"],onion:["yellow","white","brown","spanish"],flour:["all purpose","ap","unbleached all purpose","bleached all purpose","unbleached","bleached","plain","white"],"all purpose flour":["unbleached","bleached","enriched","sifted"],sugar:["granulated","white","cane","raw","superfine","caster","fine","regular","table"],"brown sugar":["light","dark","golden","soft"],"soy sauce":["low sodium","reduced sodium","less sodium","light","dark","regular","naturally brewed","gluten free"],"white vinegar":["distilled","plain","regular"],"apple cider vinegar":["raw","unfiltered"],"balsamic vinegar":["aged","regular","modena"],"rice vinegar":["unseasoned","seasoned","plain","white"],honey:["raw","wildflower","clover","local","pure","runny","liquid","clear","golden"],"dijon mustard":["smooth","creamy","whole grain","french"],"vanilla extract":["pure","natural","madagascar","mexican"],paprika:["sweet","hungarian","regular","ground"],"smoked paprika":["sweet","hot","spanish","ground"],"ground cumin":["toasted"],cumin:["ground","whole","toasted"],"chili powder":["mild","regular"],"red pepper flake":["crushed","dried","hot"],cinnamon:["ground","ceylon","saigon","cassia","sweet"],"bay leaf":["dried","whole","turkish","california"],water:["warm","cold","hot","cool","filtered","ice","boiling","lukewarm","tap","room temp","distilled"],potato:["russet","yukon gold","gold","white","idaho"]};function Ug(n,e){const t=[...Vg,...Mg[e]??[]].sort((i,s)=>s.length-i.length);let r=n.trim();for(;r.length>0;){let i=!1;for(const s of t){if(r===s)return!0;if(r.startsWith(`${s} `)){r=r.slice(s.length+1).trim(),i=!0;break}}if(!i)return!1}return!0}function Iv(n,e){const t=vo(n);if(!t)return!1;for(const r of e){const i=vo(r);if(i){if(t===i)return!0;if(t.endsWith(` ${i}`)){const s=t.slice(0,-(i.length+1));if(Ug(s,i))return!0}}}return!1}const xg="(?:almond|cashew|coconut|flax|hazelnut|hemp|macadamia|nut|oat|pea|pistachio|plant|plant based|rice|soy|soya|walnut)",ml="(?:turkey|chicken|beef|lamb|veal|duck|bison|salmon|tempeh|coconut|eggplant|mushroom|soy|tofu|halal|kosher)",Fg="(?:beyond|impossible|turkey|chicken|duck|salmon|tuna|shrimp|crab|fish|tempeh|coconut|eggplant|mushroom|soy|tofu|bean|black bean|lentil|chickpea|garden)",gl="(?: (?:and apple|apple|breast|italian|breakfast|smoked|hot|sweet|spicy|ground|maple|jalapeno|summer|link|andouille|style))*",_l="(?:bacon|sausage|ham|chorizo|pepperoni|salami|hot dog|kielbasa|bratwurst|brat|prosciutto|pastrami|jerky)",yl=`
  pork, bacon, ham, prosciutto, pancetta, guanciale, sausage, chorizo, salami, pepperoni, lard, lardon, carnitas,
  speck, soppressata, capicola, coppa, mortadella, nduja, andouille, kielbasa, bratwurst, brat, wurst, hot dog,
  frankfurter, spam, spare rib, sparerib, baby back rib, char siu, chicharron, crackling, tasso, fatback, jamon,
  banger, black pudding, gammon, linguica, longaniza, bologna, liverwurst`,pa=[{id:"dairy",label:"Dairy",foods:`
      milk, butter, cream, cheese, yogurt, yoghurt, buttermilk, ghee, whey, casein, caseinate, lactose, curd,
      creamer, half and half, halfandhalf, sour cream, creme, creme fraiche, crema, kefir, labneh, lebneh, skyr, quark,
      parmesan, parmigiano, reggiano, mozzarella, cheddar, feta, ricotta, mascarpone, gruyere, brie, camembert,
      gouda, edam, provolone, pecorino, romano, asiago, manchego, havarti, fontina, emmental, emmentaler,
      jarlsberg, swiss, burrata, stracciatella, halloumi, paneer, queso, cotija, oaxaca, monterey jack,
      pepper jack, colby, muenster, munster, gorgonzola, roquefort, stilton, limburger, taleggio, raclette,
      boursin, velveeta, neufchatel, cheesecake, custard, gelato, dulce de leche, alfredo, bechamel, mornay,
      hollandaise, ranch, tzatziki, white chocolate, milk chocolate, butterscotch, caramel, toffee, nutella, pesto, tiramisu, brioche, croissant,
      naan, shortbread, puff pastry`,lookalikes:[`${xg} (?:milk )?(?:milk|cream|yogurt|yoghurt|butter|cheese|creamer|ice cream|whipped cream|sour cream|cream cheese|condensed milk|half and half)`,"(?:peanut|sunflower|sunflower seed|seed|pecan|apple|cocoa|cacao|shea|pumpkin|cookie|sesame|tahini|pear|plum) butter","cream of (?:tartar|coconut|wheat|rice)","cream (?:soda|sherry|style)","butter (?:lettuce|bean)","butterhead","bread and butter pickle","swiss chard","romano bean","(?:bean|tofu) curd","creme de (?:menthe|cassis|cacao|violette)"],freeWords:"dairy, milk, non dairy, nondairy",absentIn:"vegan",aliases:"milk, lactose, casein, cow milk, milk protein"},{id:"gluten",label:"Gluten",foods:`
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
      textured vegetable protein, yuba, okara`,freeWords:"soy, soya",aliases:"soya, soybean"},{id:"pork",label:"Pork",foods:yl,lookalikes:[`${ml}${gl} ${_l}`,`${ml} spare rib`],freeWords:"pork",absentIn:"vegetarian"},{id:"red-meat",label:"Red Meat",foods:`${yl},
      beef, steak, brisket, chuck, sirloin, ribeye, rib eye, short rib, tenderloin, filet mignon, flank, tri tip,
      hanger, oxtail, ground round, hamburger, burger, meatball, meatloaf, pastrami, bresaola, gyro, jerky, lamb, mutton,
      venison, bison, buffalo, elk, veal, goat, suet, tallow`,lookalikes:[`${Fg}${gl} (?:${_l}|meatball|meatloaf|burger|tenderloin|gyro)`,"(?:cabbage|cauliflower|chicken|halibut|mushroom|portobello|salmon|swordfish|tofu|tuna|turkey) steak","(?:burger|hamburger|hot dog|slider|sausage) (?:bun|roll|seasoning|pickle)","steak (?:sauce|seasoning|rub|fry|fries)","buffalo (?:sauce|wing|chicken|cauliflower|mozzarella|hot sauce)","goat (?:cheese|milk|butter|gouda|yogurt)"],freeWords:"meat, red meat",absentIn:"vegetarian"},{id:"sesame",label:"Sesame",foods:"sesame, tahini, hummus, halva, halvah, gomasio, zaatar, za atar, dukkah, everything bagel, benne",freeWords:"sesame"}],Bg=new Set(["sesame"]);function $i(n){return(n??"").split(",").map(e=>e.trim().replace(/\s+/g," ")).filter(Boolean)}const Tv=pa.filter(n=>!Bg.has(n.id)).map(n=>({id:n.id,label:n.label,keywords:$i(n.foods)}));function Ro(n){return n.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")}function ct(n,e=""){return new RegExp(`\\b(?:${n.join("|")})\\b`,e)}function dt(n){return n.normalize("NFD").replace(/[\u0300-\u036f'’]/g,"").toLowerCase().replace(/[,;()[\]/+&]/g," , ").replace(/[^a-z0-9, ]+/g," ").split(/\s+/).filter(Boolean).map(rn).join(" ").replace(/\bgf\b/g,"gluten free")}const jg={vegan:ct(["vegan","plant based"]),vegetarian:ct(["vegan","plant based","vegetarian","veggie","meatless"])},Gg=ct(["if","optional","optionally","preferably","needed","regular"]);function qg(n){const e=$i(n.freeWords),t=e.map(r=>r.startsWith("non")?r:`${r} (?:free|less)`);return e.includes("egg")&&t.push("eggless"),{id:n.id,foods:ct($i(n.foods).map(r=>Ro(dt(r)))),lookalikes:n.lookalikes?ct(n.lookalikes,"g"):null,free:ct(t,"g"),ownName:ct([...n.label.toLowerCase().split(" ").map(rn),"creamer"]),plantBased:n.absentIn?jg[n.absentIn]:null}}const $g=new Map(pa.map(n=>[n.id,qg(n)])),Po=new Map;for(const n of pa){const e=[n.id,n.label,...$i(n.aliases)].map(dt);for(const t of new Set(e))Po.set(t,[...Po.get(t)??[],n.id])}function El(n){const e=dt(n).replace(/ (?:free|allergy|intolerance)$/,"").replace(/^(?:no|contain) /,"");return Po.get(e)??[]}function Hg(n,e){return(e.lookalikes?n.replace(e.lookalikes," "):n).replace(/\bhalf and half\b/g,"halfandhalf").split(/,| or | and | with | plus /).some(r=>{var s;const i=r.replace(e.free," ");return e.foods.test(i)?Gg.test(r)?!0:(s=e.plantBased)!=null&&s.test(r)?!1:i===r||e.ownName.test(i):!1})}const Il=/^no |\bfree$/,zg=2e4,mi=new Map;function Wg(n){const e=mi.get(n);if(e)return e;const t=dt(n),r=new Set;for(const i of $g.values())Hg(t,i)&&r.add(i.id);return mi.size>=zg&&mi.clear(),mi.set(n,r),r}function Kg(n){const e=vo(dt(n).replace(/,/g," "))||dt(n);if(!e)return()=>!1;const t=ct([Ro(e)]),r=ct([`${Ro(e)} free`],"g");return i=>t.test(dt(i).replace(r," "))}function wv(n,e,t,r=[]){if(t.length===0)return[];const i=[],s=new Set;for(const a of t){const c=a.trim(),u=c.toLowerCase();if(!c||s.has(u))continue;const h=El(c);let f;if(h.length>0){const p=P=>{const b=Wg(P);return h.some(O=>b.has(O))},g=P=>El(P).some(b=>h.includes(b)),y=P=>Il.test(dt(P))&&g(P),R=e.some(y)?[]:e;f=n.some(p)||r.some(P=>!Il.test(dt(P))&&g(P))||R.some(P=>p(P)||g(P))}else{const p=Kg(c);f=n.some(p)||e.some(p)||r.some(g=>g.trim().toLowerCase()===u)}f&&(s.add(u),i.push(c))}return i}function Av(n){return n.some(e=>e.trim().length>0)}const yd=["Chicken","Beef","Pork","Seafood","Fish","Vegetarian","Vegan","Other"],Co=new Map(yd.map((n,e)=>[n.toLowerCase(),e])),Yg=100;function Ed(n){if(typeof n!="string")return null;const e=n.trim();if(!e)return null;const t=e.toLowerCase(),r=Co.get(t);return r!==void 0?yd[r]:e.slice(0,Yg)}function bv(n,e){const t=typeof n=="string"?n.trim().toLowerCase():"",r=e.trim().toLowerCase();return!t||!r?!1:t===r||t.includes(r)}function vv(n){const e=new Map;for(const t of n){const r=Ed(t);if(!r)continue;const i=r.toLowerCase();e.has(i)||e.set(i,r)}return[...e.values()].sort((t,r)=>{const i=Co.get(t.toLowerCase()),s=Co.get(r.toLowerCase());return i!==void 0&&s!==void 0?i-s:i!==void 0?-1:s!==void 0?1:t.localeCompare(r)})}var Qg={};/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */var Tl;(function(n){n.OUTCOME_UNSPECIFIED="OUTCOME_UNSPECIFIED",n.OUTCOME_OK="OUTCOME_OK",n.OUTCOME_FAILED="OUTCOME_FAILED",n.OUTCOME_DEADLINE_EXCEEDED="OUTCOME_DEADLINE_EXCEEDED"})(Tl||(Tl={}));var wl;(function(n){n.LANGUAGE_UNSPECIFIED="LANGUAGE_UNSPECIFIED",n.PYTHON="PYTHON"})(wl||(wl={}));var Al;(function(n){n.SCHEDULING_UNSPECIFIED="SCHEDULING_UNSPECIFIED",n.SILENT="SILENT",n.WHEN_IDLE="WHEN_IDLE",n.INTERRUPT="INTERRUPT"})(Al||(Al={}));var J;(function(n){n.TYPE_UNSPECIFIED="TYPE_UNSPECIFIED",n.STRING="STRING",n.NUMBER="NUMBER",n.INTEGER="INTEGER",n.BOOLEAN="BOOLEAN",n.ARRAY="ARRAY",n.OBJECT="OBJECT",n.NULL="NULL"})(J||(J={}));var bl;(function(n){n.MODE_UNSPECIFIED="MODE_UNSPECIFIED",n.MODE_DYNAMIC="MODE_DYNAMIC"})(bl||(bl={}));var vl;(function(n){n.API_SPEC_UNSPECIFIED="API_SPEC_UNSPECIFIED",n.SIMPLE_SEARCH="SIMPLE_SEARCH",n.ELASTIC_SEARCH="ELASTIC_SEARCH"})(vl||(vl={}));var Sl;(function(n){n.AUTH_TYPE_UNSPECIFIED="AUTH_TYPE_UNSPECIFIED",n.NO_AUTH="NO_AUTH",n.API_KEY_AUTH="API_KEY_AUTH",n.HTTP_BASIC_AUTH="HTTP_BASIC_AUTH",n.GOOGLE_SERVICE_ACCOUNT_AUTH="GOOGLE_SERVICE_ACCOUNT_AUTH",n.OAUTH="OAUTH",n.OIDC_AUTH="OIDC_AUTH"})(Sl||(Sl={}));var Rl;(function(n){n.HTTP_IN_UNSPECIFIED="HTTP_IN_UNSPECIFIED",n.HTTP_IN_QUERY="HTTP_IN_QUERY",n.HTTP_IN_HEADER="HTTP_IN_HEADER",n.HTTP_IN_PATH="HTTP_IN_PATH",n.HTTP_IN_BODY="HTTP_IN_BODY",n.HTTP_IN_COOKIE="HTTP_IN_COOKIE"})(Rl||(Rl={}));var Pl;(function(n){n.PHISH_BLOCK_THRESHOLD_UNSPECIFIED="PHISH_BLOCK_THRESHOLD_UNSPECIFIED",n.BLOCK_LOW_AND_ABOVE="BLOCK_LOW_AND_ABOVE",n.BLOCK_MEDIUM_AND_ABOVE="BLOCK_MEDIUM_AND_ABOVE",n.BLOCK_HIGH_AND_ABOVE="BLOCK_HIGH_AND_ABOVE",n.BLOCK_HIGHER_AND_ABOVE="BLOCK_HIGHER_AND_ABOVE",n.BLOCK_VERY_HIGH_AND_ABOVE="BLOCK_VERY_HIGH_AND_ABOVE",n.BLOCK_ONLY_EXTREMELY_HIGH="BLOCK_ONLY_EXTREMELY_HIGH"})(Pl||(Pl={}));var Cl;(function(n){n.THINKING_LEVEL_UNSPECIFIED="THINKING_LEVEL_UNSPECIFIED",n.LOW="LOW",n.MEDIUM="MEDIUM",n.HIGH="HIGH",n.MINIMAL="MINIMAL"})(Cl||(Cl={}));var kl;(function(n){n.HARM_CATEGORY_UNSPECIFIED="HARM_CATEGORY_UNSPECIFIED",n.HARM_CATEGORY_HARASSMENT="HARM_CATEGORY_HARASSMENT",n.HARM_CATEGORY_HATE_SPEECH="HARM_CATEGORY_HATE_SPEECH",n.HARM_CATEGORY_SEXUALLY_EXPLICIT="HARM_CATEGORY_SEXUALLY_EXPLICIT",n.HARM_CATEGORY_DANGEROUS_CONTENT="HARM_CATEGORY_DANGEROUS_CONTENT",n.HARM_CATEGORY_CIVIC_INTEGRITY="HARM_CATEGORY_CIVIC_INTEGRITY",n.HARM_CATEGORY_IMAGE_HATE="HARM_CATEGORY_IMAGE_HATE",n.HARM_CATEGORY_IMAGE_DANGEROUS_CONTENT="HARM_CATEGORY_IMAGE_DANGEROUS_CONTENT",n.HARM_CATEGORY_IMAGE_HARASSMENT="HARM_CATEGORY_IMAGE_HARASSMENT",n.HARM_CATEGORY_IMAGE_SEXUALLY_EXPLICIT="HARM_CATEGORY_IMAGE_SEXUALLY_EXPLICIT",n.HARM_CATEGORY_JAILBREAK="HARM_CATEGORY_JAILBREAK"})(kl||(kl={}));var Nl;(function(n){n.HARM_BLOCK_METHOD_UNSPECIFIED="HARM_BLOCK_METHOD_UNSPECIFIED",n.SEVERITY="SEVERITY",n.PROBABILITY="PROBABILITY"})(Nl||(Nl={}));var Ol;(function(n){n.HARM_BLOCK_THRESHOLD_UNSPECIFIED="HARM_BLOCK_THRESHOLD_UNSPECIFIED",n.BLOCK_LOW_AND_ABOVE="BLOCK_LOW_AND_ABOVE",n.BLOCK_MEDIUM_AND_ABOVE="BLOCK_MEDIUM_AND_ABOVE",n.BLOCK_ONLY_HIGH="BLOCK_ONLY_HIGH",n.BLOCK_NONE="BLOCK_NONE",n.OFF="OFF"})(Ol||(Ol={}));var Dl;(function(n){n.FINISH_REASON_UNSPECIFIED="FINISH_REASON_UNSPECIFIED",n.STOP="STOP",n.MAX_TOKENS="MAX_TOKENS",n.SAFETY="SAFETY",n.RECITATION="RECITATION",n.LANGUAGE="LANGUAGE",n.OTHER="OTHER",n.BLOCKLIST="BLOCKLIST",n.PROHIBITED_CONTENT="PROHIBITED_CONTENT",n.SPII="SPII",n.MALFORMED_FUNCTION_CALL="MALFORMED_FUNCTION_CALL",n.IMAGE_SAFETY="IMAGE_SAFETY",n.UNEXPECTED_TOOL_CALL="UNEXPECTED_TOOL_CALL",n.IMAGE_PROHIBITED_CONTENT="IMAGE_PROHIBITED_CONTENT",n.NO_IMAGE="NO_IMAGE",n.IMAGE_RECITATION="IMAGE_RECITATION",n.IMAGE_OTHER="IMAGE_OTHER"})(Dl||(Dl={}));var Ll;(function(n){n.HARM_PROBABILITY_UNSPECIFIED="HARM_PROBABILITY_UNSPECIFIED",n.NEGLIGIBLE="NEGLIGIBLE",n.LOW="LOW",n.MEDIUM="MEDIUM",n.HIGH="HIGH"})(Ll||(Ll={}));var Vl;(function(n){n.HARM_SEVERITY_UNSPECIFIED="HARM_SEVERITY_UNSPECIFIED",n.HARM_SEVERITY_NEGLIGIBLE="HARM_SEVERITY_NEGLIGIBLE",n.HARM_SEVERITY_LOW="HARM_SEVERITY_LOW",n.HARM_SEVERITY_MEDIUM="HARM_SEVERITY_MEDIUM",n.HARM_SEVERITY_HIGH="HARM_SEVERITY_HIGH"})(Vl||(Vl={}));var Ml;(function(n){n.URL_RETRIEVAL_STATUS_UNSPECIFIED="URL_RETRIEVAL_STATUS_UNSPECIFIED",n.URL_RETRIEVAL_STATUS_SUCCESS="URL_RETRIEVAL_STATUS_SUCCESS",n.URL_RETRIEVAL_STATUS_ERROR="URL_RETRIEVAL_STATUS_ERROR",n.URL_RETRIEVAL_STATUS_PAYWALL="URL_RETRIEVAL_STATUS_PAYWALL",n.URL_RETRIEVAL_STATUS_UNSAFE="URL_RETRIEVAL_STATUS_UNSAFE"})(Ml||(Ml={}));var Ul;(function(n){n.BLOCKED_REASON_UNSPECIFIED="BLOCKED_REASON_UNSPECIFIED",n.SAFETY="SAFETY",n.OTHER="OTHER",n.BLOCKLIST="BLOCKLIST",n.PROHIBITED_CONTENT="PROHIBITED_CONTENT",n.IMAGE_SAFETY="IMAGE_SAFETY",n.MODEL_ARMOR="MODEL_ARMOR",n.JAILBREAK="JAILBREAK"})(Ul||(Ul={}));var xl;(function(n){n.TRAFFIC_TYPE_UNSPECIFIED="TRAFFIC_TYPE_UNSPECIFIED",n.ON_DEMAND="ON_DEMAND",n.PROVISIONED_THROUGHPUT="PROVISIONED_THROUGHPUT"})(xl||(xl={}));var Fl;(function(n){n.MODALITY_UNSPECIFIED="MODALITY_UNSPECIFIED",n.TEXT="TEXT",n.IMAGE="IMAGE",n.AUDIO="AUDIO"})(Fl||(Fl={}));var Bl;(function(n){n.MEDIA_RESOLUTION_UNSPECIFIED="MEDIA_RESOLUTION_UNSPECIFIED",n.MEDIA_RESOLUTION_LOW="MEDIA_RESOLUTION_LOW",n.MEDIA_RESOLUTION_MEDIUM="MEDIA_RESOLUTION_MEDIUM",n.MEDIA_RESOLUTION_HIGH="MEDIA_RESOLUTION_HIGH"})(Bl||(Bl={}));var jl;(function(n){n.TUNING_MODE_UNSPECIFIED="TUNING_MODE_UNSPECIFIED",n.TUNING_MODE_FULL="TUNING_MODE_FULL",n.TUNING_MODE_PEFT_ADAPTER="TUNING_MODE_PEFT_ADAPTER"})(jl||(jl={}));var Gl;(function(n){n.ADAPTER_SIZE_UNSPECIFIED="ADAPTER_SIZE_UNSPECIFIED",n.ADAPTER_SIZE_ONE="ADAPTER_SIZE_ONE",n.ADAPTER_SIZE_TWO="ADAPTER_SIZE_TWO",n.ADAPTER_SIZE_FOUR="ADAPTER_SIZE_FOUR",n.ADAPTER_SIZE_EIGHT="ADAPTER_SIZE_EIGHT",n.ADAPTER_SIZE_SIXTEEN="ADAPTER_SIZE_SIXTEEN",n.ADAPTER_SIZE_THIRTY_TWO="ADAPTER_SIZE_THIRTY_TWO"})(Gl||(Gl={}));var ql;(function(n){n.JOB_STATE_UNSPECIFIED="JOB_STATE_UNSPECIFIED",n.JOB_STATE_QUEUED="JOB_STATE_QUEUED",n.JOB_STATE_PENDING="JOB_STATE_PENDING",n.JOB_STATE_RUNNING="JOB_STATE_RUNNING",n.JOB_STATE_SUCCEEDED="JOB_STATE_SUCCEEDED",n.JOB_STATE_FAILED="JOB_STATE_FAILED",n.JOB_STATE_CANCELLING="JOB_STATE_CANCELLING",n.JOB_STATE_CANCELLED="JOB_STATE_CANCELLED",n.JOB_STATE_PAUSED="JOB_STATE_PAUSED",n.JOB_STATE_EXPIRED="JOB_STATE_EXPIRED",n.JOB_STATE_UPDATING="JOB_STATE_UPDATING",n.JOB_STATE_PARTIALLY_SUCCEEDED="JOB_STATE_PARTIALLY_SUCCEEDED"})(ql||(ql={}));var $l;(function(n){n.TUNING_TASK_UNSPECIFIED="TUNING_TASK_UNSPECIFIED",n.TUNING_TASK_I2V="TUNING_TASK_I2V",n.TUNING_TASK_T2V="TUNING_TASK_T2V",n.TUNING_TASK_R2V="TUNING_TASK_R2V"})($l||($l={}));var Hl;(function(n){n.MEDIA_RESOLUTION_UNSPECIFIED="MEDIA_RESOLUTION_UNSPECIFIED",n.MEDIA_RESOLUTION_LOW="MEDIA_RESOLUTION_LOW",n.MEDIA_RESOLUTION_MEDIUM="MEDIA_RESOLUTION_MEDIUM",n.MEDIA_RESOLUTION_HIGH="MEDIA_RESOLUTION_HIGH",n.MEDIA_RESOLUTION_ULTRA_HIGH="MEDIA_RESOLUTION_ULTRA_HIGH"})(Hl||(Hl={}));var zl;(function(n){n.FEATURE_SELECTION_PREFERENCE_UNSPECIFIED="FEATURE_SELECTION_PREFERENCE_UNSPECIFIED",n.PRIORITIZE_QUALITY="PRIORITIZE_QUALITY",n.BALANCED="BALANCED",n.PRIORITIZE_COST="PRIORITIZE_COST"})(zl||(zl={}));var Wl;(function(n){n.UNSPECIFIED="UNSPECIFIED",n.BLOCKING="BLOCKING",n.NON_BLOCKING="NON_BLOCKING"})(Wl||(Wl={}));var Kl;(function(n){n.MODE_UNSPECIFIED="MODE_UNSPECIFIED",n.MODE_DYNAMIC="MODE_DYNAMIC"})(Kl||(Kl={}));var Yl;(function(n){n.ENVIRONMENT_UNSPECIFIED="ENVIRONMENT_UNSPECIFIED",n.ENVIRONMENT_BROWSER="ENVIRONMENT_BROWSER"})(Yl||(Yl={}));var Ql;(function(n){n.MODE_UNSPECIFIED="MODE_UNSPECIFIED",n.AUTO="AUTO",n.ANY="ANY",n.NONE="NONE",n.VALIDATED="VALIDATED"})(Ql||(Ql={}));var Jl;(function(n){n.BLOCK_LOW_AND_ABOVE="BLOCK_LOW_AND_ABOVE",n.BLOCK_MEDIUM_AND_ABOVE="BLOCK_MEDIUM_AND_ABOVE",n.BLOCK_ONLY_HIGH="BLOCK_ONLY_HIGH",n.BLOCK_NONE="BLOCK_NONE"})(Jl||(Jl={}));var Xl;(function(n){n.DONT_ALLOW="DONT_ALLOW",n.ALLOW_ADULT="ALLOW_ADULT",n.ALLOW_ALL="ALLOW_ALL"})(Xl||(Xl={}));var Zl;(function(n){n.auto="auto",n.en="en",n.ja="ja",n.ko="ko",n.hi="hi",n.zh="zh",n.pt="pt",n.es="es"})(Zl||(Zl={}));var eu;(function(n){n.MASK_MODE_DEFAULT="MASK_MODE_DEFAULT",n.MASK_MODE_USER_PROVIDED="MASK_MODE_USER_PROVIDED",n.MASK_MODE_BACKGROUND="MASK_MODE_BACKGROUND",n.MASK_MODE_FOREGROUND="MASK_MODE_FOREGROUND",n.MASK_MODE_SEMANTIC="MASK_MODE_SEMANTIC"})(eu||(eu={}));var tu;(function(n){n.CONTROL_TYPE_DEFAULT="CONTROL_TYPE_DEFAULT",n.CONTROL_TYPE_CANNY="CONTROL_TYPE_CANNY",n.CONTROL_TYPE_SCRIBBLE="CONTROL_TYPE_SCRIBBLE",n.CONTROL_TYPE_FACE_MESH="CONTROL_TYPE_FACE_MESH"})(tu||(tu={}));var nu;(function(n){n.SUBJECT_TYPE_DEFAULT="SUBJECT_TYPE_DEFAULT",n.SUBJECT_TYPE_PERSON="SUBJECT_TYPE_PERSON",n.SUBJECT_TYPE_ANIMAL="SUBJECT_TYPE_ANIMAL",n.SUBJECT_TYPE_PRODUCT="SUBJECT_TYPE_PRODUCT"})(nu||(nu={}));var ru;(function(n){n.EDIT_MODE_DEFAULT="EDIT_MODE_DEFAULT",n.EDIT_MODE_INPAINT_REMOVAL="EDIT_MODE_INPAINT_REMOVAL",n.EDIT_MODE_INPAINT_INSERTION="EDIT_MODE_INPAINT_INSERTION",n.EDIT_MODE_OUTPAINT="EDIT_MODE_OUTPAINT",n.EDIT_MODE_CONTROLLED_EDITING="EDIT_MODE_CONTROLLED_EDITING",n.EDIT_MODE_STYLE="EDIT_MODE_STYLE",n.EDIT_MODE_BGSWAP="EDIT_MODE_BGSWAP",n.EDIT_MODE_PRODUCT_IMAGE="EDIT_MODE_PRODUCT_IMAGE"})(ru||(ru={}));var iu;(function(n){n.FOREGROUND="FOREGROUND",n.BACKGROUND="BACKGROUND",n.PROMPT="PROMPT",n.SEMANTIC="SEMANTIC",n.INTERACTIVE="INTERACTIVE"})(iu||(iu={}));var su;(function(n){n.ASSET="ASSET",n.STYLE="STYLE"})(su||(su={}));var ou;(function(n){n.INSERT="INSERT",n.REMOVE="REMOVE",n.REMOVE_STATIC="REMOVE_STATIC",n.OUTPAINT="OUTPAINT"})(ou||(ou={}));var au;(function(n){n.OPTIMIZED="OPTIMIZED",n.LOSSLESS="LOSSLESS"})(au||(au={}));var cu;(function(n){n.SUPERVISED_FINE_TUNING="SUPERVISED_FINE_TUNING",n.PREFERENCE_TUNING="PREFERENCE_TUNING"})(cu||(cu={}));var lu;(function(n){n.STATE_UNSPECIFIED="STATE_UNSPECIFIED",n.STATE_PENDING="STATE_PENDING",n.STATE_ACTIVE="STATE_ACTIVE",n.STATE_FAILED="STATE_FAILED"})(lu||(lu={}));var uu;(function(n){n.STATE_UNSPECIFIED="STATE_UNSPECIFIED",n.PROCESSING="PROCESSING",n.ACTIVE="ACTIVE",n.FAILED="FAILED"})(uu||(uu={}));var hu;(function(n){n.SOURCE_UNSPECIFIED="SOURCE_UNSPECIFIED",n.UPLOADED="UPLOADED",n.GENERATED="GENERATED"})(hu||(hu={}));var du;(function(n){n.TURN_COMPLETE_REASON_UNSPECIFIED="TURN_COMPLETE_REASON_UNSPECIFIED",n.MALFORMED_FUNCTION_CALL="MALFORMED_FUNCTION_CALL",n.RESPONSE_REJECTED="RESPONSE_REJECTED",n.NEED_MORE_INPUT="NEED_MORE_INPUT"})(du||(du={}));var fu;(function(n){n.MODALITY_UNSPECIFIED="MODALITY_UNSPECIFIED",n.TEXT="TEXT",n.IMAGE="IMAGE",n.VIDEO="VIDEO",n.AUDIO="AUDIO",n.DOCUMENT="DOCUMENT"})(fu||(fu={}));var pu;(function(n){n.VAD_SIGNAL_TYPE_UNSPECIFIED="VAD_SIGNAL_TYPE_UNSPECIFIED",n.VAD_SIGNAL_TYPE_SOS="VAD_SIGNAL_TYPE_SOS",n.VAD_SIGNAL_TYPE_EOS="VAD_SIGNAL_TYPE_EOS"})(pu||(pu={}));var mu;(function(n){n.START_SENSITIVITY_UNSPECIFIED="START_SENSITIVITY_UNSPECIFIED",n.START_SENSITIVITY_HIGH="START_SENSITIVITY_HIGH",n.START_SENSITIVITY_LOW="START_SENSITIVITY_LOW"})(mu||(mu={}));var gu;(function(n){n.END_SENSITIVITY_UNSPECIFIED="END_SENSITIVITY_UNSPECIFIED",n.END_SENSITIVITY_HIGH="END_SENSITIVITY_HIGH",n.END_SENSITIVITY_LOW="END_SENSITIVITY_LOW"})(gu||(gu={}));var _u;(function(n){n.ACTIVITY_HANDLING_UNSPECIFIED="ACTIVITY_HANDLING_UNSPECIFIED",n.START_OF_ACTIVITY_INTERRUPTS="START_OF_ACTIVITY_INTERRUPTS",n.NO_INTERRUPTION="NO_INTERRUPTION"})(_u||(_u={}));var yu;(function(n){n.TURN_COVERAGE_UNSPECIFIED="TURN_COVERAGE_UNSPECIFIED",n.TURN_INCLUDES_ONLY_ACTIVITY="TURN_INCLUDES_ONLY_ACTIVITY",n.TURN_INCLUDES_ALL_INPUT="TURN_INCLUDES_ALL_INPUT"})(yu||(yu={}));var Eu;(function(n){n.SCALE_UNSPECIFIED="SCALE_UNSPECIFIED",n.C_MAJOR_A_MINOR="C_MAJOR_A_MINOR",n.D_FLAT_MAJOR_B_FLAT_MINOR="D_FLAT_MAJOR_B_FLAT_MINOR",n.D_MAJOR_B_MINOR="D_MAJOR_B_MINOR",n.E_FLAT_MAJOR_C_MINOR="E_FLAT_MAJOR_C_MINOR",n.E_MAJOR_D_FLAT_MINOR="E_MAJOR_D_FLAT_MINOR",n.F_MAJOR_D_MINOR="F_MAJOR_D_MINOR",n.G_FLAT_MAJOR_E_FLAT_MINOR="G_FLAT_MAJOR_E_FLAT_MINOR",n.G_MAJOR_E_MINOR="G_MAJOR_E_MINOR",n.A_FLAT_MAJOR_F_MINOR="A_FLAT_MAJOR_F_MINOR",n.A_MAJOR_G_FLAT_MINOR="A_MAJOR_G_FLAT_MINOR",n.B_FLAT_MAJOR_G_MINOR="B_FLAT_MAJOR_G_MINOR",n.B_MAJOR_A_FLAT_MINOR="B_MAJOR_A_FLAT_MINOR"})(Eu||(Eu={}));var Iu;(function(n){n.MUSIC_GENERATION_MODE_UNSPECIFIED="MUSIC_GENERATION_MODE_UNSPECIFIED",n.QUALITY="QUALITY",n.DIVERSITY="DIVERSITY",n.VOCALIZATION="VOCALIZATION"})(Iu||(Iu={}));var Tu;(function(n){n.PLAYBACK_CONTROL_UNSPECIFIED="PLAYBACK_CONTROL_UNSPECIFIED",n.PLAY="PLAY",n.PAUSE="PAUSE",n.STOP="STOP",n.RESET_CONTEXT="RESET_CONTEXT"})(Tu||(Tu={}));/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */var wu;(function(n){n.PAGED_ITEM_BATCH_JOBS="batchJobs",n.PAGED_ITEM_MODELS="models",n.PAGED_ITEM_TUNING_JOBS="tuningJobs",n.PAGED_ITEM_FILES="files",n.PAGED_ITEM_CACHED_CONTENTS="cachedContents",n.PAGED_ITEM_FILE_SEARCH_STORES="fileSearchStores",n.PAGED_ITEM_DOCUMENTS="documents"})(wu||(wu={}));function Hi(n,e){var t={};for(var r in n)Object.prototype.hasOwnProperty.call(n,r)&&e.indexOf(r)<0&&(t[r]=n[r]);if(n!=null&&typeof Object.getOwnPropertySymbols=="function")for(var i=0,r=Object.getOwnPropertySymbols(n);i<r.length;i++)e.indexOf(r[i])<0&&Object.prototype.propertyIsEnumerable.call(n,r[i])&&(t[r[i]]=n[r[i]]);return t}function Au(n){var e=typeof Symbol=="function"&&Symbol.iterator,t=e&&n[e],r=0;if(t)return t.call(n);if(n&&typeof n.length=="number")return{next:function(){return n&&r>=n.length&&(n=void 0),{value:n&&n[r++],done:!n}}};throw new TypeError(e?"Object is not iterable.":"Symbol.iterator is not defined.")}function re(n){return this instanceof re?(this.v=n,this):new re(n)}function Er(n,e,t){if(!Symbol.asyncIterator)throw new TypeError("Symbol.asyncIterator is not defined.");var r=t.apply(n,e||[]),i,s=[];return i=Object.create((typeof AsyncIterator=="function"?AsyncIterator:Object).prototype),c("next"),c("throw"),c("return",a),i[Symbol.asyncIterator]=function(){return this},i;function a(y){return function(R){return Promise.resolve(R).then(y,p)}}function c(y,R){r[y]&&(i[y]=function(P){return new Promise(function(b,O){s.push([y,P,b,O])>1||u(y,P)})},R&&(i[y]=R(i[y])))}function u(y,R){try{h(r[y](R))}catch(P){g(s[0][3],P)}}function h(y){y.value instanceof re?Promise.resolve(y.value.v).then(f,p):g(s[0][2],y)}function f(y){u("next",y)}function p(y){u("throw",y)}function g(y,R){y(R),s.shift(),s.length&&u(s[0][0],s[0][1])}}function Rn(n){if(!Symbol.asyncIterator)throw new TypeError("Symbol.asyncIterator is not defined.");var e=n[Symbol.asyncIterator],t;return e?e.call(n):(n=typeof Au=="function"?Au(n):n[Symbol.iterator](),t={},r("next"),r("throw"),r("return"),t[Symbol.asyncIterator]=function(){return this},t);function r(s){t[s]=n[s]&&function(a){return new Promise(function(c,u){a=n[s](a),i(c,u,a.done,a.value)})}}function i(s,a,c,u){Promise.resolve(u).then(function(h){s({value:h,done:c})},a)}}/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */let Id=function(){const{crypto:n}=globalThis;if(n!=null&&n.randomUUID)return Id=n.randomUUID.bind(n),n.randomUUID();const e=new Uint8Array(1),t=n?()=>n.getRandomValues(e)[0]:()=>Math.random()*255&255;return"10000000-1000-4000-8000-100000000000".replace(/[018]/g,r=>(+r^t()&15>>+r/4).toString(16))};const Jg=()=>Id();/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */function ko(n){return typeof n=="object"&&n!==null&&("name"in n&&n.name==="AbortError"||"message"in n&&String(n.message).includes("FetchRequestCanceledException"))}const No=n=>{if(n instanceof Error)return n;if(typeof n=="object"&&n!==null){try{if(Object.prototype.toString.call(n)==="[object Error]"){const e=new Error(n.message,n.cause?{cause:n.cause}:{});return n.stack&&(e.stack=n.stack),n.cause&&!e.cause&&(e.cause=n.cause),n.name&&(e.name=n.name),e}}catch{}try{return new Error(JSON.stringify(n))}catch{}}return new Error(n)};/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */class $e extends Error{}class Le extends $e{constructor(e,t,r,i){super(`${Le.makeMessage(e,t,r)}`),this.status=e,this.headers=i,this.error=t}static makeMessage(e,t,r){const i=t!=null&&t.message?typeof t.message=="string"?t.message:JSON.stringify(t.message):t?JSON.stringify(t):r;return e&&i?`${e} ${i}`:e?`${e} status code (no body)`:i||"(no status code or body)"}static generate(e,t,r,i){if(!e||!i)return new ps({message:r,cause:No(t)});const s=t;return e===400?new wd(e,s,r,i):e===401?new Ad(e,s,r,i):e===403?new bd(e,s,r,i):e===404?new vd(e,s,r,i):e===409?new Sd(e,s,r,i):e===422?new Rd(e,s,r,i):e===429?new Pd(e,s,r,i):e>=500?new Cd(e,s,r,i):new Le(e,s,r,i)}}class Oo extends Le{constructor({message:e}={}){super(void 0,void 0,e||"Request was aborted.",void 0)}}class ps extends Le{constructor({message:e,cause:t}){super(void 0,void 0,e||"Connection error.",void 0),t&&(this.cause=t)}}class Td extends ps{constructor({message:e}={}){super({message:e??"Request timed out."})}}class wd extends Le{}class Ad extends Le{}class bd extends Le{}class vd extends Le{}class Sd extends Le{}class Rd extends Le{}class Pd extends Le{}class Cd extends Le{}/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */const Xg=/^[a-z][a-z0-9+.-]*:/i,Zg=n=>Xg.test(n);let Do=n=>(Do=Array.isArray,Do(n));const e_=Do;let t_=e_;const bu=t_;function n_(n){if(!n)return!0;for(const e in n)return!1;return!0}function r_(n,e){return Object.prototype.hasOwnProperty.call(n,e)}const i_=(n,e)=>{if(typeof e!="number"||!Number.isInteger(e))throw new $e(`${n} must be an integer`);if(e<0)throw new $e(`${n} must be a positive integer`);return e},s_=n=>{try{return JSON.parse(n)}catch{return}};/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */const o_=n=>new Promise(e=>setTimeout(e,n));/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */const En="0.0.1";/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */function a_(){return typeof Deno<"u"&&Deno.build!=null?"deno":typeof EdgeRuntime<"u"?"edge":Object.prototype.toString.call(typeof globalThis.process<"u"?globalThis.process:0)==="[object process]"?"node":"unknown"}const c_=()=>{var n,e,t,r,i;const s=a_();if(s==="deno")return{"X-Stainless-Lang":"js","X-Stainless-Package-Version":En,"X-Stainless-OS":Su(Deno.build.os),"X-Stainless-Arch":vu(Deno.build.arch),"X-Stainless-Runtime":"deno","X-Stainless-Runtime-Version":typeof Deno.version=="string"?Deno.version:(e=(n=Deno.version)===null||n===void 0?void 0:n.deno)!==null&&e!==void 0?e:"unknown"};if(typeof EdgeRuntime<"u")return{"X-Stainless-Lang":"js","X-Stainless-Package-Version":En,"X-Stainless-OS":"Unknown","X-Stainless-Arch":`other:${EdgeRuntime}`,"X-Stainless-Runtime":"edge","X-Stainless-Runtime-Version":globalThis.process.version};if(s==="node")return{"X-Stainless-Lang":"js","X-Stainless-Package-Version":En,"X-Stainless-OS":Su((t=globalThis.process.platform)!==null&&t!==void 0?t:"unknown"),"X-Stainless-Arch":vu((r=globalThis.process.arch)!==null&&r!==void 0?r:"unknown"),"X-Stainless-Runtime":"node","X-Stainless-Runtime-Version":(i=globalThis.process.version)!==null&&i!==void 0?i:"unknown"};const a=l_();return a?{"X-Stainless-Lang":"js","X-Stainless-Package-Version":En,"X-Stainless-OS":"Unknown","X-Stainless-Arch":"unknown","X-Stainless-Runtime":`browser:${a.browser}`,"X-Stainless-Runtime-Version":a.version}:{"X-Stainless-Lang":"js","X-Stainless-Package-Version":En,"X-Stainless-OS":"Unknown","X-Stainless-Arch":"unknown","X-Stainless-Runtime":"unknown","X-Stainless-Runtime-Version":"unknown"}};function l_(){if(typeof navigator>"u"||!navigator)return null;const n=[{key:"edge",pattern:/Edge(?:\W+(\d+)\.(\d+)(?:\.(\d+))?)?/},{key:"ie",pattern:/MSIE(?:\W+(\d+)\.(\d+)(?:\.(\d+))?)?/},{key:"ie",pattern:/Trident(?:.*rv\:(\d+)\.(\d+)(?:\.(\d+))?)?/},{key:"chrome",pattern:/Chrome(?:\W+(\d+)\.(\d+)(?:\.(\d+))?)?/},{key:"firefox",pattern:/Firefox(?:\W+(\d+)\.(\d+)(?:\.(\d+))?)?/},{key:"safari",pattern:/(?:Version\W+(\d+)\.(\d+)(?:\.(\d+))?)?(?:\W+Mobile\S*)?\W+Safari/}];for(const{key:e,pattern:t}of n){const r=t.exec(navigator.userAgent);if(r){const i=r[1]||0,s=r[2]||0,a=r[3]||0;return{browser:e,version:`${i}.${s}.${a}`}}}return null}const vu=n=>n==="x32"?"x32":n==="x86_64"||n==="x64"?"x64":n==="arm"?"arm":n==="aarch64"||n==="arm64"?"arm64":n?`other:${n}`:"unknown",Su=n=>(n=n.toLowerCase(),n.includes("ios")?"iOS":n==="android"?"Android":n==="darwin"?"MacOS":n==="win32"?"Windows":n==="freebsd"?"FreeBSD":n==="openbsd"?"OpenBSD":n==="linux"?"Linux":n?`Other:${n}`:"Unknown");let gi;const u_=()=>gi??(gi=c_());/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */function h_(){if(typeof fetch<"u")return fetch;throw new Error("`fetch` is not defined as a global; Either pass `fetch` to the client, `new GeminiNextGenAPIClient({ fetch })` or polyfill the global, `globalThis.fetch = fetch`")}function kd(...n){const e=globalThis.ReadableStream;if(typeof e>"u")throw new Error("`ReadableStream` is not defined as a global; You will need to polyfill it, `globalThis.ReadableStream = ReadableStream`");return new e(...n)}function d_(n){let e=Symbol.asyncIterator in n?n[Symbol.asyncIterator]():n[Symbol.iterator]();return kd({start(){},async pull(t){const{done:r,value:i}=await e.next();r?t.close():t.enqueue(i)},async cancel(){var t;await((t=e.return)===null||t===void 0?void 0:t.call(e))}})}function Nd(n){if(n[Symbol.asyncIterator])return n;const e=n.getReader();return{async next(){try{const t=await e.read();return t!=null&&t.done&&e.releaseLock(),t}catch(t){throw e.releaseLock(),t}},async return(){const t=e.cancel();return e.releaseLock(),await t,{done:!0,value:void 0}},[Symbol.asyncIterator](){return this}}}async function f_(n){var e,t;if(n===null||typeof n!="object")return;if(n[Symbol.asyncIterator]){await((t=(e=n[Symbol.asyncIterator]()).return)===null||t===void 0?void 0:t.call(e));return}const r=n.getReader(),i=r.cancel();r.releaseLock(),await i}/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */const p_=({headers:n,body:e})=>({bodyHeaders:{"content-type":"application/json"},body:JSON.stringify(e)});/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */const Od=()=>{var n;if(typeof File>"u"){const{process:e}=globalThis,t=typeof((n=e==null?void 0:e.versions)===null||n===void 0?void 0:n.node)=="string"&&parseInt(e.versions.node.split("."))<20;throw new Error("`File` is not defined as a global, which is required for file uploads."+(t?" Update to Node 20 LTS or newer, or set `globalThis.File` to `import('node:buffer').File`.":""))}};function co(n,e,t){return Od(),new File(n,e??"unknown_file",t)}function m_(n){return(typeof n=="object"&&n!==null&&("name"in n&&n.name&&String(n.name)||"url"in n&&n.url&&String(n.url)||"filename"in n&&n.filename&&String(n.filename)||"path"in n&&n.path&&String(n.path))||"").split(/[\\/]/).pop()||void 0}const g_=n=>n!=null&&typeof n=="object"&&typeof n[Symbol.asyncIterator]=="function";/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */const Dd=n=>n!=null&&typeof n=="object"&&typeof n.size=="number"&&typeof n.type=="string"&&typeof n.text=="function"&&typeof n.slice=="function"&&typeof n.arrayBuffer=="function",__=n=>n!=null&&typeof n=="object"&&typeof n.name=="string"&&typeof n.lastModified=="number"&&Dd(n),y_=n=>n!=null&&typeof n=="object"&&typeof n.url=="string"&&typeof n.blob=="function";async function E_(n,e,t){if(Od(),n=await n,__(n))return n instanceof File?n:co([await n.arrayBuffer()],n.name);if(y_(n)){const i=await n.blob();return e||(e=new URL(n.url).pathname.split(/[\\/]/).pop()),co(await Lo(i),e,t)}const r=await Lo(n);if(e||(e=m_(n)),!(t!=null&&t.type)){const i=r.find(s=>typeof s=="object"&&"type"in s&&s.type);typeof i=="string"&&(t=Object.assign(Object.assign({},t),{type:i}))}return co(r,e,t)}async function Lo(n){var e,t,r,i,s;let a=[];if(typeof n=="string"||ArrayBuffer.isView(n)||n instanceof ArrayBuffer)a.push(n);else if(Dd(n))a.push(n instanceof Blob?n:await n.arrayBuffer());else if(g_(n))try{for(var c=!0,u=Rn(n),h;h=await u.next(),e=h.done,!e;c=!0){i=h.value,c=!1;const f=i;a.push(...await Lo(f))}}catch(f){t={error:f}}finally{try{!c&&!e&&(r=u.return)&&await r.call(u)}finally{if(t)throw t.error}}else{const f=(s=n==null?void 0:n.constructor)===null||s===void 0?void 0:s.name;throw new Error(`Unexpected data type: ${typeof n}${f?`; constructor: ${f}`:""}${I_(n)}`)}return a}function I_(n){return typeof n!="object"||n===null?"":`; props: [${Object.getOwnPropertyNames(n).map(t=>`"${t}"`).join(", ")}]`}/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */class Ld{constructor(e){this._client=e}}Ld._key=[];/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */function Vd(n){return n.replace(/[^A-Za-z0-9\-._~!$&'()*+,;=:@]+/g,encodeURIComponent)}const Ru=Object.freeze(Object.create(null)),T_=(n=Vd)=>(function(t,...r){if(t.length===1)return t[0];let i=!1;const s=[],a=t.reduce((f,p,g)=>{var y,R,P;/[?#]/.test(p)&&(i=!0);const b=r[g];let O=(i?encodeURIComponent:n)(""+b);return g!==r.length&&(b==null||typeof b=="object"&&b.toString===((P=Object.getPrototypeOf((R=Object.getPrototypeOf((y=b.hasOwnProperty)!==null&&y!==void 0?y:Ru))!==null&&R!==void 0?R:Ru))===null||P===void 0?void 0:P.toString))&&(O=b+"",s.push({start:f.length+p.length,length:O.length,error:`Value of type ${Object.prototype.toString.call(b).slice(8,-1)} is not a valid path parameter`})),f+p+(g===r.length?"":O)},""),c=a.split(/[?#]/,1)[0],u=new RegExp("(?<=^|\\/)(?:\\.|%2e){1,2}(?=\\/|$)","gi");let h;for(;(h=u.exec(c))!==null;)s.push({start:h.index,length:h[0].length,error:`Value "${h[0]}" can't be safely passed as a path parameter`});if(s.sort((f,p)=>f.start-p.start),s.length>0){let f=0;const p=s.reduce((g,y)=>{const R=" ".repeat(y.start-f),P="^".repeat(y.length);return f=y.start+y.length,g+R+P},"");throw new $e(`Path parameters result in path with invalid segments:
${s.map(g=>g.error).join(`
`)}
${a}
${p}`)}return a}),_i=T_(Vd);/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */class Md extends Ld{create(e,t){var r;const{api_version:i=this._client.apiVersion}=e,s=Hi(e,["api_version"]);if("model"in s&&"agent_config"in s)throw new $e("Invalid request: specified `model` and `agent_config`. If specifying `model`, use `generation_config`.");if("agent"in s&&"generation_config"in s)throw new $e("Invalid request: specified `agent` and `generation_config`. If specifying `agent`, use `agent_config`.");return this._client.post(_i`/${i}/interactions`,Object.assign(Object.assign({body:s},t),{stream:(r=e.stream)!==null&&r!==void 0?r:!1}))}delete(e,t={},r){const{api_version:i=this._client.apiVersion}=t??{};return this._client.delete(_i`/${i}/interactions/${e}`,r)}cancel(e,t={},r){const{api_version:i=this._client.apiVersion}=t??{};return this._client.post(_i`/${i}/interactions/${e}/cancel`,r)}get(e,t={},r){var i;const s=t??{},{api_version:a=this._client.apiVersion}=s,c=Hi(s,["api_version"]);return this._client.get(_i`/${a}/interactions/${e}`,Object.assign(Object.assign({query:c},r),{stream:(i=t==null?void 0:t.stream)!==null&&i!==void 0?i:!1}))}}Md._key=Object.freeze(["interactions"]);class Ud extends Md{}/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */function w_(n){let e=0;for(const i of n)e+=i.length;const t=new Uint8Array(e);let r=0;for(const i of n)t.set(i,r),r+=i.length;return t}let yi;function ma(n){let e;return(yi??(e=new globalThis.TextEncoder,yi=e.encode.bind(e)))(n)}let Ei;function Pu(n){let e;return(Ei??(e=new globalThis.TextDecoder,Ei=e.decode.bind(e)))(n)}/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */class ms{constructor(){this.buffer=new Uint8Array,this.carriageReturnIndex=null}decode(e){if(e==null)return[];const t=e instanceof ArrayBuffer?new Uint8Array(e):typeof e=="string"?ma(e):e;this.buffer=w_([this.buffer,t]);const r=[];let i;for(;(i=A_(this.buffer,this.carriageReturnIndex))!=null;){if(i.carriage&&this.carriageReturnIndex==null){this.carriageReturnIndex=i.index;continue}if(this.carriageReturnIndex!=null&&(i.index!==this.carriageReturnIndex+1||i.carriage)){r.push(Pu(this.buffer.subarray(0,this.carriageReturnIndex-1))),this.buffer=this.buffer.subarray(this.carriageReturnIndex),this.carriageReturnIndex=null;continue}const s=this.carriageReturnIndex!==null?i.preceding-1:i.preceding,a=Pu(this.buffer.subarray(0,s));r.push(a),this.buffer=this.buffer.subarray(i.index),this.carriageReturnIndex=null}return r}flush(){return this.buffer.length?this.decode(`
`):[]}}ms.NEWLINE_CHARS=new Set([`
`,"\r"]);ms.NEWLINE_REGEXP=/\r\n|[\n\r]/g;function A_(n,e){for(let i=e??0;i<n.length;i++){if(n[i]===10)return{preceding:i,index:i+1,carriage:!1};if(n[i]===13)return{preceding:i,index:i+1,carriage:!0}}return null}function b_(n){for(let r=0;r<n.length-1;r++){if(n[r]===10&&n[r+1]===10||n[r]===13&&n[r+1]===13)return r+2;if(n[r]===13&&n[r+1]===10&&r+3<n.length&&n[r+2]===13&&n[r+3]===10)return r+4}return-1}/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */const zi={off:0,error:200,warn:300,info:400,debug:500},Cu=(n,e,t)=>{if(n){if(r_(zi,n))return n;Ne(t).warn(`${e} was set to ${JSON.stringify(n)}, expected one of ${JSON.stringify(Object.keys(zi))}`)}};function fr(){}function Ii(n,e,t){return!e||zi[n]>zi[t]?fr:e[n].bind(e)}const v_={error:fr,warn:fr,info:fr,debug:fr};let ku=new WeakMap;function Ne(n){var e;const t=n.logger,r=(e=n.logLevel)!==null&&e!==void 0?e:"off";if(!t)return v_;const i=ku.get(t);if(i&&i[0]===r)return i[1];const s={error:Ii("error",t,r),warn:Ii("warn",t,r),info:Ii("info",t,r),debug:Ii("debug",t,r)};return ku.set(t,[r,s]),s}const Zt=n=>(n.options&&(n.options=Object.assign({},n.options),delete n.options.headers),n.headers&&(n.headers=Object.fromEntries((n.headers instanceof Headers?[...n.headers]:Object.entries(n.headers)).map(([e,t])=>[e,e.toLowerCase()==="x-goog-api-key"||e.toLowerCase()==="authorization"||e.toLowerCase()==="cookie"||e.toLowerCase()==="set-cookie"?"***":t]))),"retryOfRequestLogID"in n&&(n.retryOfRequestLogID&&(n.retryOf=n.retryOfRequestLogID),delete n.retryOfRequestLogID),n);/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */class vn{constructor(e,t,r){this.iterator=e,this.controller=t,this.client=r}static fromSSEResponse(e,t,r){let i=!1;const s=r?Ne(r):console;function a(){return Er(this,arguments,function*(){var u,h,f,p;if(i)throw new $e("Cannot iterate over a consumed stream, use `.tee()` to split the stream.");i=!0;let g=!1;try{try{for(var y=!0,R=Rn(S_(e,t)),P;P=yield re(R.next()),u=P.done,!u;y=!0){p=P.value,y=!1;const b=p;if(!g)if(b.data.startsWith("[DONE]")){g=!0;continue}else try{yield yield re(JSON.parse(b.data))}catch(O){throw s.error("Could not parse message into JSON:",b.data),s.error("From chunk:",b.raw),O}}}catch(b){h={error:b}}finally{try{!y&&!u&&(f=R.return)&&(yield re(f.call(R)))}finally{if(h)throw h.error}}g=!0}catch(b){if(ko(b))return yield re(void 0);throw b}finally{g||t.abort()}})}return new vn(a,t,r)}static fromReadableStream(e,t,r){let i=!1;function s(){return Er(this,arguments,function*(){var u,h,f,p;const g=new ms,y=Nd(e);try{for(var R=!0,P=Rn(y),b;b=yield re(P.next()),u=b.done,!u;R=!0){p=b.value,R=!1;const O=p;for(const C of g.decode(O))yield yield re(C)}}catch(O){h={error:O}}finally{try{!R&&!u&&(f=P.return)&&(yield re(f.call(P)))}finally{if(h)throw h.error}}for(const O of g.flush())yield yield re(O)})}function a(){return Er(this,arguments,function*(){var u,h,f,p;if(i)throw new $e("Cannot iterate over a consumed stream, use `.tee()` to split the stream.");i=!0;let g=!1;try{try{for(var y=!0,R=Rn(s()),P;P=yield re(R.next()),u=P.done,!u;y=!0){p=P.value,y=!1;const b=p;g||b&&(yield yield re(JSON.parse(b)))}}catch(b){h={error:b}}finally{try{!y&&!u&&(f=R.return)&&(yield re(f.call(R)))}finally{if(h)throw h.error}}g=!0}catch(b){if(ko(b))return yield re(void 0);throw b}finally{g||t.abort()}})}return new vn(a,t,r)}[Symbol.asyncIterator](){return this.iterator()}tee(){const e=[],t=[],r=this.iterator(),i=s=>({next:()=>{if(s.length===0){const a=r.next();e.push(a),t.push(a)}return s.shift()}});return[new vn(()=>i(e),this.controller,this.client),new vn(()=>i(t),this.controller,this.client)]}toReadableStream(){const e=this;let t;return kd({async start(){t=e[Symbol.asyncIterator]()},async pull(r){try{const{value:i,done:s}=await t.next();if(s)return r.close();const a=ma(JSON.stringify(i)+`
`);r.enqueue(a)}catch(i){r.error(i)}},async cancel(){var r;await((r=t.return)===null||r===void 0?void 0:r.call(t))}})}}function S_(n,e){return Er(this,arguments,function*(){var r,i,s,a;if(!n.body)throw e.abort(),typeof globalThis.navigator<"u"&&globalThis.navigator.product==="ReactNative"?new $e("The default react-native fetch implementation does not support streaming. Please use expo/fetch: https://docs.expo.dev/versions/latest/sdk/expo/#expofetch-api"):new $e("Attempted to iterate over a response with no body");const c=new P_,u=new ms,h=Nd(n.body);try{for(var f=!0,p=Rn(R_(h)),g;g=yield re(p.next()),r=g.done,!r;f=!0){a=g.value,f=!1;const y=a;for(const R of u.decode(y)){const P=c.decode(R);P&&(yield yield re(P))}}}catch(y){i={error:y}}finally{try{!f&&!r&&(s=p.return)&&(yield re(s.call(p)))}finally{if(i)throw i.error}}for(const y of u.flush()){const R=c.decode(y);R&&(yield yield re(R))}})}function R_(n){return Er(this,arguments,function*(){var t,r,i,s;let a=new Uint8Array;try{for(var c=!0,u=Rn(n),h;h=yield re(u.next()),t=h.done,!t;c=!0){s=h.value,c=!1;const f=s;if(f==null)continue;const p=f instanceof ArrayBuffer?new Uint8Array(f):typeof f=="string"?ma(f):f;let g=new Uint8Array(a.length+p.length);g.set(a),g.set(p,a.length),a=g;let y;for(;(y=b_(a))!==-1;)yield yield re(a.slice(0,y)),a=a.slice(y)}}catch(f){r={error:f}}finally{try{!c&&!t&&(i=u.return)&&(yield re(i.call(u)))}finally{if(r)throw r.error}}a.length>0&&(yield yield re(a))})}class P_{constructor(){this.event=null,this.data=[],this.chunks=[]}decode(e){if(e.endsWith("\r")&&(e=e.substring(0,e.length-1)),!e){if(!this.event&&!this.data.length)return null;const s={event:this.event,data:this.data.join(`
`),raw:this.chunks};return this.event=null,this.data=[],this.chunks=[],s}if(this.chunks.push(e),e.startsWith(":"))return null;let[t,r,i]=C_(e,":");return i.startsWith(" ")&&(i=i.substring(1)),t==="event"?this.event=i:t==="data"&&this.data.push(i),null}}function C_(n,e){const t=n.indexOf(e);return t!==-1?[n.substring(0,t),e,n.substring(t+e.length)]:[n,"",""]}/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */async function k_(n,e){const{response:t,requestLogID:r,retryOfRequestLogID:i,startTime:s}=e,a=await(async()=>{var c;if(e.options.stream)return Ne(n).debug("response",t.status,t.url,t.headers,t.body),e.options.__streamClass?e.options.__streamClass.fromSSEResponse(t,e.controller,n):vn.fromSSEResponse(t,e.controller,n);if(t.status===204)return null;if(e.options.__binaryResponse)return t;const u=t.headers.get("content-type"),h=(c=u==null?void 0:u.split(";")[0])===null||c===void 0?void 0:c.trim();return(h==null?void 0:h.includes("application/json"))||(h==null?void 0:h.endsWith("+json"))?await t.json():await t.text()})();return Ne(n).debug(`[${r}] response parsed`,Zt({retryOfRequestLogID:i,url:t.url,status:t.status,body:a,durationMs:Date.now()-s})),a}/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */class ga extends Promise{constructor(e,t,r=k_){super(i=>{i(null)}),this.responsePromise=t,this.parseResponse=r,this.client=e}_thenUnwrap(e){return new ga(this.client,this.responsePromise,async(t,r)=>e(await this.parseResponse(t,r),r))}asResponse(){return this.responsePromise.then(e=>e.response)}async withResponse(){const[e,t]=await Promise.all([this.parse(),this.asResponse()]);return{data:e,response:t}}parse(){return this.parsedPromise||(this.parsedPromise=this.responsePromise.then(e=>this.parseResponse(this.client,e))),this.parsedPromise}then(e,t){return this.parse().then(e,t)}catch(e){return this.parse().catch(e)}finally(e){return this.parse().finally(e)}}/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */const xd=Symbol("brand.privateNullableHeaders");function*N_(n){if(!n)return;if(xd in n){const{values:r,nulls:i}=n;yield*r.entries();for(const s of i)yield[s,null];return}let e=!1,t;n instanceof Headers?t=n.entries():bu(n)?t=n:(e=!0,t=Object.entries(n??{}));for(let r of t){const i=r[0];if(typeof i!="string")throw new TypeError("expected header name to be a string");const s=bu(r[1])?r[1]:[r[1]];let a=!1;for(const c of s)c!==void 0&&(e&&!a&&(a=!0,yield[i,null]),yield[i,c])}}const dr=n=>{const e=new Headers,t=new Set;for(const r of n){const i=new Set;for(const[s,a]of N_(r)){const c=s.toLowerCase();i.has(c)||(e.delete(s),i.add(c)),a===null?(e.delete(s),t.add(c)):(e.append(s,a),t.delete(c))}}return{[xd]:!0,values:e,nulls:t}};/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */const lo=n=>{var e,t,r,i,s,a;if(typeof globalThis.process<"u")return(r=(t=(e=Qg)===null||e===void 0?void 0:e[n])===null||t===void 0?void 0:t.trim())!==null&&r!==void 0?r:void 0;if(typeof globalThis.Deno<"u")return(a=(s=(i=globalThis.Deno.env)===null||i===void 0?void 0:i.get)===null||s===void 0?void 0:s.call(i,n))===null||a===void 0?void 0:a.trim()};/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */var Fd;class gs{constructor(e){var t,r,i,s,a,c,u,{baseURL:h=lo("GEMINI_NEXT_GEN_API_BASE_URL"),apiKey:f=(t=lo("GEMINI_API_KEY"))!==null&&t!==void 0?t:null,apiVersion:p="v1beta"}=e,g=Hi(e,["baseURL","apiKey","apiVersion"]);const y=Object.assign(Object.assign({apiKey:f,apiVersion:p},g),{baseURL:h||"https://generativelanguage.googleapis.com"});this.baseURL=y.baseURL,this.timeout=(r=y.timeout)!==null&&r!==void 0?r:gs.DEFAULT_TIMEOUT,this.logger=(i=y.logger)!==null&&i!==void 0?i:console;const R="warn";this.logLevel=R,this.logLevel=(a=(s=Cu(y.logLevel,"ClientOptions.logLevel",this))!==null&&s!==void 0?s:Cu(lo("GEMINI_NEXT_GEN_API_LOG"),"process.env['GEMINI_NEXT_GEN_API_LOG']",this))!==null&&a!==void 0?a:R,this.fetchOptions=y.fetchOptions,this.maxRetries=(c=y.maxRetries)!==null&&c!==void 0?c:2,this.fetch=(u=y.fetch)!==null&&u!==void 0?u:h_(),this.encoder=p_,this._options=y,this.apiKey=f,this.apiVersion=p,this.clientAdapter=y.clientAdapter}withOptions(e){return new this.constructor(Object.assign(Object.assign(Object.assign({},this._options),{baseURL:this.baseURL,maxRetries:this.maxRetries,timeout:this.timeout,logger:this.logger,logLevel:this.logLevel,fetch:this.fetch,fetchOptions:this.fetchOptions,apiKey:this.apiKey,apiVersion:this.apiVersion}),e))}baseURLOverridden(){return this.baseURL!=="https://generativelanguage.googleapis.com"}defaultQuery(){return this._options.defaultQuery}validateHeaders({values:e,nulls:t}){if(!(e.has("authorization")||e.has("x-goog-api-key"))&&!(this.apiKey&&e.get("x-goog-api-key"))&&!t.has("x-goog-api-key"))throw new Error('Could not resolve authentication method. Expected the apiKey to be set. Or for the "x-goog-api-key" headers to be explicitly omitted')}async authHeaders(e){const t=dr([e.headers]);if(!(t.values.has("authorization")||t.values.has("x-goog-api-key"))){if(this.apiKey)return dr([{"x-goog-api-key":this.apiKey}]);if(this.clientAdapter.isVertexAI())return dr([await this.clientAdapter.getAuthHeaders()])}}stringifyQuery(e){return Object.entries(e).filter(([t,r])=>typeof r<"u").map(([t,r])=>{if(typeof r=="string"||typeof r=="number"||typeof r=="boolean")return`${encodeURIComponent(t)}=${encodeURIComponent(r)}`;if(r===null)return`${encodeURIComponent(t)}=`;throw new $e(`Cannot stringify type ${typeof r}; Expected string, number, boolean, or null. If you need to pass nested query parameters, you can manually encode them, e.g. { query: { 'foo[key1]': value1, 'foo[key2]': value2 } }, and please open a GitHub issue requesting better support for your use case.`)}).join("&")}getUserAgent(){return`${this.constructor.name}/JS ${En}`}defaultIdempotencyKey(){return`stainless-node-retry-${Jg()}`}makeStatusError(e,t,r,i){return Le.generate(e,t,r,i)}buildURL(e,t,r){const i=!this.baseURLOverridden()&&r||this.baseURL,s=Zg(e)?new URL(e):new URL(i+(i.endsWith("/")&&e.startsWith("/")?e.slice(1):e)),a=this.defaultQuery();return n_(a)||(t=Object.assign(Object.assign({},a),t)),typeof t=="object"&&t&&!Array.isArray(t)&&(s.search=this.stringifyQuery(t)),s.toString()}async prepareOptions(e){if(this.clientAdapter&&this.clientAdapter.isVertexAI()&&!e.path.startsWith(`/${this.apiVersion}/projects/`)){const t=e.path.slice(this.apiVersion.length+1);e.path=`/${this.apiVersion}/projects/${this.clientAdapter.getProject()}/locations/${this.clientAdapter.getLocation()}${t}`}}async prepareRequest(e,{url:t,options:r}){}get(e,t){return this.methodRequest("get",e,t)}post(e,t){return this.methodRequest("post",e,t)}patch(e,t){return this.methodRequest("patch",e,t)}put(e,t){return this.methodRequest("put",e,t)}delete(e,t){return this.methodRequest("delete",e,t)}methodRequest(e,t,r){return this.request(Promise.resolve(r).then(i=>Object.assign({method:e,path:t},i)))}request(e,t=null){return new ga(this,this.makeRequest(e,t,void 0))}async makeRequest(e,t,r){var i,s,a;const c=await e,u=(i=c.maxRetries)!==null&&i!==void 0?i:this.maxRetries;t==null&&(t=u),await this.prepareOptions(c);const{req:h,url:f,timeout:p}=await this.buildRequest(c,{retryCount:u-t});await this.prepareRequest(h,{url:f,options:c});const g="log_"+(Math.random()*(1<<24)|0).toString(16).padStart(6,"0"),y=r===void 0?"":`, retryOf: ${r}`,R=Date.now();if(Ne(this).debug(`[${g}] sending request`,Zt({retryOfRequestLogID:r,method:c.method,url:f,options:c,headers:h.headers})),!((s=c.signal)===null||s===void 0)&&s.aborted)throw new Oo;const P=new AbortController,b=await this.fetchWithTimeout(f,h,p,P).catch(No),O=Date.now();if(b instanceof globalThis.Error){const N=`retrying, ${t} attempts remaining`;if(!((a=c.signal)===null||a===void 0)&&a.aborted)throw new Oo;const V=ko(b)||/timed? ?out/i.test(String(b)+("cause"in b?String(b.cause):""));if(t)return Ne(this).info(`[${g}] connection ${V?"timed out":"failed"} - ${N}`),Ne(this).debug(`[${g}] connection ${V?"timed out":"failed"} (${N})`,Zt({retryOfRequestLogID:r,url:f,durationMs:O-R,message:b.message})),this.retryRequest(c,t,r??g);throw Ne(this).info(`[${g}] connection ${V?"timed out":"failed"} - error; no more retries left`),Ne(this).debug(`[${g}] connection ${V?"timed out":"failed"} (error; no more retries left)`,Zt({retryOfRequestLogID:r,url:f,durationMs:O-R,message:b.message})),V?new Td:new ps({cause:b})}const C=`[${g}${y}] ${h.method} ${f} ${b.ok?"succeeded":"failed"} with status ${b.status} in ${O-R}ms`;if(!b.ok){const N=await this.shouldRetry(b);if(t&&N){const E=`retrying, ${t} attempts remaining`;return await f_(b.body),Ne(this).info(`${C} - ${E}`),Ne(this).debug(`[${g}] response error (${E})`,Zt({retryOfRequestLogID:r,url:b.url,status:b.status,headers:b.headers,durationMs:O-R})),this.retryRequest(c,t,r??g,b.headers)}const V=N?"error; no more retries left":"error; not retryable";Ne(this).info(`${C} - ${V}`);const B=await b.text().catch(E=>No(E).message),F=s_(B),T=F?void 0:B;throw Ne(this).debug(`[${g}] response error (${V})`,Zt({retryOfRequestLogID:r,url:b.url,status:b.status,headers:b.headers,message:T,durationMs:Date.now()-R})),this.makeStatusError(b.status,F,T,b.headers)}return Ne(this).info(C),Ne(this).debug(`[${g}] response start`,Zt({retryOfRequestLogID:r,url:b.url,status:b.status,headers:b.headers,durationMs:O-R})),{response:b,options:c,controller:P,requestLogID:g,retryOfRequestLogID:r,startTime:R}}async fetchWithTimeout(e,t,r,i){const s=t||{},{signal:a,method:c}=s,u=Hi(s,["signal","method"]);a&&a.addEventListener("abort",()=>i.abort());const h=setTimeout(()=>i.abort(),r),f=globalThis.ReadableStream&&u.body instanceof globalThis.ReadableStream||typeof u.body=="object"&&u.body!==null&&Symbol.asyncIterator in u.body,p=Object.assign(Object.assign(Object.assign({signal:i.signal},f?{duplex:"half"}:{}),{method:"GET"}),u);c&&(p.method=c.toUpperCase());try{return await this.fetch.call(void 0,e,p)}finally{clearTimeout(h)}}async shouldRetry(e){const t=e.headers.get("x-should-retry");return t==="true"?!0:t==="false"?!1:e.status===408||e.status===409||e.status===429||e.status>=500}async retryRequest(e,t,r,i){var s;let a;const c=i==null?void 0:i.get("retry-after-ms");if(c){const h=parseFloat(c);Number.isNaN(h)||(a=h)}const u=i==null?void 0:i.get("retry-after");if(u&&!a){const h=parseFloat(u);Number.isNaN(h)?a=Date.parse(u)-Date.now():a=h*1e3}if(!(a&&0<=a&&a<60*1e3)){const h=(s=e.maxRetries)!==null&&s!==void 0?s:this.maxRetries;a=this.calculateDefaultRetryTimeoutMillis(t,h)}return await o_(a),this.makeRequest(e,t-1,r)}calculateDefaultRetryTimeoutMillis(e,t){const s=t-e,a=Math.min(.5*Math.pow(2,s),8),c=1-Math.random()*.25;return a*c*1e3}async buildRequest(e,{retryCount:t=0}={}){var r,i,s;const a=Object.assign({},e),{method:c,path:u,query:h,defaultBaseURL:f}=a,p=this.buildURL(u,h,f);"timeout"in a&&i_("timeout",a.timeout),a.timeout=(r=a.timeout)!==null&&r!==void 0?r:this.timeout;const{bodyHeaders:g,body:y}=this.buildBody({options:a}),R=await this.buildHeaders({options:e,method:c,bodyHeaders:g,retryCount:t});return{req:Object.assign(Object.assign(Object.assign(Object.assign(Object.assign({method:c,headers:R},a.signal&&{signal:a.signal}),globalThis.ReadableStream&&y instanceof globalThis.ReadableStream&&{duplex:"half"}),y&&{body:y}),(i=this.fetchOptions)!==null&&i!==void 0?i:{}),(s=a.fetchOptions)!==null&&s!==void 0?s:{}),url:p,timeout:a.timeout}}async buildHeaders({options:e,method:t,bodyHeaders:r,retryCount:i}){let s={};this.idempotencyHeader&&t!=="get"&&(e.idempotencyKey||(e.idempotencyKey=this.defaultIdempotencyKey()),s[this.idempotencyHeader]=e.idempotencyKey);const a=await this.authHeaders(e);let c=dr([s,Object.assign(Object.assign({Accept:"application/json","User-Agent":this.getUserAgent(),"X-Stainless-Retry-Count":String(i)},e.timeout?{"X-Stainless-Timeout":String(Math.trunc(e.timeout/1e3))}:{}),u_()),this._options.defaultHeaders,r,e.headers,a]);return this.validateHeaders(c),c.values}buildBody({options:{body:e,headers:t}}){if(!e)return{bodyHeaders:void 0,body:void 0};const r=dr([t]);return ArrayBuffer.isView(e)||e instanceof ArrayBuffer||e instanceof DataView||typeof e=="string"&&r.values.has("content-type")||globalThis.Blob&&e instanceof globalThis.Blob||e instanceof FormData||e instanceof URLSearchParams||globalThis.ReadableStream&&e instanceof globalThis.ReadableStream?{bodyHeaders:void 0,body:e}:typeof e=="object"&&(Symbol.asyncIterator in e||Symbol.iterator in e&&"next"in e&&typeof e.next=="function")?{bodyHeaders:void 0,body:d_(e)}:this.encoder({body:e,headers:r})}}gs.DEFAULT_TIMEOUT=6e4;class be extends gs{constructor(){super(...arguments),this.interactions=new Ud(this)}}Fd=be;be.GeminiNextGenAPIClient=Fd;be.GeminiNextGenAPIClientError=$e;be.APIError=Le;be.APIConnectionError=ps;be.APIConnectionTimeoutError=Td;be.APIUserAbortError=Oo;be.NotFoundError=vd;be.ConflictError=Sd;be.RateLimitError=Pd;be.BadRequestError=wd;be.AuthenticationError=Ad;be.InternalServerError=Cd;be.PermissionDeniedError=bd;be.UnprocessableEntityError=Rd;be.toFile=E_;be.Interactions=Ud;function uo(n,e){if(!e)return;const t=n[n.length-1];t&&t.type==="text"?t.value+=e:n.push({type:"text",value:e})}function O_(n){const e=n.trim();if(!e)return{type:"text",value:"{{}}"};const t=da(e);if(t.quantity!==void 0&&Number.isFinite(t.quantity)){const i=t.unit?Fe(t.unit):Fe("piece"),s=i.id??t.unit,a=i.family??void 0;return{type:"amount",value:e,quantity:t.quantity,...s?{unit:s}:{},...a?{family:a}:{}}}const r=Fe(e);return r.id&&r.family?{type:"amount",value:e,unit:r.id,family:r.family}:{type:"amount",value:e}}function In(n){const e=String(n??"");if(!e)return[];const t=[];let r=0;for(;r<e.length;){if(e[r]==="{"&&e[r+1]==="{"){const i=e.indexOf("}}",r+2);if(i===-1){uo(t,e.slice(r));break}const s=e.slice(r+2,i);t.push(O_(s)),r=i+2;continue}if(e[r]==="*"){const i=e.indexOf("*",r+1),s=i===-1?"":e.slice(r+1,i);if(i===-1||!s.trim()||s.includes(`
`)){uo(t,"*"),r+=1;continue}t.push({type:"cue",value:s}),r=i+1;continue}uo(t,e[r]),r+=1}return t}function Sv(n){return n.map(e=>e.type==="amount"?`{{${e.value}}}`:e.type==="cue"?`*${e.value}*`:e.value).join("")}function D_(n,e){const t=fa(n),r=md(t);if(!e)return r;const i=ng(e,t)||(e==="piece"?"":e);return i?`${r} ${i}`:r}function Rv(n,e){return!Number.isFinite(e)||e<=0?n.map(t=>({...t})):n.map(t=>{if(t.type!=="amount"||typeof t.quantity!="number")return{...t};const r=Math.round(t.quantity*e*1e4)/1e4;let i=t.unit,s=r;if(i&&(t.family==="volume"||t.family==="weight")){const u=ig(r,i);s=u.amount,i=u.unit}const a=fa(s);return{type:"amount",value:D_(a,i),quantity:a,...i?{unit:i}:{},...t.family?{family:t.family}:{}}})}J.OBJECT,J.STRING,J.NUMBER,J.NUMBER,J.NUMBER,J.ARRAY,J.STRING,J.ARRAY,J.STRING,J.ARRAY,J.STRING,J.ARRAY,J.OBJECT,J.STRING,J.ARRAY,J.OBJECT,J.STRING,J.STRING,J.NUMBER,J.STRING,J.STRING,J.STRING,J.STRING,J.BOOLEAN,J.ARRAY,J.OBJECT,J.STRING,J.ARRAY,J.OBJECT,J.STRING,J.STRING,J.STRING;const L_=new Set("sauce powder paste seed flake crumb dressing seasoning mix mixture spice herb meat extract sheet stick can jar box bag bottle package container piece cube strip chunk wedge half dough filling topping base blend rub water ball ring round top bottom".split(" ")),V_=new Set(["cheese","extract","leave"]),M_=new Set("powder broth stock sauce paste oil seed vinegar milk butter flour noodle cheese bouillon salt sugar syrup cream wrapper".split(" ")),U_=new Set("thigh breast leg wing drumstick loin tenderloin chop shoulder chuck roast steak fillet filet mince meat rib shank cutlet tender sausage patty link belly brisket round".split(" ")),x_=new Set("chicken beef pork turkey lamb veal duck ham bacon salmon tuna cod shrimp prawn fish tofu sausage scallop halibut tilapia trout crab lobster steak".split(" ")),Nu=new Set("chopped minced diced sliced grated shredded crushed cubed halved quartered torn peeled melted softened chilled cold warm hot cooked uncooked dried fresh freshly finely thinly coarsely roughly large small medium extra heaping packed ground whole boneless skinless unsalted ripe".split(" ")),F_=new Set("another additional about approximately around roughly up least most extra more or first last remaining to every each per than only just other".split(" ")),B_=new Set("the a an your this that these those all both half some any no".split(" ")),j_=/\b(remaining|rest of the|rest of|leftover|reserved)\s+(\w+\s+){0,1}$/i,G_=/\b(pot|saucepan|pan|bowl|kettle)\s+of\s+(\w+\s+){0,2}$|\b(salted|boiling|simmering)\s+$/i,q_=/((?:\d+\s+)?\d+\/\d+|\d*[¼½¾⅓⅔⅛⅜⅝⅞]|\d+(?:\.\d+)?)\s*([a-z]+)?\.?\s+(?:of\s+)?(?:the\s+)?$/i;function Bd(n){return n.normalize("NFD").replace(new RegExp("\\p{M}","gu"),"").toLowerCase()}function Rr(n){return(n.match(/[\p{L}\p{N}]+/gu)??[]).map(Bd)}function $_(n){const e=String(n.name??"").replace(/\([^)]*\)/g," ").split(",")[0],t=new Map,r=(c,u)=>{if(c.length===0)return;const h=c.join(" "),f=t.get(h);(!f||f.rank<u)&&t.set(h,{words:c,rank:u})},i=e.split(/\s+(?:or|and\/or)\s+/i);for(const c of i){const h=Rr(c).map(rn);if(h.length===0)continue;r(h,2);let f=h;for(;f.length>1&&!h.join(" ").endsWith("cream cheese")&&(tg.has(f[f.length-1])||V_.has(f[f.length-1]));)f=f.slice(0,-1),r(f,2);for(let y=1;y<f.length;y++){const R=f.slice(y);R.length===1&&(L_.has(R[0])||R[0].length<3)||r(R,1)}const p=f[f.length-1],g=f.findIndex(y=>x_.has(y));g>=0&&g<f.length-1&&U_.has(p)&&r([f[g]],1)}const s=Rr(i[0]??""),a=s[s.length-1]??"";return{patterns:[...t.values()],key:s.map(rn).join(" "),plural:rn(a)!==a,divided:/\bdivided\b/i.test(`${n.name} ${n.prep??""} ${n.note??""}`)}}function H_(n){const e=[];return n.forEach((t,r)=>{if(t.type!=="amount")for(const i of t.value.matchAll(/[\p{L}\p{N}]+/gu)){const s=Bd(i[0]),a=rn(s);e.push({word:a,plural:a!==s,segment:r,start:i.index,end:i.index+i[0].length})}}),e}function Ou(n,e,t){return e.segment===t.segment&&/^[\s-]+$/.test(n[e.segment].value.slice(e.end,t.start))}function jd(n,e,t){if(typeof e!="number"||typeof n.quantity!="number")return!1;const r=Gd(e,t,n.unit);return r!==null&&Math.abs(r-n.quantity)<=n.quantity*.02}function Gd(n,e,t){const r=Fe(e??"piece").id??e??"piece",i=Fe(t??"piece").id??t??"piece";return r===i?n:ha(n,r,i)}function z_(n,e,t){const r=n[e].value.slice(0,t),i=n[e-1];if((i==null?void 0:i.type)==="amount"&&typeof i.quantity=="number"){const a=Rr(r),c=/^[\s\p{L}\p{N}-]*$/u.test(r),u=a[0]==="of",h=u?a.slice(1).filter(f=>f!=="the"):a;return c&&h.length<=3&&h.every(f=>Nu.has(f))?{amountSegment:e-1,quantity:i.quantity,unit:i.unit,removable:!u}:{removable:!1}}const s=q_.exec(r);if(s&&(!s[2]||Fe(s[2]).id||Nu.has(s[2].toLowerCase()))){const a=da(`${s[1]} ${s[2]??""}`.trim());if(typeof a.quantity=="number")return{quantity:a.quantity,unit:a.unit,removable:!1}}return{removable:!1}}function W_(n,e,t,r){const i=H_(n),s=[];for(let u=0;u<i.length;u++)e.forEach((h,f)=>{for(const{words:p,rank:g}of h.patterns){const y=u+p.length;if(y>i.length||!p.every((O,C)=>i[u+C].word===O))continue;let R=!0;for(let O=u+1;O<y;O++)R&&(R=Ou(n,i[O-1],i[O]));if(!R)continue;const P=i[y];if(P&&M_.has(P.word)&&Ou(n,i[y-1],P))continue;let b=s.find(O=>O.from===u&&O.to===y);b||s.push(b={from:u,to:y,matches:new Map}),b.matches.set(f,Math.max(g,b.matches.get(f)??0))}});s.sort((u,h)=>h.to-h.from-(u.to-u.from)||u.from-h.from);const a=new Set,c=[];for(const u of s){let h=!0;for(let O=u.from;O<u.to;O++)h&&(h=!a.has(O));if(!h)continue;for(let O=u.from;O<u.to;O++)a.add(O);const f=i[u.from],p=i[u.to-1],g=n[f.segment].value.slice(0,f.start);if(p.word==="water"&&G_.test(g))continue;const y=z_(n,f.segment,f.start),R=Math.max(...u.matches.values());let P=[...u.matches].filter(([,O])=>O===R).map(([O])=>O);const b=O=>{const C=P.filter(O);C.length>0&&(P=C)};P.length>1&&b(O=>jd(t[O],y.quantity,y.unit)),P.length>1&&b(O=>e[O].plural===p.plural),P.length>1&&P.every(O=>e[O].key===e[P[0]].key)&&(b(O=>!r.has(O)),P=P.slice(0,1)),P.length===1&&c.push({ingredient:P[0],segment:f.segment,start:f.start,end:p.end,rest:j_.test(g),...y})}return c.sort((u,h)=>u.segment-h.segment||u.start-h.start)}function K_(n,e){var i;const t=n.map(s=>({...s}));for(const s of e){const a=((i=t[s-1])==null?void 0:i.value)??"",c=t[s+1],h=!a.trim()||/[.!?:]\s*$/.test(a)?"The ":B_.has(Rr(a).pop()??"")?"":"the ",f=a&&!/\s$/.test(a)?" ":"";t[s]={type:"text",value:`${f}${h}`},c&&(c.value=c.value.replace(/^\s+/,""))}const r=[];for(const s of t){const a=r[r.length-1];s.type==="text"&&(a==null?void 0:a.type)==="text"?a.value+=s.value:s.value&&r.push(s)}return r}function Y_(n,e){if(!e.removable||e.amountSegment===void 0)return!1;const t=n[e.amountSegment-1];return t?t.type==="amount"||/[([/–—-]\s*$/.test(t.value)?!1:!F_.has(Rr(t.value).pop()??""):!0}function Q_(n){let e=null;for(const{quantity:t,unit:r}of n){if(typeof t!="number")continue;if(!e){e={quantity:t,...r?{unit:r}:{}};continue}const i=Gd(t,r,e.unit);if(i===null)return null;e.quantity+=i}return e}function Pv(n,e){const t=n.map($_),r=new Set,i=e.map(u=>{const h=W_(u,t,n,r);for(const f of h)r.add(f.ingredient);return h}),s=new Set,a=new Set;for(const u of i.flat())typeof u.quantity=="number"&&s.add(u.ingredient),u.rest&&a.add(u.ingredient);const c=new Set;return e.map((u,h)=>{const f=new Map;for(const y of i[h])f.set(y.ingredient,[...f.get(y.ingredient)??[],y]);const p=[],g=new Set;for(const[y,R]of f){const P=!c.has(y);c.add(y);const b=R.filter(C=>typeof C.quantity=="number");if(b.length>0){const C=Q_(b);if(!C)continue;const N=P&&jd(n[y],C.quantity,C.unit);p.push(N?{ingredient:y,mode:"all"}:{ingredient:y,mode:"part",...C}),b.length===1&&Y_(u,b[0])&&g.add(b[0].amountSegment);continue}if(R.some(C=>C.rest)&&!P){p.push({ingredient:y,mode:"rest"});continue}if(!P)continue;const O=s.has(y)||a.has(y)||t[y].divided;p.push({ingredient:y,mode:O?"some":"all"})}return{segments:g.size>0?K_(u,g):u.map(y=>({...y})),uses:p}})}const Du={"¼":.25,"½":.5,"¾":.75,"⅓":1/3,"⅔":2/3,"⅛":.125,"⅜":.375,"⅝":.625,"⅞":.875},J_={one:"1",two:"2",three:"3",four:"4",five:"5",six:"6",seven:"7",eight:"8",nine:"9",ten:"10",eleven:"11",twelve:"12",fifteen:"15",twenty:"20",thirty:"30",forty:"40","forty-five":"45",fifty:"50",sixty:"60",ninety:"90"},Lu=String.raw`(?:\d+\s+\d+\/\d+|\d+\/\d+|\d*[¼½¾⅓⅔⅛⅜⅝⅞]|\d+(?:\.\d+)?)`;function Vu(n){return n.replace(/\b(?:half|1\/2|½) an? hour\b/gi,"30 minutes").replace(/\b(?:an?|one) hour and a half\b/gi,"90 minutes").replace(/\ban? (hour|minute|day|week)\b/gi,"1 $1").replace(/\b[a-z]+(?:-five)?\b/gi,e=>J_[e.toLowerCase()]??e)}function Mu(n){const e=n.trim(),t=/^(\d+)\s+(\d+)\/(\d+)$/.exec(e);if(t)return Number(t[1])+Number(t[2])/Number(t[3]);const r=/^(\d+)\/(\d+)$/.exec(e);if(r)return Number(r[1])/Number(r[2]);const i=e[e.length-1];return i in Du?Number(e.slice(0,-1)||0)+Du[i]:Number(e)}const X_=new Set("this that these those with from into your them they will have been when then than the and for you can not but its it are was too also just very make makes made keep keeps sure step".split(" "));function Uu(n){return(n.toLowerCase().match(new RegExp("\\p{L}{3,}","gu"))??[]).filter(e=>!X_.has(e)).map(e=>e.replace(/(?:ing|edly|ed|ly|es|s|e)$/,"")).filter(e=>e.length>1)}function Cv(n,e){const t=[...new Set(Uu(n))];if(t.length===0)return!1;const r=new Set(Uu(e));if(t.filter(a=>r.has(a)).length/t.length<.7)return!1;const s=new Set([...Vu(e).matchAll(new RegExp(Lu,"g"))].map(([a])=>Mu(a)));return[...Vu(n).matchAll(new RegExp(Lu,"g"))].every(([a])=>s.has(Mu(a)))}function Ti(n){return typeof n=="string"?n.trim():""}function Z_(n){const e={};for(const[t,r]of Object.entries(n??{})){const i=Ti(r==null?void 0:r.displayName);i&&(e[t]={...r,key:Ti(r.key)||t,name:Ti(r.name)||i.toLowerCase(),aisle:Ti(r.aisle)||"Other",amountText:typeof r.amountText=="string"?r.amountText:"",sourceRecipeIds:Array.isArray(r.sourceRecipeIds)?r.sourceRecipeIds:[],sourceBreakdown:Array.isArray(r.sourceBreakdown)?r.sourceBreakdown:[],isPantryStaple:r.isPantryStaple===!0,pantrySweepReviewed:r.pantrySweepReviewed===!0,isPantrySkipped:r.isPantrySkipped===!0,isChecked:r.isChecked===!0,isManual:r.isManual===!0})}return e}new Set("a an of the or such as about plus more unsalted salted boneless skinless skin on bone in extra virgin lean organic ripe raw cooked uncooked frozen canned can jarred jar bag package bottle low sodium reduced lowfat nonfat fat full plain unsweetened all purpose ap good quality store bought homemade prepared cold hot warm thick thin cut bite sized size long short grain flat curly regular pure natural fine coarse cracked squeezed toasted sharp mild aged granulated heaping scant handful pinch your favorite".split(" "));new Set("pasta noodle cheese lettuce steak fillet filet seasoning bread mushroom squash pepper rice loaf".split(" "));new Set("salt pepper black white kosher sea table ground freshly fresh cracked coarse fine flaky and to taste each".split(" "));new Set("water ice cube cubed cold warm hot boiling lukewarm tap filtered pasta cooking reserved room temperature starchy".split(" "));function wi(n){if(!Array.isArray(n)||n.length===0)return[];const e=new Set,t=[];for(const r of n){const i=typeof r=="string"?r.trim():"";if(!i)continue;const s=i.toLowerCase();e.has(s)||(e.add(s),t.push(i))}return t}function xu(n){if(typeof n=="string")return n.trim();if(n&&typeof n=="object"&&"name"in n){const e=n.name;return typeof e=="string"?e.trim():""}return""}function ey(n){var b,O,C;const e=n.cookingLayout,t=!!(e&&e.ingredientGroups.length>0&&e.stepPhases.length>0),r=[(b=n.images)==null?void 0:b[0],n.finishedImage,n.sourceImage].map(N=>typeof N=="string"?N.trim():"").find(Boolean),i=typeof(e==null?void 0:e.activeMinutes)=="number"&&Number.isFinite(e.activeMinutes)?e.activeMinutes:typeof n.prepTime=="number"&&Number.isFinite(n.prepTime)?n.prepTime:void 0,s=(typeof n.prepTime=="number"&&Number.isFinite(n.prepTime)?n.prepTime:0)+(typeof n.cookTime=="number"&&Number.isFinite(n.cookTime)?n.cookTime:0),a=typeof n.prepTime=="number"&&Number.isFinite(n.prepTime)||typeof n.cookTime=="number"&&Number.isFinite(n.cookTime),c=typeof(e==null?void 0:e.totalMinutes)=="number"&&Number.isFinite(e.totalMinutes)?e.totalMinutes:a?s:void 0,u=wi((O=e==null?void 0:e.equipment)!=null&&O.length?e.equipment:n.equipment),h=wi((C=e==null?void 0:e.tags)!=null&&C.length?e.tags:n.tags),f=t?e.ingredientGroups.flatMap(N=>Array.isArray(N==null?void 0:N.items)?N.items.map(xu):[]):Array.isArray(n.ingredients)?n.ingredients.map(xu):[],p=wi(f.filter(Boolean).map(N=>N.toLowerCase())),g=wi(e==null?void 0:e.allergens),y=n.normalizationStatus??(t?"complete":"idle"),R=n.updatedAt??n.normalizedAt??n.createdAt??"",P=Ed(n.protein);return{id:n.id,title:n.title,...n.thumbUrl?{thumbUrl:n.thumbUrl}:{},...r?{imageUrl:r}:{},protein:P,...i!==void 0?{activeMinutes:i}:{},...c!==void 0?{totalMinutes:c}:{},equipment:u,tags:h,ingredientNames:p,allergens:g,hasCookingLayout:t,normalizationStatus:y,updatedAt:R}}/**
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
 */const ty=()=>{};var Fu={};/**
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
 */const qd=function(n){const e=[];let t=0;for(let r=0;r<n.length;r++){let i=n.charCodeAt(r);i<128?e[t++]=i:i<2048?(e[t++]=i>>6|192,e[t++]=i&63|128):(i&64512)===55296&&r+1<n.length&&(n.charCodeAt(r+1)&64512)===56320?(i=65536+((i&1023)<<10)+(n.charCodeAt(++r)&1023),e[t++]=i>>18|240,e[t++]=i>>12&63|128,e[t++]=i>>6&63|128,e[t++]=i&63|128):(e[t++]=i>>12|224,e[t++]=i>>6&63|128,e[t++]=i&63|128)}return e},ny=function(n){const e=[];let t=0,r=0;for(;t<n.length;){const i=n[t++];if(i<128)e[r++]=String.fromCharCode(i);else if(i>191&&i<224){const s=n[t++];e[r++]=String.fromCharCode((i&31)<<6|s&63)}else if(i>239&&i<365){const s=n[t++],a=n[t++],c=n[t++],u=((i&7)<<18|(s&63)<<12|(a&63)<<6|c&63)-65536;e[r++]=String.fromCharCode(55296+(u>>10)),e[r++]=String.fromCharCode(56320+(u&1023))}else{const s=n[t++],a=n[t++];e[r++]=String.fromCharCode((i&15)<<12|(s&63)<<6|a&63)}}return e.join("")},$d={byteToCharMap_:null,charToByteMap_:null,byteToCharMapWebSafe_:null,charToByteMapWebSafe_:null,ENCODED_VALS_BASE:"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789",get ENCODED_VALS(){return this.ENCODED_VALS_BASE+"+/="},get ENCODED_VALS_WEBSAFE(){return this.ENCODED_VALS_BASE+"-_."},HAS_NATIVE_SUPPORT:typeof atob=="function",encodeByteArray(n,e){if(!Array.isArray(n))throw Error("encodeByteArray takes an array as a parameter");this.init_();const t=e?this.byteToCharMapWebSafe_:this.byteToCharMap_,r=[];for(let i=0;i<n.length;i+=3){const s=n[i],a=i+1<n.length,c=a?n[i+1]:0,u=i+2<n.length,h=u?n[i+2]:0,f=s>>2,p=(s&3)<<4|c>>4;let g=(c&15)<<2|h>>6,y=h&63;u||(y=64,a||(g=64)),r.push(t[f],t[p],t[g],t[y])}return r.join("")},encodeString(n,e){return this.HAS_NATIVE_SUPPORT&&!e?btoa(n):this.encodeByteArray(qd(n),e)},decodeString(n,e){return this.HAS_NATIVE_SUPPORT&&!e?atob(n):ny(this.decodeStringToByteArray(n,e))},decodeStringToByteArray(n,e){this.init_();const t=e?this.charToByteMapWebSafe_:this.charToByteMap_,r=[];for(let i=0;i<n.length;){const s=t[n.charAt(i++)],c=i<n.length?t[n.charAt(i)]:0;++i;const h=i<n.length?t[n.charAt(i)]:64;++i;const p=i<n.length?t[n.charAt(i)]:64;if(++i,s==null||c==null||h==null||p==null)throw new ry;const g=s<<2|c>>4;if(r.push(g),h!==64){const y=c<<4&240|h>>2;if(r.push(y),p!==64){const R=h<<6&192|p;r.push(R)}}}return r},init_(){if(!this.byteToCharMap_){this.byteToCharMap_={},this.charToByteMap_={},this.byteToCharMapWebSafe_={},this.charToByteMapWebSafe_={};for(let n=0;n<this.ENCODED_VALS.length;n++)this.byteToCharMap_[n]=this.ENCODED_VALS.charAt(n),this.charToByteMap_[this.byteToCharMap_[n]]=n,this.byteToCharMapWebSafe_[n]=this.ENCODED_VALS_WEBSAFE.charAt(n),this.charToByteMapWebSafe_[this.byteToCharMapWebSafe_[n]]=n,n>=this.ENCODED_VALS_BASE.length&&(this.charToByteMap_[this.ENCODED_VALS_WEBSAFE.charAt(n)]=n,this.charToByteMapWebSafe_[this.ENCODED_VALS.charAt(n)]=n)}}};class ry extends Error{constructor(){super(...arguments),this.name="DecodeBase64StringError"}}const iy=function(n){const e=qd(n);return $d.encodeByteArray(e,!0)},Wi=function(n){return iy(n).replace(/\./g,"")},Hd=function(n){try{return $d.decodeString(n,!0)}catch(e){console.error("base64Decode failed: ",e)}return null};/**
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
 */function sy(){if(typeof self<"u")return self;if(typeof window<"u")return window;if(typeof global<"u")return global;throw new Error("Unable to locate global object.")}/**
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
 */const oy=()=>sy().__FIREBASE_DEFAULTS__,ay=()=>{if(typeof process>"u"||typeof Fu>"u")return;const n=Fu.__FIREBASE_DEFAULTS__;if(n)return JSON.parse(n)},cy=()=>{if(typeof document>"u")return;let n;try{n=document.cookie.match(/__FIREBASE_DEFAULTS__=([^;]+)/)}catch{return}const e=n&&Hd(n[1]);return e&&JSON.parse(e)},_s=()=>{try{return ty()||oy()||ay()||cy()}catch(n){console.info(`Unable to get __FIREBASE_DEFAULTS__ due to: ${n}`);return}},zd=n=>{var e,t;return(t=(e=_s())==null?void 0:e.emulatorHosts)==null?void 0:t[n]},ly=n=>{const e=zd(n);if(!e)return;const t=e.lastIndexOf(":");if(t<=0||t+1===e.length)throw new Error(`Invalid host ${e} with no separate hostname and port!`);const r=parseInt(e.substring(t+1),10);return e[0]==="["?[e.substring(1,t-1),r]:[e.substring(0,t),r]},Wd=()=>{var n;return(n=_s())==null?void 0:n.config},Kd=n=>{var e;return(e=_s())==null?void 0:e[`_${n}`]};/**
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
 */class uy{constructor(){this.reject=()=>{},this.resolve=()=>{},this.promise=new Promise((e,t)=>{this.resolve=e,this.reject=t})}wrapCallback(e){return(t,r)=>{t?this.reject(t):this.resolve(r),typeof e=="function"&&(this.promise.catch(()=>{}),e.length===1?e(t):e(t,r))}}}/**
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
 */function Gn(n){try{return(n.startsWith("http://")||n.startsWith("https://")?new URL(n).hostname:n).endsWith(".cloudworkstations.dev")}catch{return!1}}async function Yd(n){return(await fetch(n,{credentials:"include"})).ok}/**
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
 */function hy(n,e){if(n.uid)throw new Error('The "uid" field is no longer supported by mockUserToken. Please use "sub" instead for Firebase Auth User ID.');const t={alg:"none",type:"JWT"},r=e||"demo-project",i=n.iat||0,s=n.sub||n.user_id;if(!s)throw new Error("mockUserToken must contain 'sub' or 'user_id' field!");const a={iss:`https://securetoken.google.com/${r}`,aud:r,iat:i,exp:i+3600,auth_time:i,sub:s,user_id:s,firebase:{sign_in_provider:"custom",identities:{}},...n};return[Wi(JSON.stringify(t)),Wi(JSON.stringify(a)),""].join(".")}const Ir={};function dy(){const n={prod:[],emulator:[]};for(const e of Object.keys(Ir))Ir[e]?n.emulator.push(e):n.prod.push(e);return n}function fy(n){let e=document.getElementById(n),t=!1;return e||(e=document.createElement("div"),e.setAttribute("id",n),t=!0),{created:t,element:e}}let Bu=!1;function Qd(n,e){if(typeof window>"u"||typeof document>"u"||!Gn(window.location.host)||Ir[n]===e||Ir[n]||Bu)return;Ir[n]=e;function t(g){return`__firebase__banner__${g}`}const r="__firebase__banner",s=dy().prod.length>0;function a(){const g=document.getElementById(r);g&&g.remove()}function c(g){g.style.display="flex",g.style.background="#7faaf0",g.style.position="fixed",g.style.bottom="5px",g.style.left="5px",g.style.padding=".5em",g.style.borderRadius="5px",g.style.alignItems="center"}function u(g,y){g.setAttribute("width","24"),g.setAttribute("id",y),g.setAttribute("height","24"),g.setAttribute("viewBox","0 0 24 24"),g.setAttribute("fill","none"),g.style.marginLeft="-6px"}function h(){const g=document.createElement("span");return g.style.cursor="pointer",g.style.marginLeft="16px",g.style.fontSize="24px",g.innerHTML=" &times;",g.onclick=()=>{Bu=!0,a()},g}function f(g,y){g.setAttribute("id",y),g.innerText="Learn more",g.href="https://firebase.google.com/docs/studio/preview-apps#preview-backend",g.setAttribute("target","__blank"),g.style.paddingLeft="5px",g.style.textDecoration="underline"}function p(){const g=fy(r),y=t("text"),R=document.getElementById(y)||document.createElement("span"),P=t("learnmore"),b=document.getElementById(P)||document.createElement("a"),O=t("preprendIcon"),C=document.getElementById(O)||document.createElementNS("http://www.w3.org/2000/svg","svg");if(g.created){const N=g.element;c(N),f(b,P);const V=h();u(C,O),N.append(C,R,b,V),document.body.appendChild(N)}s?(R.innerText="Preview backend disconnected.",C.innerHTML=`<g clip-path="url(#clip0_6013_33858)">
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
</defs>`,R.innerText="Preview backend running in this workspace."),R.setAttribute("id",y)}document.readyState==="loading"?window.addEventListener("DOMContentLoaded",p):p()}/**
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
 */function Pe(){return typeof navigator<"u"&&typeof navigator.userAgent=="string"?navigator.userAgent:""}function py(){return typeof window<"u"&&!!(window.cordova||window.phonegap||window.PhoneGap)&&/ios|iphone|ipod|ipad|android|blackberry|iemobile/i.test(Pe())}function my(){var e;const n=(e=_s())==null?void 0:e.forceEnvironment;if(n==="node")return!0;if(n==="browser")return!1;try{return Object.prototype.toString.call(global.process)==="[object process]"}catch{return!1}}function gy(){return typeof navigator<"u"&&navigator.userAgent==="Cloudflare-Workers"}function _y(){const n=typeof chrome=="object"?chrome.runtime:typeof browser=="object"?browser.runtime:void 0;return typeof n=="object"&&n.id!==void 0}function yy(){return typeof navigator=="object"&&navigator.product==="ReactNative"}function Ey(){const n=Pe();return n.indexOf("MSIE ")>=0||n.indexOf("Trident/")>=0}function Iy(){return!my()&&!!navigator.userAgent&&navigator.userAgent.includes("Safari")&&!navigator.userAgent.includes("Chrome")}function Ty(){try{return typeof indexedDB=="object"}catch{return!1}}function wy(){return new Promise((n,e)=>{try{let t=!0;const r="validate-browser-context-for-indexeddb-analytics-module",i=self.indexedDB.open(r);i.onsuccess=()=>{i.result.close(),t||self.indexedDB.deleteDatabase(r),n(!0)},i.onupgradeneeded=()=>{t=!1},i.onerror=()=>{var s;e(((s=i.error)==null?void 0:s.message)||"")}}catch(t){e(t)}})}/**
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
 */const Ay="FirebaseError";class yt extends Error{constructor(e,t,r){super(t),this.code=e,this.customData=r,this.name=Ay,Object.setPrototypeOf(this,yt.prototype),Error.captureStackTrace&&Error.captureStackTrace(this,Ur.prototype.create)}}class Ur{constructor(e,t,r){this.service=e,this.serviceName=t,this.errors=r}create(e,...t){const r=t[0]||{},i=`${this.service}/${e}`,s=this.errors[e],a=s?by(s,r):"Error",c=`${this.serviceName}: ${a} (${i}).`;return new yt(i,c,r)}}function by(n,e){return n.replace(vy,(t,r)=>{const i=e[r];return i!=null?String(i):`<${r}?>`})}const vy=/\{\$([^}]+)}/g;function Sy(n){for(const e in n)if(Object.prototype.hasOwnProperty.call(n,e))return!1;return!0}function sn(n,e){if(n===e)return!0;const t=Object.keys(n),r=Object.keys(e);for(const i of t){if(!r.includes(i))return!1;const s=n[i],a=e[i];if(ju(s)&&ju(a)){if(!sn(s,a))return!1}else if(s!==a)return!1}for(const i of r)if(!t.includes(i))return!1;return!0}function ju(n){return n!==null&&typeof n=="object"}/**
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
 */function xr(n){const e=[];for(const[t,r]of Object.entries(n))Array.isArray(r)?r.forEach(i=>{e.push(encodeURIComponent(t)+"="+encodeURIComponent(i))}):e.push(encodeURIComponent(t)+"="+encodeURIComponent(r));return e.length?"&"+e.join("&"):""}function Ry(n,e){const t=new Py(n,e);return t.subscribe.bind(t)}class Py{constructor(e,t){this.observers=[],this.unsubscribes=[],this.observerCount=0,this.task=Promise.resolve(),this.finalized=!1,this.onNoObservers=t,this.task.then(()=>{e(this)}).catch(r=>{this.error(r)})}next(e){this.forEachObserver(t=>{t.next(e)})}error(e){this.forEachObserver(t=>{t.error(e)}),this.close(e)}complete(){this.forEachObserver(e=>{e.complete()}),this.close()}subscribe(e,t,r){let i;if(e===void 0&&t===void 0&&r===void 0)throw new Error("Missing Observer.");Cy(e,["next","error","complete"])?i=e:i={next:e,error:t,complete:r},i.next===void 0&&(i.next=ho),i.error===void 0&&(i.error=ho),i.complete===void 0&&(i.complete=ho);const s=this.unsubscribeOne.bind(this,this.observers.length);return this.finalized&&this.task.then(()=>{try{this.finalError?i.error(this.finalError):i.complete()}catch{}}),this.observers.push(i),s}unsubscribeOne(e){this.observers===void 0||this.observers[e]===void 0||(delete this.observers[e],this.observerCount-=1,this.observerCount===0&&this.onNoObservers!==void 0&&this.onNoObservers(this))}forEachObserver(e){if(!this.finalized)for(let t=0;t<this.observers.length;t++)this.sendOne(t,e)}sendOne(e,t){this.task.then(()=>{if(this.observers!==void 0&&this.observers[e]!==void 0)try{t(this.observers[e])}catch(r){typeof console<"u"&&console.error&&console.error(r)}})}close(e){this.finalized||(this.finalized=!0,e!==void 0&&(this.finalError=e),this.task.then(()=>{this.observers=void 0,this.onNoObservers=void 0}))}}function Cy(n,e){if(typeof n!="object"||n===null)return!1;for(const t of e)if(t in n&&typeof n[t]=="function")return!0;return!1}function ho(){}/**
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
 */function de(n){return n&&n._delegate?n._delegate:n}class on{constructor(e,t,r){this.name=e,this.instanceFactory=t,this.type=r,this.multipleInstances=!1,this.serviceProps={},this.instantiationMode="LAZY",this.onInstanceCreated=null}setInstantiationMode(e){return this.instantiationMode=e,this}setMultipleInstances(e){return this.multipleInstances=e,this}setServiceProps(e){return this.serviceProps=e,this}setInstanceCreatedCallback(e){return this.onInstanceCreated=e,this}}/**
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
 */const en="[DEFAULT]";/**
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
 */class ky{constructor(e,t){this.name=e,this.container=t,this.component=null,this.instances=new Map,this.instancesDeferred=new Map,this.instancesOptions=new Map,this.onInitCallbacks=new Map}get(e){const t=this.normalizeInstanceIdentifier(e);if(!this.instancesDeferred.has(t)){const r=new uy;if(this.instancesDeferred.set(t,r),this.isInitialized(t)||this.shouldAutoInitialize())try{const i=this.getOrInitializeService({instanceIdentifier:t});i&&r.resolve(i)}catch{}}return this.instancesDeferred.get(t).promise}getImmediate(e){const t=this.normalizeInstanceIdentifier(e==null?void 0:e.identifier),r=(e==null?void 0:e.optional)??!1;if(this.isInitialized(t)||this.shouldAutoInitialize())try{return this.getOrInitializeService({instanceIdentifier:t})}catch(i){if(r)return null;throw i}else{if(r)return null;throw Error(`Service ${this.name} is not available`)}}getComponent(){return this.component}setComponent(e){if(e.name!==this.name)throw Error(`Mismatching Component ${e.name} for Provider ${this.name}.`);if(this.component)throw Error(`Component for ${this.name} has already been provided`);if(this.component=e,!!this.shouldAutoInitialize()){if(Oy(e))try{this.getOrInitializeService({instanceIdentifier:en})}catch{}for(const[t,r]of this.instancesDeferred.entries()){const i=this.normalizeInstanceIdentifier(t);try{const s=this.getOrInitializeService({instanceIdentifier:i});r.resolve(s)}catch{}}}}clearInstance(e=en){this.instancesDeferred.delete(e),this.instancesOptions.delete(e),this.instances.delete(e)}async delete(){const e=Array.from(this.instances.values());await Promise.all([...e.filter(t=>"INTERNAL"in t).map(t=>t.INTERNAL.delete()),...e.filter(t=>"_delete"in t).map(t=>t._delete())])}isComponentSet(){return this.component!=null}isInitialized(e=en){return this.instances.has(e)}getOptions(e=en){return this.instancesOptions.get(e)||{}}initialize(e={}){const{options:t={}}=e,r=this.normalizeInstanceIdentifier(e.instanceIdentifier);if(this.isInitialized(r))throw Error(`${this.name}(${r}) has already been initialized`);if(!this.isComponentSet())throw Error(`Component ${this.name} has not been registered yet`);const i=this.getOrInitializeService({instanceIdentifier:r,options:t});for(const[s,a]of this.instancesDeferred.entries()){const c=this.normalizeInstanceIdentifier(s);r===c&&a.resolve(i)}return i}onInit(e,t){const r=this.normalizeInstanceIdentifier(t),i=this.onInitCallbacks.get(r)??new Set;i.add(e),this.onInitCallbacks.set(r,i);const s=this.instances.get(r);return s&&e(s,r),()=>{i.delete(e)}}invokeOnInitCallbacks(e,t){const r=this.onInitCallbacks.get(t);if(r)for(const i of r)try{i(e,t)}catch{}}getOrInitializeService({instanceIdentifier:e,options:t={}}){let r=this.instances.get(e);if(!r&&this.component&&(r=this.component.instanceFactory(this.container,{instanceIdentifier:Ny(e),options:t}),this.instances.set(e,r),this.instancesOptions.set(e,t),this.invokeOnInitCallbacks(r,e),this.component.onInstanceCreated))try{this.component.onInstanceCreated(this.container,e,r)}catch{}return r||null}normalizeInstanceIdentifier(e=en){return this.component?this.component.multipleInstances?e:en:e}shouldAutoInitialize(){return!!this.component&&this.component.instantiationMode!=="EXPLICIT"}}function Ny(n){return n===en?void 0:n}function Oy(n){return n.instantiationMode==="EAGER"}/**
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
 */class Dy{constructor(e){this.name=e,this.providers=new Map}addComponent(e){const t=this.getProvider(e.name);if(t.isComponentSet())throw new Error(`Component ${e.name} has already been registered with ${this.name}`);t.setComponent(e)}addOrOverwriteComponent(e){this.getProvider(e.name).isComponentSet()&&this.providers.delete(e.name),this.addComponent(e)}getProvider(e){if(this.providers.has(e))return this.providers.get(e);const t=new ky(e,this);return this.providers.set(e,t),t}getProviders(){return Array.from(this.providers.values())}}/**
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
 */var W;(function(n){n[n.DEBUG=0]="DEBUG",n[n.VERBOSE=1]="VERBOSE",n[n.INFO=2]="INFO",n[n.WARN=3]="WARN",n[n.ERROR=4]="ERROR",n[n.SILENT=5]="SILENT"})(W||(W={}));const Ly={debug:W.DEBUG,verbose:W.VERBOSE,info:W.INFO,warn:W.WARN,error:W.ERROR,silent:W.SILENT},Vy=W.INFO,My={[W.DEBUG]:"log",[W.VERBOSE]:"log",[W.INFO]:"info",[W.WARN]:"warn",[W.ERROR]:"error"},Uy=(n,e,...t)=>{if(e<n.logLevel)return;const r=new Date().toISOString(),i=My[e];if(i)console[i](`[${r}]  ${n.name}:`,...t);else throw new Error(`Attempted to log a message with an invalid logType (value: ${e})`)};class _a{constructor(e){this.name=e,this._logLevel=Vy,this._logHandler=Uy,this._userLogHandler=null}get logLevel(){return this._logLevel}set logLevel(e){if(!(e in W))throw new TypeError(`Invalid value "${e}" assigned to \`logLevel\``);this._logLevel=e}setLogLevel(e){this._logLevel=typeof e=="string"?Ly[e]:e}get logHandler(){return this._logHandler}set logHandler(e){if(typeof e!="function")throw new TypeError("Value assigned to `logHandler` must be a function");this._logHandler=e}get userLogHandler(){return this._userLogHandler}set userLogHandler(e){this._userLogHandler=e}debug(...e){this._userLogHandler&&this._userLogHandler(this,W.DEBUG,...e),this._logHandler(this,W.DEBUG,...e)}log(...e){this._userLogHandler&&this._userLogHandler(this,W.VERBOSE,...e),this._logHandler(this,W.VERBOSE,...e)}info(...e){this._userLogHandler&&this._userLogHandler(this,W.INFO,...e),this._logHandler(this,W.INFO,...e)}warn(...e){this._userLogHandler&&this._userLogHandler(this,W.WARN,...e),this._logHandler(this,W.WARN,...e)}error(...e){this._userLogHandler&&this._userLogHandler(this,W.ERROR,...e),this._logHandler(this,W.ERROR,...e)}}const xy=(n,e)=>e.some(t=>n instanceof t);let Gu,qu;function Fy(){return Gu||(Gu=[IDBDatabase,IDBObjectStore,IDBIndex,IDBCursor,IDBTransaction])}function By(){return qu||(qu=[IDBCursor.prototype.advance,IDBCursor.prototype.continue,IDBCursor.prototype.continuePrimaryKey])}const Jd=new WeakMap,Vo=new WeakMap,Xd=new WeakMap,fo=new WeakMap,ya=new WeakMap;function jy(n){const e=new Promise((t,r)=>{const i=()=>{n.removeEventListener("success",s),n.removeEventListener("error",a)},s=()=>{t(Nt(n.result)),i()},a=()=>{r(n.error),i()};n.addEventListener("success",s),n.addEventListener("error",a)});return e.then(t=>{t instanceof IDBCursor&&Jd.set(t,n)}).catch(()=>{}),ya.set(e,n),e}function Gy(n){if(Vo.has(n))return;const e=new Promise((t,r)=>{const i=()=>{n.removeEventListener("complete",s),n.removeEventListener("error",a),n.removeEventListener("abort",a)},s=()=>{t(),i()},a=()=>{r(n.error||new DOMException("AbortError","AbortError")),i()};n.addEventListener("complete",s),n.addEventListener("error",a),n.addEventListener("abort",a)});Vo.set(n,e)}let Mo={get(n,e,t){if(n instanceof IDBTransaction){if(e==="done")return Vo.get(n);if(e==="objectStoreNames")return n.objectStoreNames||Xd.get(n);if(e==="store")return t.objectStoreNames[1]?void 0:t.objectStore(t.objectStoreNames[0])}return Nt(n[e])},set(n,e,t){return n[e]=t,!0},has(n,e){return n instanceof IDBTransaction&&(e==="done"||e==="store")?!0:e in n}};function qy(n){Mo=n(Mo)}function $y(n){return n===IDBDatabase.prototype.transaction&&!("objectStoreNames"in IDBTransaction.prototype)?function(e,...t){const r=n.call(po(this),e,...t);return Xd.set(r,e.sort?e.sort():[e]),Nt(r)}:By().includes(n)?function(...e){return n.apply(po(this),e),Nt(Jd.get(this))}:function(...e){return Nt(n.apply(po(this),e))}}function Hy(n){return typeof n=="function"?$y(n):(n instanceof IDBTransaction&&Gy(n),xy(n,Fy())?new Proxy(n,Mo):n)}function Nt(n){if(n instanceof IDBRequest)return jy(n);if(fo.has(n))return fo.get(n);const e=Hy(n);return e!==n&&(fo.set(n,e),ya.set(e,n)),e}const po=n=>ya.get(n);function zy(n,e,{blocked:t,upgrade:r,blocking:i,terminated:s}={}){const a=indexedDB.open(n,e),c=Nt(a);return r&&a.addEventListener("upgradeneeded",u=>{r(Nt(a.result),u.oldVersion,u.newVersion,Nt(a.transaction),u)}),t&&a.addEventListener("blocked",u=>t(u.oldVersion,u.newVersion,u)),c.then(u=>{s&&u.addEventListener("close",()=>s()),i&&u.addEventListener("versionchange",h=>i(h.oldVersion,h.newVersion,h))}).catch(()=>{}),c}const Wy=["get","getKey","getAll","getAllKeys","count"],Ky=["put","add","delete","clear"],mo=new Map;function $u(n,e){if(!(n instanceof IDBDatabase&&!(e in n)&&typeof e=="string"))return;if(mo.get(e))return mo.get(e);const t=e.replace(/FromIndex$/,""),r=e!==t,i=Ky.includes(t);if(!(t in(r?IDBIndex:IDBObjectStore).prototype)||!(i||Wy.includes(t)))return;const s=async function(a,...c){const u=this.transaction(a,i?"readwrite":"readonly");let h=u.store;return r&&(h=h.index(c.shift())),(await Promise.all([h[t](...c),i&&u.done]))[0]};return mo.set(e,s),s}qy(n=>({...n,get:(e,t,r)=>$u(e,t)||n.get(e,t,r),has:(e,t)=>!!$u(e,t)||n.has(e,t)}));/**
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
 */class Yy{constructor(e){this.container=e}getPlatformInfoString(){return this.container.getProviders().map(t=>{if(Qy(t)){const r=t.getImmediate();return`${r.library}/${r.version}`}else return null}).filter(t=>t).join(" ")}}function Qy(n){const e=n.getComponent();return(e==null?void 0:e.type)==="VERSION"}const Uo="@firebase/app",Hu="0.14.6";/**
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
 */const pt=new _a("@firebase/app"),Jy="@firebase/app-compat",Xy="@firebase/analytics-compat",Zy="@firebase/analytics",eE="@firebase/app-check-compat",tE="@firebase/app-check",nE="@firebase/auth",rE="@firebase/auth-compat",iE="@firebase/database",sE="@firebase/data-connect",oE="@firebase/database-compat",aE="@firebase/functions",cE="@firebase/functions-compat",lE="@firebase/installations",uE="@firebase/installations-compat",hE="@firebase/messaging",dE="@firebase/messaging-compat",fE="@firebase/performance",pE="@firebase/performance-compat",mE="@firebase/remote-config",gE="@firebase/remote-config-compat",_E="@firebase/storage",yE="@firebase/storage-compat",EE="@firebase/firestore",IE="@firebase/ai",TE="@firebase/firestore-compat",wE="firebase",AE="12.6.0";/**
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
 */const xo="[DEFAULT]",bE={[Uo]:"fire-core",[Jy]:"fire-core-compat",[Zy]:"fire-analytics",[Xy]:"fire-analytics-compat",[tE]:"fire-app-check",[eE]:"fire-app-check-compat",[nE]:"fire-auth",[rE]:"fire-auth-compat",[iE]:"fire-rtdb",[sE]:"fire-data-connect",[oE]:"fire-rtdb-compat",[aE]:"fire-fn",[cE]:"fire-fn-compat",[lE]:"fire-iid",[uE]:"fire-iid-compat",[hE]:"fire-fcm",[dE]:"fire-fcm-compat",[fE]:"fire-perf",[pE]:"fire-perf-compat",[mE]:"fire-rc",[gE]:"fire-rc-compat",[_E]:"fire-gcs",[yE]:"fire-gcs-compat",[EE]:"fire-fst",[TE]:"fire-fst-compat",[IE]:"fire-vertex","fire-js":"fire-js",[wE]:"fire-js-all"};/**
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
 */const Pr=new Map,vE=new Map,Fo=new Map;function zu(n,e){try{n.container.addComponent(e)}catch(t){pt.debug(`Component ${e.name} failed to register with FirebaseApp ${n.name}`,t)}}function Vn(n){const e=n.name;if(Fo.has(e))return pt.debug(`There were multiple attempts to register component ${e}.`),!1;Fo.set(e,n);for(const t of Pr.values())zu(t,n);for(const t of vE.values())zu(t,n);return!0}function Ea(n,e){const t=n.container.getProvider("heartbeat").getImmediate({optional:!0});return t&&t.triggerHeartbeat(),n.container.getProvider(e)}function Ge(n){return n==null?!1:n.settings!==void 0}/**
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
 */const SE={"no-app":"No Firebase App '{$appName}' has been created - call initializeApp() first","bad-app-name":"Illegal App name: '{$appName}'","duplicate-app":"Firebase App named '{$appName}' already exists with different options or config","app-deleted":"Firebase App named '{$appName}' already deleted","server-app-deleted":"Firebase Server App has been deleted","no-options":"Need to provide options, when not being deployed to hosting via source.","invalid-app-argument":"firebase.{$appName}() takes either no argument or a Firebase App instance.","invalid-log-argument":"First argument to `onLog` must be null or a function.","idb-open":"Error thrown when opening IndexedDB. Original error: {$originalErrorMessage}.","idb-get":"Error thrown when reading from IndexedDB. Original error: {$originalErrorMessage}.","idb-set":"Error thrown when writing to IndexedDB. Original error: {$originalErrorMessage}.","idb-delete":"Error thrown when deleting from IndexedDB. Original error: {$originalErrorMessage}.","finalization-registry-not-supported":"FirebaseServerApp deleteOnDeref field defined but the JS runtime does not support FinalizationRegistry.","invalid-server-app-environment":"FirebaseServerApp is not for use in browser environments."},Ot=new Ur("app","Firebase",SE);/**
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
 */class RE{constructor(e,t,r){this._isDeleted=!1,this._options={...e},this._config={...t},this._name=t.name,this._automaticDataCollectionEnabled=t.automaticDataCollectionEnabled,this._container=r,this.container.addComponent(new on("app",()=>this,"PUBLIC"))}get automaticDataCollectionEnabled(){return this.checkDestroyed(),this._automaticDataCollectionEnabled}set automaticDataCollectionEnabled(e){this.checkDestroyed(),this._automaticDataCollectionEnabled=e}get name(){return this.checkDestroyed(),this._name}get options(){return this.checkDestroyed(),this._options}get config(){return this.checkDestroyed(),this._config}get container(){return this._container}get isDeleted(){return this._isDeleted}set isDeleted(e){this._isDeleted=e}checkDestroyed(){if(this.isDeleted)throw Ot.create("app-deleted",{appName:this._name})}}/**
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
 */const qn=AE;function Ia(n,e={}){let t=n;typeof e!="object"&&(e={name:e});const r={name:xo,automaticDataCollectionEnabled:!0,...e},i=r.name;if(typeof i!="string"||!i)throw Ot.create("bad-app-name",{appName:String(i)});if(t||(t=Wd()),!t)throw Ot.create("no-options");const s=Pr.get(i);if(s){if(sn(t,s.options)&&sn(r,s.config))return s;throw Ot.create("duplicate-app",{appName:i})}const a=new Dy(i);for(const u of Fo.values())a.addComponent(u);const c=new RE(t,r,a);return Pr.set(i,c),c}function Zd(n=xo){const e=Pr.get(n);if(!e&&n===xo&&Wd())return Ia();if(!e)throw Ot.create("no-app",{appName:n});return e}function ef(){return Array.from(Pr.values())}function Dt(n,e,t){let r=bE[n]??n;t&&(r+=`-${t}`);const i=r.match(/\s|\//),s=e.match(/\s|\//);if(i||s){const a=[`Unable to register library "${r}" with version "${e}":`];i&&a.push(`library name "${r}" contains illegal characters (whitespace or "/")`),i&&s&&a.push("and"),s&&a.push(`version name "${e}" contains illegal characters (whitespace or "/")`),pt.warn(a.join(" "));return}Vn(new on(`${r}-version`,()=>({library:r,version:e}),"VERSION"))}/**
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
 */const PE="firebase-heartbeat-database",CE=1,Cr="firebase-heartbeat-store";let go=null;function tf(){return go||(go=zy(PE,CE,{upgrade:(n,e)=>{switch(e){case 0:try{n.createObjectStore(Cr)}catch(t){console.warn(t)}}}}).catch(n=>{throw Ot.create("idb-open",{originalErrorMessage:n.message})})),go}async function kE(n){try{const t=(await tf()).transaction(Cr),r=await t.objectStore(Cr).get(nf(n));return await t.done,r}catch(e){if(e instanceof yt)pt.warn(e.message);else{const t=Ot.create("idb-get",{originalErrorMessage:e==null?void 0:e.message});pt.warn(t.message)}}}async function Wu(n,e){try{const r=(await tf()).transaction(Cr,"readwrite");await r.objectStore(Cr).put(e,nf(n)),await r.done}catch(t){if(t instanceof yt)pt.warn(t.message);else{const r=Ot.create("idb-set",{originalErrorMessage:t==null?void 0:t.message});pt.warn(r.message)}}}function nf(n){return`${n.name}!${n.options.appId}`}/**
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
 */const NE=1024,OE=30;class DE{constructor(e){this.container=e,this._heartbeatsCache=null;const t=this.container.getProvider("app").getImmediate();this._storage=new VE(t),this._heartbeatsCachePromise=this._storage.read().then(r=>(this._heartbeatsCache=r,r))}async triggerHeartbeat(){var e,t;try{const i=this.container.getProvider("platform-logger").getImmediate().getPlatformInfoString(),s=Ku();if(((e=this._heartbeatsCache)==null?void 0:e.heartbeats)==null&&(this._heartbeatsCache=await this._heartbeatsCachePromise,((t=this._heartbeatsCache)==null?void 0:t.heartbeats)==null)||this._heartbeatsCache.lastSentHeartbeatDate===s||this._heartbeatsCache.heartbeats.some(a=>a.date===s))return;if(this._heartbeatsCache.heartbeats.push({date:s,agent:i}),this._heartbeatsCache.heartbeats.length>OE){const a=ME(this._heartbeatsCache.heartbeats);this._heartbeatsCache.heartbeats.splice(a,1)}return this._storage.overwrite(this._heartbeatsCache)}catch(r){pt.warn(r)}}async getHeartbeatsHeader(){var e;try{if(this._heartbeatsCache===null&&await this._heartbeatsCachePromise,((e=this._heartbeatsCache)==null?void 0:e.heartbeats)==null||this._heartbeatsCache.heartbeats.length===0)return"";const t=Ku(),{heartbeatsToSend:r,unsentEntries:i}=LE(this._heartbeatsCache.heartbeats),s=Wi(JSON.stringify({version:2,heartbeats:r}));return this._heartbeatsCache.lastSentHeartbeatDate=t,i.length>0?(this._heartbeatsCache.heartbeats=i,await this._storage.overwrite(this._heartbeatsCache)):(this._heartbeatsCache.heartbeats=[],this._storage.overwrite(this._heartbeatsCache)),s}catch(t){return pt.warn(t),""}}}function Ku(){return new Date().toISOString().substring(0,10)}function LE(n,e=NE){const t=[];let r=n.slice();for(const i of n){const s=t.find(a=>a.agent===i.agent);if(s){if(s.dates.push(i.date),Yu(t)>e){s.dates.pop();break}}else if(t.push({agent:i.agent,dates:[i.date]}),Yu(t)>e){t.pop();break}r=r.slice(1)}return{heartbeatsToSend:t,unsentEntries:r}}class VE{constructor(e){this.app=e,this._canUseIndexedDBPromise=this.runIndexedDBEnvironmentCheck()}async runIndexedDBEnvironmentCheck(){return Ty()?wy().then(()=>!0).catch(()=>!1):!1}async read(){if(await this._canUseIndexedDBPromise){const t=await kE(this.app);return t!=null&&t.heartbeats?t:{heartbeats:[]}}else return{heartbeats:[]}}async overwrite(e){if(await this._canUseIndexedDBPromise){const r=await this.read();return Wu(this.app,{lastSentHeartbeatDate:e.lastSentHeartbeatDate??r.lastSentHeartbeatDate,heartbeats:e.heartbeats})}else return}async add(e){if(await this._canUseIndexedDBPromise){const r=await this.read();return Wu(this.app,{lastSentHeartbeatDate:e.lastSentHeartbeatDate??r.lastSentHeartbeatDate,heartbeats:[...r.heartbeats,...e.heartbeats]})}else return}}function Yu(n){return Wi(JSON.stringify({version:2,heartbeats:n})).length}function ME(n){if(n.length===0)return-1;let e=0,t=n[0].date;for(let r=1;r<n.length;r++)n[r].date<t&&(t=n[r].date,e=r);return e}/**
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
 */function UE(n){Vn(new on("platform-logger",e=>new Yy(e),"PRIVATE")),Vn(new on("heartbeat",e=>new DE(e),"PRIVATE")),Dt(Uo,Hu,n),Dt(Uo,Hu,"esm2020"),Dt("fire-js","")}UE("");function rf(){return{"dependent-sdk-initialized-before-auth":"Another Firebase SDK was initialized and is trying to use Auth before Auth is initialized. Please be sure to call `initializeAuth` or `getAuth` before starting any other Firebase SDK."}}const xE=rf,sf=new Ur("auth","Firebase",rf());/**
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
 */const Ki=new _a("@firebase/auth");function FE(n,...e){Ki.logLevel<=W.WARN&&Ki.warn(`Auth (${qn}): ${n}`,...e)}function Ci(n,...e){Ki.logLevel<=W.ERROR&&Ki.error(`Auth (${qn}): ${n}`,...e)}/**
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
 */function it(n,...e){throw wa(n,...e)}function ze(n,...e){return wa(n,...e)}function Ta(n,e,t){const r={...xE(),[e]:t};return new Ur("auth","Firebase",r).create(e,{appName:n.name})}function Lt(n){return Ta(n,"operation-not-supported-in-this-environment","Operations that alter the current user are not supported in conjunction with FirebaseServerApp")}function BE(n,e,t){const r=t;if(!(e instanceof r))throw r.name!==e.constructor.name&&it(n,"argument-error"),Ta(n,"argument-error",`Type of ${e.constructor.name} does not match expected instance.Did you pass a reference from a different Auth SDK?`)}function wa(n,...e){if(typeof n!="string"){const t=e[0],r=[...e.slice(1)];return r[0]&&(r[0].appName=n.name),n._errorFactory.create(t,...r)}return sf.create(n,...e)}function $(n,e,...t){if(!n)throw wa(e,...t)}function lt(n){const e="INTERNAL ASSERTION FAILED: "+n;throw Ci(e),new Error(e)}function mt(n,e){n||lt(e)}/**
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
 */function Bo(){var n;return typeof self<"u"&&((n=self.location)==null?void 0:n.href)||""}function jE(){return Qu()==="http:"||Qu()==="https:"}function Qu(){var n;return typeof self<"u"&&((n=self.location)==null?void 0:n.protocol)||null}/**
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
 */function GE(){return typeof navigator<"u"&&navigator&&"onLine"in navigator&&typeof navigator.onLine=="boolean"&&(jE()||_y()||"connection"in navigator)?navigator.onLine:!0}function qE(){if(typeof navigator>"u")return null;const n=navigator;return n.languages&&n.languages[0]||n.language||null}/**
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
 */class Fr{constructor(e,t){this.shortDelay=e,this.longDelay=t,mt(t>e,"Short delay should be less than long delay!"),this.isMobile=py()||yy()}get(){return GE()?this.isMobile?this.longDelay:this.shortDelay:Math.min(5e3,this.shortDelay)}}/**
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
 */function Aa(n,e){mt(n.emulator,"Emulator should always be set here");const{url:t}=n.emulator;return e?`${t}${e.startsWith("/")?e.slice(1):e}`:t}/**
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
 */class of{static initialize(e,t,r){this.fetchImpl=e,t&&(this.headersImpl=t),r&&(this.responseImpl=r)}static fetch(){if(this.fetchImpl)return this.fetchImpl;if(typeof self<"u"&&"fetch"in self)return self.fetch;if(typeof globalThis<"u"&&globalThis.fetch)return globalThis.fetch;if(typeof fetch<"u")return fetch;lt("Could not find fetch implementation, make sure you call FetchProvider.initialize() with an appropriate polyfill")}static headers(){if(this.headersImpl)return this.headersImpl;if(typeof self<"u"&&"Headers"in self)return self.Headers;if(typeof globalThis<"u"&&globalThis.Headers)return globalThis.Headers;if(typeof Headers<"u")return Headers;lt("Could not find Headers implementation, make sure you call FetchProvider.initialize() with an appropriate polyfill")}static response(){if(this.responseImpl)return this.responseImpl;if(typeof self<"u"&&"Response"in self)return self.Response;if(typeof globalThis<"u"&&globalThis.Response)return globalThis.Response;if(typeof Response<"u")return Response;lt("Could not find Response implementation, make sure you call FetchProvider.initialize() with an appropriate polyfill")}}/**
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
 */const $E={CREDENTIAL_MISMATCH:"custom-token-mismatch",MISSING_CUSTOM_TOKEN:"internal-error",INVALID_IDENTIFIER:"invalid-email",MISSING_CONTINUE_URI:"internal-error",INVALID_PASSWORD:"wrong-password",MISSING_PASSWORD:"missing-password",INVALID_LOGIN_CREDENTIALS:"invalid-credential",EMAIL_EXISTS:"email-already-in-use",PASSWORD_LOGIN_DISABLED:"operation-not-allowed",INVALID_IDP_RESPONSE:"invalid-credential",INVALID_PENDING_TOKEN:"invalid-credential",FEDERATED_USER_ID_ALREADY_LINKED:"credential-already-in-use",MISSING_REQ_TYPE:"internal-error",EMAIL_NOT_FOUND:"user-not-found",RESET_PASSWORD_EXCEED_LIMIT:"too-many-requests",EXPIRED_OOB_CODE:"expired-action-code",INVALID_OOB_CODE:"invalid-action-code",MISSING_OOB_CODE:"internal-error",CREDENTIAL_TOO_OLD_LOGIN_AGAIN:"requires-recent-login",INVALID_ID_TOKEN:"invalid-user-token",TOKEN_EXPIRED:"user-token-expired",USER_NOT_FOUND:"user-token-expired",TOO_MANY_ATTEMPTS_TRY_LATER:"too-many-requests",PASSWORD_DOES_NOT_MEET_REQUIREMENTS:"password-does-not-meet-requirements",INVALID_CODE:"invalid-verification-code",INVALID_SESSION_INFO:"invalid-verification-id",INVALID_TEMPORARY_PROOF:"invalid-credential",MISSING_SESSION_INFO:"missing-verification-id",SESSION_EXPIRED:"code-expired",MISSING_ANDROID_PACKAGE_NAME:"missing-android-pkg-name",UNAUTHORIZED_DOMAIN:"unauthorized-continue-uri",INVALID_OAUTH_CLIENT_ID:"invalid-oauth-client-id",ADMIN_ONLY_OPERATION:"admin-restricted-operation",INVALID_MFA_PENDING_CREDENTIAL:"invalid-multi-factor-session",MFA_ENROLLMENT_NOT_FOUND:"multi-factor-info-not-found",MISSING_MFA_ENROLLMENT_ID:"missing-multi-factor-info",MISSING_MFA_PENDING_CREDENTIAL:"missing-multi-factor-session",SECOND_FACTOR_EXISTS:"second-factor-already-in-use",SECOND_FACTOR_LIMIT_EXCEEDED:"maximum-second-factor-count-exceeded",BLOCKING_FUNCTION_ERROR_RESPONSE:"internal-error",RECAPTCHA_NOT_ENABLED:"recaptcha-not-enabled",MISSING_RECAPTCHA_TOKEN:"missing-recaptcha-token",INVALID_RECAPTCHA_TOKEN:"invalid-recaptcha-token",INVALID_RECAPTCHA_ACTION:"invalid-recaptcha-action",MISSING_CLIENT_TYPE:"missing-client-type",MISSING_RECAPTCHA_VERSION:"missing-recaptcha-version",INVALID_RECAPTCHA_VERSION:"invalid-recaptcha-version",INVALID_REQ_TYPE:"invalid-req-type"};/**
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
 */const HE=["/v1/accounts:signInWithCustomToken","/v1/accounts:signInWithEmailLink","/v1/accounts:signInWithIdp","/v1/accounts:signInWithPassword","/v1/accounts:signInWithPhoneNumber","/v1/token"],zE=new Fr(3e4,6e4);function ys(n,e){return n.tenantId&&!e.tenantId?{...e,tenantId:n.tenantId}:e}async function $n(n,e,t,r,i={}){return af(n,i,async()=>{let s={},a={};r&&(e==="GET"?a=r:s={body:JSON.stringify(r)});const c=xr({key:n.config.apiKey,...a}).slice(1),u=await n._getAdditionalHeaders();u["Content-Type"]="application/json",n.languageCode&&(u["X-Firebase-Locale"]=n.languageCode);const h={method:e,headers:u,...s};return gy()||(h.referrerPolicy="no-referrer"),n.emulatorConfig&&Gn(n.emulatorConfig.host)&&(h.credentials="include"),of.fetch()(await lf(n,n.config.apiHost,t,c),h)})}async function af(n,e,t){n._canInitEmulator=!1;const r={...$E,...e};try{const i=new WE(n),s=await Promise.race([t(),i.promise]);i.clearNetworkTimeout();const a=await s.json();if("needConfirmation"in a)throw Ai(n,"account-exists-with-different-credential",a);if(s.ok&&!("errorMessage"in a))return a;{const c=s.ok?a.errorMessage:a.error.message,[u,h]=c.split(" : ");if(u==="FEDERATED_USER_ID_ALREADY_LINKED")throw Ai(n,"credential-already-in-use",a);if(u==="EMAIL_EXISTS")throw Ai(n,"email-already-in-use",a);if(u==="USER_DISABLED")throw Ai(n,"user-disabled",a);const f=r[u]||u.toLowerCase().replace(/[_\s]+/g,"-");if(h)throw Ta(n,f,h);it(n,f)}}catch(i){if(i instanceof yt)throw i;it(n,"network-request-failed",{message:String(i)})}}async function cf(n,e,t,r,i={}){const s=await $n(n,e,t,r,i);return"mfaPendingCredential"in s&&it(n,"multi-factor-auth-required",{_serverResponse:s}),s}async function lf(n,e,t,r){const i=`${e}${t}?${r}`,s=n,a=s.config.emulator?Aa(n.config,i):`${n.config.apiScheme}://${i}`;return HE.includes(t)&&(await s._persistenceManagerAvailable,s._getPersistenceType()==="COOKIE")?s._getPersistence()._getFinalTarget(a).toString():a}class WE{clearNetworkTimeout(){clearTimeout(this.timer)}constructor(e){this.auth=e,this.timer=null,this.promise=new Promise((t,r)=>{this.timer=setTimeout(()=>r(ze(this.auth,"network-request-failed")),zE.get())})}}function Ai(n,e,t){const r={appName:n.name};t.email&&(r.email=t.email),t.phoneNumber&&(r.phoneNumber=t.phoneNumber);const i=ze(n,e,r);return i.customData._tokenResponse=t,i}/**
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
 */async function KE(n,e){return $n(n,"POST","/v1/accounts:delete",e)}async function Yi(n,e){return $n(n,"POST","/v1/accounts:lookup",e)}/**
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
 */function Tr(n){if(n)try{const e=new Date(Number(n));if(!isNaN(e.getTime()))return e.toUTCString()}catch{}}async function YE(n,e=!1){const t=de(n),r=await t.getIdToken(e),i=ba(r);$(i&&i.exp&&i.auth_time&&i.iat,t.auth,"internal-error");const s=typeof i.firebase=="object"?i.firebase:void 0,a=s==null?void 0:s.sign_in_provider;return{claims:i,token:r,authTime:Tr(_o(i.auth_time)),issuedAtTime:Tr(_o(i.iat)),expirationTime:Tr(_o(i.exp)),signInProvider:a||null,signInSecondFactor:(s==null?void 0:s.sign_in_second_factor)||null}}function _o(n){return Number(n)*1e3}function ba(n){const[e,t,r]=n.split(".");if(e===void 0||t===void 0||r===void 0)return Ci("JWT malformed, contained fewer than 3 sections"),null;try{const i=Hd(t);return i?JSON.parse(i):(Ci("Failed to decode base64 JWT payload"),null)}catch(i){return Ci("Caught error parsing JWT payload as JSON",i==null?void 0:i.toString()),null}}function Ju(n){const e=ba(n);return $(e,"internal-error"),$(typeof e.exp<"u","internal-error"),$(typeof e.iat<"u","internal-error"),Number(e.exp)-Number(e.iat)}/**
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
 */async function kr(n,e,t=!1){if(t)return e;try{return await e}catch(r){throw r instanceof yt&&QE(r)&&n.auth.currentUser===n&&await n.auth.signOut(),r}}function QE({code:n}){return n==="auth/user-disabled"||n==="auth/user-token-expired"}/**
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
 */class JE{constructor(e){this.user=e,this.isRunning=!1,this.timerId=null,this.errorBackoff=3e4}_start(){this.isRunning||(this.isRunning=!0,this.schedule())}_stop(){this.isRunning&&(this.isRunning=!1,this.timerId!==null&&clearTimeout(this.timerId))}getInterval(e){if(e){const t=this.errorBackoff;return this.errorBackoff=Math.min(this.errorBackoff*2,96e4),t}else{this.errorBackoff=3e4;const r=(this.user.stsTokenManager.expirationTime??0)-Date.now()-3e5;return Math.max(0,r)}}schedule(e=!1){if(!this.isRunning)return;const t=this.getInterval(e);this.timerId=setTimeout(async()=>{await this.iteration()},t)}async iteration(){try{await this.user.getIdToken(!0)}catch(e){(e==null?void 0:e.code)==="auth/network-request-failed"&&this.schedule(!0);return}this.schedule()}}/**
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
 */class jo{constructor(e,t){this.createdAt=e,this.lastLoginAt=t,this._initializeTime()}_initializeTime(){this.lastSignInTime=Tr(this.lastLoginAt),this.creationTime=Tr(this.createdAt)}_copy(e){this.createdAt=e.createdAt,this.lastLoginAt=e.lastLoginAt,this._initializeTime()}toJSON(){return{createdAt:this.createdAt,lastLoginAt:this.lastLoginAt}}}/**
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
 */async function Qi(n){var p;const e=n.auth,t=await n.getIdToken(),r=await kr(n,Yi(e,{idToken:t}));$(r==null?void 0:r.users.length,e,"internal-error");const i=r.users[0];n._notifyReloadListener(i);const s=(p=i.providerUserInfo)!=null&&p.length?uf(i.providerUserInfo):[],a=ZE(n.providerData,s),c=n.isAnonymous,u=!(n.email&&i.passwordHash)&&!(a!=null&&a.length),h=c?u:!1,f={uid:i.localId,displayName:i.displayName||null,photoURL:i.photoUrl||null,email:i.email||null,emailVerified:i.emailVerified||!1,phoneNumber:i.phoneNumber||null,tenantId:i.tenantId||null,providerData:a,metadata:new jo(i.createdAt,i.lastLoginAt),isAnonymous:h};Object.assign(n,f)}async function XE(n){const e=de(n);await Qi(e),await e.auth._persistUserIfCurrent(e),e.auth._notifyListenersIfCurrent(e)}function ZE(n,e){return[...n.filter(r=>!e.some(i=>i.providerId===r.providerId)),...e]}function uf(n){return n.map(({providerId:e,...t})=>({providerId:e,uid:t.rawId||"",displayName:t.displayName||null,email:t.email||null,phoneNumber:t.phoneNumber||null,photoURL:t.photoUrl||null}))}/**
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
 */async function eI(n,e){const t=await af(n,{},async()=>{const r=xr({grant_type:"refresh_token",refresh_token:e}).slice(1),{tokenApiHost:i,apiKey:s}=n.config,a=await lf(n,i,"/v1/token",`key=${s}`),c=await n._getAdditionalHeaders();c["Content-Type"]="application/x-www-form-urlencoded";const u={method:"POST",headers:c,body:r};return n.emulatorConfig&&Gn(n.emulatorConfig.host)&&(u.credentials="include"),of.fetch()(a,u)});return{accessToken:t.access_token,expiresIn:t.expires_in,refreshToken:t.refresh_token}}async function tI(n,e){return $n(n,"POST","/v2/accounts:revokeToken",ys(n,e))}/**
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
 */class Pn{constructor(){this.refreshToken=null,this.accessToken=null,this.expirationTime=null}get isExpired(){return!this.expirationTime||Date.now()>this.expirationTime-3e4}updateFromServerResponse(e){$(e.idToken,"internal-error"),$(typeof e.idToken<"u","internal-error"),$(typeof e.refreshToken<"u","internal-error");const t="expiresIn"in e&&typeof e.expiresIn<"u"?Number(e.expiresIn):Ju(e.idToken);this.updateTokensAndExpiration(e.idToken,e.refreshToken,t)}updateFromIdToken(e){$(e.length!==0,"internal-error");const t=Ju(e);this.updateTokensAndExpiration(e,null,t)}async getToken(e,t=!1){return!t&&this.accessToken&&!this.isExpired?this.accessToken:($(this.refreshToken,e,"user-token-expired"),this.refreshToken?(await this.refresh(e,this.refreshToken),this.accessToken):null)}clearRefreshToken(){this.refreshToken=null}async refresh(e,t){const{accessToken:r,refreshToken:i,expiresIn:s}=await eI(e,t);this.updateTokensAndExpiration(r,i,Number(s))}updateTokensAndExpiration(e,t,r){this.refreshToken=t||null,this.accessToken=e||null,this.expirationTime=Date.now()+r*1e3}static fromJSON(e,t){const{refreshToken:r,accessToken:i,expirationTime:s}=t,a=new Pn;return r&&($(typeof r=="string","internal-error",{appName:e}),a.refreshToken=r),i&&($(typeof i=="string","internal-error",{appName:e}),a.accessToken=i),s&&($(typeof s=="number","internal-error",{appName:e}),a.expirationTime=s),a}toJSON(){return{refreshToken:this.refreshToken,accessToken:this.accessToken,expirationTime:this.expirationTime}}_assign(e){this.accessToken=e.accessToken,this.refreshToken=e.refreshToken,this.expirationTime=e.expirationTime}_clone(){return Object.assign(new Pn,this.toJSON())}_performRefresh(){return lt("not implemented")}}/**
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
 */function vt(n,e){$(typeof n=="string"||typeof n>"u","internal-error",{appName:e})}class He{constructor({uid:e,auth:t,stsTokenManager:r,...i}){this.providerId="firebase",this.proactiveRefresh=new JE(this),this.reloadUserInfo=null,this.reloadListener=null,this.uid=e,this.auth=t,this.stsTokenManager=r,this.accessToken=r.accessToken,this.displayName=i.displayName||null,this.email=i.email||null,this.emailVerified=i.emailVerified||!1,this.phoneNumber=i.phoneNumber||null,this.photoURL=i.photoURL||null,this.isAnonymous=i.isAnonymous||!1,this.tenantId=i.tenantId||null,this.providerData=i.providerData?[...i.providerData]:[],this.metadata=new jo(i.createdAt||void 0,i.lastLoginAt||void 0)}async getIdToken(e){const t=await kr(this,this.stsTokenManager.getToken(this.auth,e));return $(t,this.auth,"internal-error"),this.accessToken!==t&&(this.accessToken=t,await this.auth._persistUserIfCurrent(this),this.auth._notifyListenersIfCurrent(this)),t}getIdTokenResult(e){return YE(this,e)}reload(){return XE(this)}_assign(e){this!==e&&($(this.uid===e.uid,this.auth,"internal-error"),this.displayName=e.displayName,this.photoURL=e.photoURL,this.email=e.email,this.emailVerified=e.emailVerified,this.phoneNumber=e.phoneNumber,this.isAnonymous=e.isAnonymous,this.tenantId=e.tenantId,this.providerData=e.providerData.map(t=>({...t})),this.metadata._copy(e.metadata),this.stsTokenManager._assign(e.stsTokenManager))}_clone(e){const t=new He({...this,auth:e,stsTokenManager:this.stsTokenManager._clone()});return t.metadata._copy(this.metadata),t}_onReload(e){$(!this.reloadListener,this.auth,"internal-error"),this.reloadListener=e,this.reloadUserInfo&&(this._notifyReloadListener(this.reloadUserInfo),this.reloadUserInfo=null)}_notifyReloadListener(e){this.reloadListener?this.reloadListener(e):this.reloadUserInfo=e}_startProactiveRefresh(){this.proactiveRefresh._start()}_stopProactiveRefresh(){this.proactiveRefresh._stop()}async _updateTokensIfNecessary(e,t=!1){let r=!1;e.idToken&&e.idToken!==this.stsTokenManager.accessToken&&(this.stsTokenManager.updateFromServerResponse(e),r=!0),t&&await Qi(this),await this.auth._persistUserIfCurrent(this),r&&this.auth._notifyListenersIfCurrent(this)}async delete(){if(Ge(this.auth.app))return Promise.reject(Lt(this.auth));const e=await this.getIdToken();return await kr(this,KE(this.auth,{idToken:e})),this.stsTokenManager.clearRefreshToken(),this.auth.signOut()}toJSON(){return{uid:this.uid,email:this.email||void 0,emailVerified:this.emailVerified,displayName:this.displayName||void 0,isAnonymous:this.isAnonymous,photoURL:this.photoURL||void 0,phoneNumber:this.phoneNumber||void 0,tenantId:this.tenantId||void 0,providerData:this.providerData.map(e=>({...e})),stsTokenManager:this.stsTokenManager.toJSON(),_redirectEventId:this._redirectEventId,...this.metadata.toJSON(),apiKey:this.auth.config.apiKey,appName:this.auth.name}}get refreshToken(){return this.stsTokenManager.refreshToken||""}static _fromJSON(e,t){const r=t.displayName??void 0,i=t.email??void 0,s=t.phoneNumber??void 0,a=t.photoURL??void 0,c=t.tenantId??void 0,u=t._redirectEventId??void 0,h=t.createdAt??void 0,f=t.lastLoginAt??void 0,{uid:p,emailVerified:g,isAnonymous:y,providerData:R,stsTokenManager:P}=t;$(p&&P,e,"internal-error");const b=Pn.fromJSON(this.name,P);$(typeof p=="string",e,"internal-error"),vt(r,e.name),vt(i,e.name),$(typeof g=="boolean",e,"internal-error"),$(typeof y=="boolean",e,"internal-error"),vt(s,e.name),vt(a,e.name),vt(c,e.name),vt(u,e.name),vt(h,e.name),vt(f,e.name);const O=new He({uid:p,auth:e,email:i,emailVerified:g,displayName:r,isAnonymous:y,photoURL:a,phoneNumber:s,tenantId:c,stsTokenManager:b,createdAt:h,lastLoginAt:f});return R&&Array.isArray(R)&&(O.providerData=R.map(C=>({...C}))),u&&(O._redirectEventId=u),O}static async _fromIdTokenResponse(e,t,r=!1){const i=new Pn;i.updateFromServerResponse(t);const s=new He({uid:t.localId,auth:e,stsTokenManager:i,isAnonymous:r});return await Qi(s),s}static async _fromGetAccountInfoResponse(e,t,r){const i=t.users[0];$(i.localId!==void 0,"internal-error");const s=i.providerUserInfo!==void 0?uf(i.providerUserInfo):[],a=!(i.email&&i.passwordHash)&&!(s!=null&&s.length),c=new Pn;c.updateFromIdToken(r);const u=new He({uid:i.localId,auth:e,stsTokenManager:c,isAnonymous:a}),h={uid:i.localId,displayName:i.displayName||null,photoURL:i.photoUrl||null,email:i.email||null,emailVerified:i.emailVerified||!1,phoneNumber:i.phoneNumber||null,tenantId:i.tenantId||null,providerData:s,metadata:new jo(i.createdAt,i.lastLoginAt),isAnonymous:!(i.email&&i.passwordHash)&&!(s!=null&&s.length)};return Object.assign(u,h),u}}/**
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
 */const Xu=new Map;function ut(n){mt(n instanceof Function,"Expected a class definition");let e=Xu.get(n);return e?(mt(e instanceof n,"Instance stored in cache mismatched with class"),e):(e=new n,Xu.set(n,e),e)}/**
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
 */class hf{constructor(){this.type="NONE",this.storage={}}async _isAvailable(){return!0}async _set(e,t){this.storage[e]=t}async _get(e){const t=this.storage[e];return t===void 0?null:t}async _remove(e){delete this.storage[e]}_addListener(e,t){}_removeListener(e,t){}}hf.type="NONE";const Zu=hf;/**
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
 */function ki(n,e,t){return`firebase:${n}:${e}:${t}`}class Cn{constructor(e,t,r){this.persistence=e,this.auth=t,this.userKey=r;const{config:i,name:s}=this.auth;this.fullUserKey=ki(this.userKey,i.apiKey,s),this.fullPersistenceKey=ki("persistence",i.apiKey,s),this.boundEventHandler=t._onStorageEvent.bind(t),this.persistence._addListener(this.fullUserKey,this.boundEventHandler)}setCurrentUser(e){return this.persistence._set(this.fullUserKey,e.toJSON())}async getCurrentUser(){const e=await this.persistence._get(this.fullUserKey);if(!e)return null;if(typeof e=="string"){const t=await Yi(this.auth,{idToken:e}).catch(()=>{});return t?He._fromGetAccountInfoResponse(this.auth,t,e):null}return He._fromJSON(this.auth,e)}removeCurrentUser(){return this.persistence._remove(this.fullUserKey)}savePersistenceForRedirect(){return this.persistence._set(this.fullPersistenceKey,this.persistence.type)}async setPersistence(e){if(this.persistence===e)return;const t=await this.getCurrentUser();if(await this.removeCurrentUser(),this.persistence=e,t)return this.setCurrentUser(t)}delete(){this.persistence._removeListener(this.fullUserKey,this.boundEventHandler)}static async create(e,t,r="authUser"){if(!t.length)return new Cn(ut(Zu),e,r);const i=(await Promise.all(t.map(async h=>{if(await h._isAvailable())return h}))).filter(h=>h);let s=i[0]||ut(Zu);const a=ki(r,e.config.apiKey,e.name);let c=null;for(const h of t)try{const f=await h._get(a);if(f){let p;if(typeof f=="string"){const g=await Yi(e,{idToken:f}).catch(()=>{});if(!g)break;p=await He._fromGetAccountInfoResponse(e,g,f)}else p=He._fromJSON(e,f);h!==s&&(c=p),s=h;break}}catch{}const u=i.filter(h=>h._shouldAllowMigration);return!s._shouldAllowMigration||!u.length?new Cn(s,e,r):(s=u[0],c&&await s._set(a,c.toJSON()),await Promise.all(t.map(async h=>{if(h!==s)try{await h._remove(a)}catch{}})),new Cn(s,e,r))}}/**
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
 */function eh(n){const e=n.toLowerCase();if(e.includes("opera/")||e.includes("opr/")||e.includes("opios/"))return"Opera";if(mf(e))return"IEMobile";if(e.includes("msie")||e.includes("trident/"))return"IE";if(e.includes("edge/"))return"Edge";if(df(e))return"Firefox";if(e.includes("silk/"))return"Silk";if(_f(e))return"Blackberry";if(yf(e))return"Webos";if(ff(e))return"Safari";if((e.includes("chrome/")||pf(e))&&!e.includes("edge/"))return"Chrome";if(gf(e))return"Android";{const t=/([a-zA-Z\d\.]+)\/[a-zA-Z\d\.]*$/,r=n.match(t);if((r==null?void 0:r.length)===2)return r[1]}return"Other"}function df(n=Pe()){return/firefox\//i.test(n)}function ff(n=Pe()){const e=n.toLowerCase();return e.includes("safari/")&&!e.includes("chrome/")&&!e.includes("crios/")&&!e.includes("android")}function pf(n=Pe()){return/crios\//i.test(n)}function mf(n=Pe()){return/iemobile/i.test(n)}function gf(n=Pe()){return/android/i.test(n)}function _f(n=Pe()){return/blackberry/i.test(n)}function yf(n=Pe()){return/webos/i.test(n)}function va(n=Pe()){return/iphone|ipad|ipod/i.test(n)||/macintosh/i.test(n)&&/mobile/i.test(n)}function nI(n=Pe()){var e;return va(n)&&!!((e=window.navigator)!=null&&e.standalone)}function rI(){return Ey()&&document.documentMode===10}function Ef(n=Pe()){return va(n)||gf(n)||yf(n)||_f(n)||/windows phone/i.test(n)||mf(n)}/**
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
 */function If(n,e=[]){let t;switch(n){case"Browser":t=eh(Pe());break;case"Worker":t=`${eh(Pe())}-${n}`;break;default:t=n}const r=e.length?e.join(","):"FirebaseCore-web";return`${t}/JsCore/${qn}/${r}`}/**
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
 */class iI{constructor(e){this.auth=e,this.queue=[]}pushCallback(e,t){const r=s=>new Promise((a,c)=>{try{const u=e(s);a(u)}catch(u){c(u)}});r.onAbort=t,this.queue.push(r);const i=this.queue.length-1;return()=>{this.queue[i]=()=>Promise.resolve()}}async runMiddleware(e){if(this.auth.currentUser===e)return;const t=[];try{for(const r of this.queue)await r(e),r.onAbort&&t.push(r.onAbort)}catch(r){t.reverse();for(const i of t)try{i()}catch{}throw this.auth._errorFactory.create("login-blocked",{originalMessage:r==null?void 0:r.message})}}}/**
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
 */async function sI(n,e={}){return $n(n,"GET","/v2/passwordPolicy",ys(n,e))}/**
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
 */const oI=6;class aI{constructor(e){var r;const t=e.customStrengthOptions;this.customStrengthOptions={},this.customStrengthOptions.minPasswordLength=t.minPasswordLength??oI,t.maxPasswordLength&&(this.customStrengthOptions.maxPasswordLength=t.maxPasswordLength),t.containsLowercaseCharacter!==void 0&&(this.customStrengthOptions.containsLowercaseLetter=t.containsLowercaseCharacter),t.containsUppercaseCharacter!==void 0&&(this.customStrengthOptions.containsUppercaseLetter=t.containsUppercaseCharacter),t.containsNumericCharacter!==void 0&&(this.customStrengthOptions.containsNumericCharacter=t.containsNumericCharacter),t.containsNonAlphanumericCharacter!==void 0&&(this.customStrengthOptions.containsNonAlphanumericCharacter=t.containsNonAlphanumericCharacter),this.enforcementState=e.enforcementState,this.enforcementState==="ENFORCEMENT_STATE_UNSPECIFIED"&&(this.enforcementState="OFF"),this.allowedNonAlphanumericCharacters=((r=e.allowedNonAlphanumericCharacters)==null?void 0:r.join(""))??"",this.forceUpgradeOnSignin=e.forceUpgradeOnSignin??!1,this.schemaVersion=e.schemaVersion}validatePassword(e){const t={isValid:!0,passwordPolicy:this};return this.validatePasswordLengthOptions(e,t),this.validatePasswordCharacterOptions(e,t),t.isValid&&(t.isValid=t.meetsMinPasswordLength??!0),t.isValid&&(t.isValid=t.meetsMaxPasswordLength??!0),t.isValid&&(t.isValid=t.containsLowercaseLetter??!0),t.isValid&&(t.isValid=t.containsUppercaseLetter??!0),t.isValid&&(t.isValid=t.containsNumericCharacter??!0),t.isValid&&(t.isValid=t.containsNonAlphanumericCharacter??!0),t}validatePasswordLengthOptions(e,t){const r=this.customStrengthOptions.minPasswordLength,i=this.customStrengthOptions.maxPasswordLength;r&&(t.meetsMinPasswordLength=e.length>=r),i&&(t.meetsMaxPasswordLength=e.length<=i)}validatePasswordCharacterOptions(e,t){this.updatePasswordCharacterOptionsStatuses(t,!1,!1,!1,!1);let r;for(let i=0;i<e.length;i++)r=e.charAt(i),this.updatePasswordCharacterOptionsStatuses(t,r>="a"&&r<="z",r>="A"&&r<="Z",r>="0"&&r<="9",this.allowedNonAlphanumericCharacters.includes(r))}updatePasswordCharacterOptionsStatuses(e,t,r,i,s){this.customStrengthOptions.containsLowercaseLetter&&(e.containsLowercaseLetter||(e.containsLowercaseLetter=t)),this.customStrengthOptions.containsUppercaseLetter&&(e.containsUppercaseLetter||(e.containsUppercaseLetter=r)),this.customStrengthOptions.containsNumericCharacter&&(e.containsNumericCharacter||(e.containsNumericCharacter=i)),this.customStrengthOptions.containsNonAlphanumericCharacter&&(e.containsNonAlphanumericCharacter||(e.containsNonAlphanumericCharacter=s))}}/**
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
 */class cI{constructor(e,t,r,i){this.app=e,this.heartbeatServiceProvider=t,this.appCheckServiceProvider=r,this.config=i,this.currentUser=null,this.emulatorConfig=null,this.operations=Promise.resolve(),this.authStateSubscription=new th(this),this.idTokenSubscription=new th(this),this.beforeStateQueue=new iI(this),this.redirectUser=null,this.isProactiveRefreshEnabled=!1,this.EXPECTED_PASSWORD_POLICY_SCHEMA_VERSION=1,this._canInitEmulator=!0,this._isInitialized=!1,this._deleted=!1,this._initializationPromise=null,this._popupRedirectResolver=null,this._errorFactory=sf,this._agentRecaptchaConfig=null,this._tenantRecaptchaConfigs={},this._projectPasswordPolicy=null,this._tenantPasswordPolicies={},this._resolvePersistenceManagerAvailable=void 0,this.lastNotifiedUid=void 0,this.languageCode=null,this.tenantId=null,this.settings={appVerificationDisabledForTesting:!1},this.frameworks=[],this.name=e.name,this.clientVersion=i.sdkClientVersion,this._persistenceManagerAvailable=new Promise(s=>this._resolvePersistenceManagerAvailable=s)}_initializeWithPersistence(e,t){return t&&(this._popupRedirectResolver=ut(t)),this._initializationPromise=this.queue(async()=>{var r,i,s;if(!this._deleted&&(this.persistenceManager=await Cn.create(this,e),(r=this._resolvePersistenceManagerAvailable)==null||r.call(this),!this._deleted)){if((i=this._popupRedirectResolver)!=null&&i._shouldInitProactively)try{await this._popupRedirectResolver._initialize(this)}catch{}await this.initializeCurrentUser(t),this.lastNotifiedUid=((s=this.currentUser)==null?void 0:s.uid)||null,!this._deleted&&(this._isInitialized=!0)}}),this._initializationPromise}async _onStorageEvent(){if(this._deleted)return;const e=await this.assertedPersistence.getCurrentUser();if(!(!this.currentUser&&!e)){if(this.currentUser&&e&&this.currentUser.uid===e.uid){this._currentUser._assign(e),await this.currentUser.getIdToken();return}await this._updateCurrentUser(e,!0)}}async initializeCurrentUserFromIdToken(e){try{const t=await Yi(this,{idToken:e}),r=await He._fromGetAccountInfoResponse(this,t,e);await this.directlySetCurrentUser(r)}catch(t){console.warn("FirebaseServerApp could not login user with provided authIdToken: ",t),await this.directlySetCurrentUser(null)}}async initializeCurrentUser(e){var s;if(Ge(this.app)){const a=this.app.settings.authIdToken;return a?new Promise(c=>{setTimeout(()=>this.initializeCurrentUserFromIdToken(a).then(c,c))}):this.directlySetCurrentUser(null)}const t=await this.assertedPersistence.getCurrentUser();let r=t,i=!1;if(e&&this.config.authDomain){await this.getOrInitRedirectPersistenceManager();const a=(s=this.redirectUser)==null?void 0:s._redirectEventId,c=r==null?void 0:r._redirectEventId,u=await this.tryRedirectSignIn(e);(!a||a===c)&&(u!=null&&u.user)&&(r=u.user,i=!0)}if(!r)return this.directlySetCurrentUser(null);if(!r._redirectEventId){if(i)try{await this.beforeStateQueue.runMiddleware(r)}catch(a){r=t,this._popupRedirectResolver._overrideRedirectResult(this,()=>Promise.reject(a))}return r?this.reloadAndSetCurrentUserOrClear(r):this.directlySetCurrentUser(null)}return $(this._popupRedirectResolver,this,"argument-error"),await this.getOrInitRedirectPersistenceManager(),this.redirectUser&&this.redirectUser._redirectEventId===r._redirectEventId?this.directlySetCurrentUser(r):this.reloadAndSetCurrentUserOrClear(r)}async tryRedirectSignIn(e){let t=null;try{t=await this._popupRedirectResolver._completeRedirectFn(this,e,!0)}catch{await this._setRedirectUser(null)}return t}async reloadAndSetCurrentUserOrClear(e){try{await Qi(e)}catch(t){if((t==null?void 0:t.code)!=="auth/network-request-failed")return this.directlySetCurrentUser(null)}return this.directlySetCurrentUser(e)}useDeviceLanguage(){this.languageCode=qE()}async _delete(){this._deleted=!0}async updateCurrentUser(e){if(Ge(this.app))return Promise.reject(Lt(this));const t=e?de(e):null;return t&&$(t.auth.config.apiKey===this.config.apiKey,this,"invalid-user-token"),this._updateCurrentUser(t&&t._clone(this))}async _updateCurrentUser(e,t=!1){if(!this._deleted)return e&&$(this.tenantId===e.tenantId,this,"tenant-id-mismatch"),t||await this.beforeStateQueue.runMiddleware(e),this.queue(async()=>{await this.directlySetCurrentUser(e),this.notifyAuthListeners()})}async signOut(){return Ge(this.app)?Promise.reject(Lt(this)):(await this.beforeStateQueue.runMiddleware(null),(this.redirectPersistenceManager||this._popupRedirectResolver)&&await this._setRedirectUser(null),this._updateCurrentUser(null,!0))}setPersistence(e){return Ge(this.app)?Promise.reject(Lt(this)):this.queue(async()=>{await this.assertedPersistence.setPersistence(ut(e))})}_getRecaptchaConfig(){return this.tenantId==null?this._agentRecaptchaConfig:this._tenantRecaptchaConfigs[this.tenantId]}async validatePassword(e){this._getPasswordPolicyInternal()||await this._updatePasswordPolicy();const t=this._getPasswordPolicyInternal();return t.schemaVersion!==this.EXPECTED_PASSWORD_POLICY_SCHEMA_VERSION?Promise.reject(this._errorFactory.create("unsupported-password-policy-schema-version",{})):t.validatePassword(e)}_getPasswordPolicyInternal(){return this.tenantId===null?this._projectPasswordPolicy:this._tenantPasswordPolicies[this.tenantId]}async _updatePasswordPolicy(){const e=await sI(this),t=new aI(e);this.tenantId===null?this._projectPasswordPolicy=t:this._tenantPasswordPolicies[this.tenantId]=t}_getPersistenceType(){return this.assertedPersistence.persistence.type}_getPersistence(){return this.assertedPersistence.persistence}_updateErrorMap(e){this._errorFactory=new Ur("auth","Firebase",e())}onAuthStateChanged(e,t,r){return this.registerStateListener(this.authStateSubscription,e,t,r)}beforeAuthStateChanged(e,t){return this.beforeStateQueue.pushCallback(e,t)}onIdTokenChanged(e,t,r){return this.registerStateListener(this.idTokenSubscription,e,t,r)}authStateReady(){return new Promise((e,t)=>{if(this.currentUser)e();else{const r=this.onAuthStateChanged(()=>{r(),e()},t)}})}async revokeAccessToken(e){if(this.currentUser){const t=await this.currentUser.getIdToken(),r={providerId:"apple.com",tokenType:"ACCESS_TOKEN",token:e,idToken:t};this.tenantId!=null&&(r.tenantId=this.tenantId),await tI(this,r)}}toJSON(){var e;return{apiKey:this.config.apiKey,authDomain:this.config.authDomain,appName:this.name,currentUser:(e=this._currentUser)==null?void 0:e.toJSON()}}async _setRedirectUser(e,t){const r=await this.getOrInitRedirectPersistenceManager(t);return e===null?r.removeCurrentUser():r.setCurrentUser(e)}async getOrInitRedirectPersistenceManager(e){if(!this.redirectPersistenceManager){const t=e&&ut(e)||this._popupRedirectResolver;$(t,this,"argument-error"),this.redirectPersistenceManager=await Cn.create(this,[ut(t._redirectPersistence)],"redirectUser"),this.redirectUser=await this.redirectPersistenceManager.getCurrentUser()}return this.redirectPersistenceManager}async _redirectUserForId(e){var t,r;return this._isInitialized&&await this.queue(async()=>{}),((t=this._currentUser)==null?void 0:t._redirectEventId)===e?this._currentUser:((r=this.redirectUser)==null?void 0:r._redirectEventId)===e?this.redirectUser:null}async _persistUserIfCurrent(e){if(e===this.currentUser)return this.queue(async()=>this.directlySetCurrentUser(e))}_notifyListenersIfCurrent(e){e===this.currentUser&&this.notifyAuthListeners()}_key(){return`${this.config.authDomain}:${this.config.apiKey}:${this.name}`}_startProactiveRefresh(){this.isProactiveRefreshEnabled=!0,this.currentUser&&this._currentUser._startProactiveRefresh()}_stopProactiveRefresh(){this.isProactiveRefreshEnabled=!1,this.currentUser&&this._currentUser._stopProactiveRefresh()}get _currentUser(){return this.currentUser}notifyAuthListeners(){var t;if(!this._isInitialized)return;this.idTokenSubscription.next(this.currentUser);const e=((t=this.currentUser)==null?void 0:t.uid)??null;this.lastNotifiedUid!==e&&(this.lastNotifiedUid=e,this.authStateSubscription.next(this.currentUser))}registerStateListener(e,t,r,i){if(this._deleted)return()=>{};const s=typeof t=="function"?t:t.next.bind(t);let a=!1;const c=this._isInitialized?Promise.resolve():this._initializationPromise;if($(c,this,"internal-error"),c.then(()=>{a||s(this.currentUser)}),typeof t=="function"){const u=e.addObserver(t,r,i);return()=>{a=!0,u()}}else{const u=e.addObserver(t);return()=>{a=!0,u()}}}async directlySetCurrentUser(e){this.currentUser&&this.currentUser!==e&&this._currentUser._stopProactiveRefresh(),e&&this.isProactiveRefreshEnabled&&e._startProactiveRefresh(),this.currentUser=e,e?await this.assertedPersistence.setCurrentUser(e):await this.assertedPersistence.removeCurrentUser()}queue(e){return this.operations=this.operations.then(e,e),this.operations}get assertedPersistence(){return $(this.persistenceManager,this,"internal-error"),this.persistenceManager}_logFramework(e){!e||this.frameworks.includes(e)||(this.frameworks.push(e),this.frameworks.sort(),this.clientVersion=If(this.config.clientPlatform,this._getFrameworks()))}_getFrameworks(){return this.frameworks}async _getAdditionalHeaders(){var i;const e={"X-Client-Version":this.clientVersion};this.app.options.appId&&(e["X-Firebase-gmpid"]=this.app.options.appId);const t=await((i=this.heartbeatServiceProvider.getImmediate({optional:!0}))==null?void 0:i.getHeartbeatsHeader());t&&(e["X-Firebase-Client"]=t);const r=await this._getAppCheckToken();return r&&(e["X-Firebase-AppCheck"]=r),e}async _getAppCheckToken(){var t;if(Ge(this.app)&&this.app.settings.appCheckToken)return this.app.settings.appCheckToken;const e=await((t=this.appCheckServiceProvider.getImmediate({optional:!0}))==null?void 0:t.getToken());return e!=null&&e.error&&FE(`Error while retrieving App Check token: ${e.error}`),e==null?void 0:e.token}}function Br(n){return de(n)}class th{constructor(e){this.auth=e,this.observer=null,this.addObserver=Ry(t=>this.observer=t)}get next(){return $(this.observer,this.auth,"internal-error"),this.observer.next.bind(this.observer)}}/**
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
 */let Sa={async loadJS(){throw new Error("Unable to load external scripts")},recaptchaV2Script:"",recaptchaEnterpriseScript:"",gapiScript:""};function lI(n){Sa=n}function uI(n){return Sa.loadJS(n)}function hI(){return Sa.gapiScript}function dI(n){return`__${n}${Math.floor(Math.random()*1e6)}`}/**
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
 */function fI(n,e){const t=Ea(n,"auth");if(t.isInitialized()){const i=t.getImmediate(),s=t.getOptions();if(sn(s,e??{}))return i;it(i,"already-initialized")}return t.initialize({options:e})}function pI(n,e){const t=(e==null?void 0:e.persistence)||[],r=(Array.isArray(t)?t:[t]).map(ut);e!=null&&e.errorMap&&n._updateErrorMap(e.errorMap),n._initializeWithPersistence(r,e==null?void 0:e.popupRedirectResolver)}function mI(n,e,t){const r=Br(n);$(/^https?:\/\//.test(e),r,"invalid-emulator-scheme");const i=!1,s=Tf(e),{host:a,port:c}=gI(e),u=c===null?"":`:${c}`,h={url:`${s}//${a}${u}/`},f=Object.freeze({host:a,port:c,protocol:s.replace(":",""),options:Object.freeze({disableWarnings:i})});if(!r._canInitEmulator){$(r.config.emulator&&r.emulatorConfig,r,"emulator-config-failed"),$(sn(h,r.config.emulator)&&sn(f,r.emulatorConfig),r,"emulator-config-failed");return}r.config.emulator=h,r.emulatorConfig=f,r.settings.appVerificationDisabledForTesting=!0,Gn(a)?(Yd(`${s}//${a}${u}`),Qd("Auth",!0)):_I()}function Tf(n){const e=n.indexOf(":");return e<0?"":n.substr(0,e+1)}function gI(n){const e=Tf(n),t=/(\/\/)?([^?#/]+)/.exec(n.substr(e.length));if(!t)return{host:"",port:null};const r=t[2].split("@").pop()||"",i=/^(\[[^\]]+\])(:|$)/.exec(r);if(i){const s=i[1];return{host:s,port:nh(r.substr(s.length+1))}}else{const[s,a]=r.split(":");return{host:s,port:nh(a)}}}function nh(n){if(!n)return null;const e=Number(n);return isNaN(e)?null:e}function _I(){function n(){const e=document.createElement("p"),t=e.style;e.innerText="Running in emulator mode. Do not use with production credentials.",t.position="fixed",t.width="100%",t.backgroundColor="#ffffff",t.border=".1em solid #000000",t.color="#b50000",t.bottom="0px",t.left="0px",t.margin="0px",t.zIndex="10000",t.textAlign="center",e.classList.add("firebase-emulator-warning"),document.body.appendChild(e)}typeof console<"u"&&typeof console.info=="function"&&console.info("WARNING: You are using the Auth Emulator, which is intended for local testing only.  Do not use with production credentials."),typeof window<"u"&&typeof document<"u"&&(document.readyState==="loading"?window.addEventListener("DOMContentLoaded",n):n())}/**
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
 */class wf{constructor(e,t){this.providerId=e,this.signInMethod=t}toJSON(){return lt("not implemented")}_getIdTokenResponse(e){return lt("not implemented")}_linkToIdToken(e,t){return lt("not implemented")}_getReauthenticationResolver(e){return lt("not implemented")}}/**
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
 */async function kn(n,e){return cf(n,"POST","/v1/accounts:signInWithIdp",ys(n,e))}/**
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
 */const yI="http://localhost";class an extends wf{constructor(){super(...arguments),this.pendingToken=null}static _fromParams(e){const t=new an(e.providerId,e.signInMethod);return e.idToken||e.accessToken?(e.idToken&&(t.idToken=e.idToken),e.accessToken&&(t.accessToken=e.accessToken),e.nonce&&!e.pendingToken&&(t.nonce=e.nonce),e.pendingToken&&(t.pendingToken=e.pendingToken)):e.oauthToken&&e.oauthTokenSecret?(t.accessToken=e.oauthToken,t.secret=e.oauthTokenSecret):it("argument-error"),t}toJSON(){return{idToken:this.idToken,accessToken:this.accessToken,secret:this.secret,nonce:this.nonce,pendingToken:this.pendingToken,providerId:this.providerId,signInMethod:this.signInMethod}}static fromJSON(e){const t=typeof e=="string"?JSON.parse(e):e,{providerId:r,signInMethod:i,...s}=t;if(!r||!i)return null;const a=new an(r,i);return a.idToken=s.idToken||void 0,a.accessToken=s.accessToken||void 0,a.secret=s.secret,a.nonce=s.nonce,a.pendingToken=s.pendingToken||null,a}_getIdTokenResponse(e){const t=this.buildRequest();return kn(e,t)}_linkToIdToken(e,t){const r=this.buildRequest();return r.idToken=t,kn(e,r)}_getReauthenticationResolver(e){const t=this.buildRequest();return t.autoCreate=!1,kn(e,t)}buildRequest(){const e={requestUri:yI,returnSecureToken:!0};if(this.pendingToken)e.pendingToken=this.pendingToken;else{const t={};this.idToken&&(t.id_token=this.idToken),this.accessToken&&(t.access_token=this.accessToken),this.secret&&(t.oauth_token_secret=this.secret),t.providerId=this.providerId,this.nonce&&!this.pendingToken&&(t.nonce=this.nonce),e.postBody=xr(t)}return e}}/**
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
 */class Ra{constructor(e){this.providerId=e,this.defaultLanguageCode=null,this.customParameters={}}setDefaultLanguage(e){this.defaultLanguageCode=e}setCustomParameters(e){return this.customParameters=e,this}getCustomParameters(){return this.customParameters}}/**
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
 */class jr extends Ra{constructor(){super(...arguments),this.scopes=[]}addScope(e){return this.scopes.includes(e)||this.scopes.push(e),this}getScopes(){return[...this.scopes]}}/**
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
 */class St extends jr{constructor(){super("facebook.com")}static credential(e){return an._fromParams({providerId:St.PROVIDER_ID,signInMethod:St.FACEBOOK_SIGN_IN_METHOD,accessToken:e})}static credentialFromResult(e){return St.credentialFromTaggedObject(e)}static credentialFromError(e){return St.credentialFromTaggedObject(e.customData||{})}static credentialFromTaggedObject({_tokenResponse:e}){if(!e||!("oauthAccessToken"in e)||!e.oauthAccessToken)return null;try{return St.credential(e.oauthAccessToken)}catch{return null}}}St.FACEBOOK_SIGN_IN_METHOD="facebook.com";St.PROVIDER_ID="facebook.com";/**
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
 */class at extends jr{constructor(){super("google.com"),this.addScope("profile")}static credential(e,t){return an._fromParams({providerId:at.PROVIDER_ID,signInMethod:at.GOOGLE_SIGN_IN_METHOD,idToken:e,accessToken:t})}static credentialFromResult(e){return at.credentialFromTaggedObject(e)}static credentialFromError(e){return at.credentialFromTaggedObject(e.customData||{})}static credentialFromTaggedObject({_tokenResponse:e}){if(!e)return null;const{oauthIdToken:t,oauthAccessToken:r}=e;if(!t&&!r)return null;try{return at.credential(t,r)}catch{return null}}}at.GOOGLE_SIGN_IN_METHOD="google.com";at.PROVIDER_ID="google.com";/**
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
 */class Rt extends jr{constructor(){super("github.com")}static credential(e){return an._fromParams({providerId:Rt.PROVIDER_ID,signInMethod:Rt.GITHUB_SIGN_IN_METHOD,accessToken:e})}static credentialFromResult(e){return Rt.credentialFromTaggedObject(e)}static credentialFromError(e){return Rt.credentialFromTaggedObject(e.customData||{})}static credentialFromTaggedObject({_tokenResponse:e}){if(!e||!("oauthAccessToken"in e)||!e.oauthAccessToken)return null;try{return Rt.credential(e.oauthAccessToken)}catch{return null}}}Rt.GITHUB_SIGN_IN_METHOD="github.com";Rt.PROVIDER_ID="github.com";/**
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
 */class Pt extends jr{constructor(){super("twitter.com")}static credential(e,t){return an._fromParams({providerId:Pt.PROVIDER_ID,signInMethod:Pt.TWITTER_SIGN_IN_METHOD,oauthToken:e,oauthTokenSecret:t})}static credentialFromResult(e){return Pt.credentialFromTaggedObject(e)}static credentialFromError(e){return Pt.credentialFromTaggedObject(e.customData||{})}static credentialFromTaggedObject({_tokenResponse:e}){if(!e)return null;const{oauthAccessToken:t,oauthTokenSecret:r}=e;if(!t||!r)return null;try{return Pt.credential(t,r)}catch{return null}}}Pt.TWITTER_SIGN_IN_METHOD="twitter.com";Pt.PROVIDER_ID="twitter.com";/**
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
 */class cn{constructor(e){this.user=e.user,this.providerId=e.providerId,this._tokenResponse=e._tokenResponse,this.operationType=e.operationType}static async _fromIdTokenResponse(e,t,r,i=!1){const s=await He._fromIdTokenResponse(e,r,i),a=rh(r);return new cn({user:s,providerId:a,_tokenResponse:r,operationType:t})}static async _forOperation(e,t,r){await e._updateTokensIfNecessary(r,!0);const i=rh(r);return new cn({user:e,providerId:i,_tokenResponse:r,operationType:t})}}function rh(n){return n.providerId?n.providerId:"phoneNumber"in n?"phone":null}/**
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
 */class Ji extends yt{constructor(e,t,r,i){super(t.code,t.message),this.operationType=r,this.user=i,Object.setPrototypeOf(this,Ji.prototype),this.customData={appName:e.name,tenantId:e.tenantId??void 0,_serverResponse:t.customData._serverResponse,operationType:r}}static _fromErrorAndOperation(e,t,r,i){return new Ji(e,t,r,i)}}function Af(n,e,t,r){return(e==="reauthenticate"?t._getReauthenticationResolver(n):t._getIdTokenResponse(n)).catch(s=>{throw s.code==="auth/multi-factor-auth-required"?Ji._fromErrorAndOperation(n,s,e,r):s})}async function EI(n,e,t=!1){const r=await kr(n,e._linkToIdToken(n.auth,await n.getIdToken()),t);return cn._forOperation(n,"link",r)}/**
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
 */async function II(n,e,t=!1){const{auth:r}=n;if(Ge(r.app))return Promise.reject(Lt(r));const i="reauthenticate";try{const s=await kr(n,Af(r,i,e,n),t);$(s.idToken,r,"internal-error");const a=ba(s.idToken);$(a,r,"internal-error");const{sub:c}=a;return $(n.uid===c,r,"user-mismatch"),cn._forOperation(n,i,s)}catch(s){throw(s==null?void 0:s.code)==="auth/user-not-found"&&it(r,"user-mismatch"),s}}/**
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
 */async function TI(n,e,t=!1){if(Ge(n.app))return Promise.reject(Lt(n));const r="signIn",i=await Af(n,r,e),s=await cn._fromIdTokenResponse(n,r,i);return t||await n._updateCurrentUser(s.user),s}/**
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
 */async function wI(n,e){return cf(n,"POST","/v1/accounts:signInWithCustomToken",ys(n,e))}/**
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
 */async function kv(n,e){if(Ge(n.app))return Promise.reject(Lt(n));const t=Br(n),r=await wI(t,{token:e,returnSecureToken:!0}),i=await cn._fromIdTokenResponse(t,"signIn",r);return await t._updateCurrentUser(i.user),i}function AI(n,e,t,r){return de(n).onIdTokenChanged(e,t,r)}function bI(n,e,t){return de(n).beforeAuthStateChanged(e,t)}function Nv(n,e,t,r){return de(n).onAuthStateChanged(e,t,r)}function Ov(n){return de(n).signOut()}const Xi="__sak";/**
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
 */class bf{constructor(e,t){this.storageRetriever=e,this.type=t}_isAvailable(){try{return this.storage?(this.storage.setItem(Xi,"1"),this.storage.removeItem(Xi),Promise.resolve(!0)):Promise.resolve(!1)}catch{return Promise.resolve(!1)}}_set(e,t){return this.storage.setItem(e,JSON.stringify(t)),Promise.resolve()}_get(e){const t=this.storage.getItem(e);return Promise.resolve(t?JSON.parse(t):null)}_remove(e){return this.storage.removeItem(e),Promise.resolve()}get storage(){return this.storageRetriever()}}/**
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
 */const vI=1e3,SI=10;class vf extends bf{constructor(){super(()=>window.localStorage,"LOCAL"),this.boundEventHandler=(e,t)=>this.onStorageEvent(e,t),this.listeners={},this.localCache={},this.pollTimer=null,this.fallbackToPolling=Ef(),this._shouldAllowMigration=!0}forAllChangedKeys(e){for(const t of Object.keys(this.listeners)){const r=this.storage.getItem(t),i=this.localCache[t];r!==i&&e(t,i,r)}}onStorageEvent(e,t=!1){if(!e.key){this.forAllChangedKeys((a,c,u)=>{this.notifyListeners(a,u)});return}const r=e.key;t?this.detachListener():this.stopPolling();const i=()=>{const a=this.storage.getItem(r);!t&&this.localCache[r]===a||this.notifyListeners(r,a)},s=this.storage.getItem(r);rI()&&s!==e.newValue&&e.newValue!==e.oldValue?setTimeout(i,SI):i()}notifyListeners(e,t){this.localCache[e]=t;const r=this.listeners[e];if(r)for(const i of Array.from(r))i(t&&JSON.parse(t))}startPolling(){this.stopPolling(),this.pollTimer=setInterval(()=>{this.forAllChangedKeys((e,t,r)=>{this.onStorageEvent(new StorageEvent("storage",{key:e,oldValue:t,newValue:r}),!0)})},vI)}stopPolling(){this.pollTimer&&(clearInterval(this.pollTimer),this.pollTimer=null)}attachListener(){window.addEventListener("storage",this.boundEventHandler)}detachListener(){window.removeEventListener("storage",this.boundEventHandler)}_addListener(e,t){Object.keys(this.listeners).length===0&&(this.fallbackToPolling?this.startPolling():this.attachListener()),this.listeners[e]||(this.listeners[e]=new Set,this.localCache[e]=this.storage.getItem(e)),this.listeners[e].add(t)}_removeListener(e,t){this.listeners[e]&&(this.listeners[e].delete(t),this.listeners[e].size===0&&delete this.listeners[e]),Object.keys(this.listeners).length===0&&(this.detachListener(),this.stopPolling())}async _set(e,t){await super._set(e,t),this.localCache[e]=JSON.stringify(t)}async _get(e){const t=await super._get(e);return this.localCache[e]=JSON.stringify(t),t}async _remove(e){await super._remove(e),delete this.localCache[e]}}vf.type="LOCAL";const RI=vf;/**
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
 */class Sf extends bf{constructor(){super(()=>window.sessionStorage,"SESSION")}_addListener(e,t){}_removeListener(e,t){}}Sf.type="SESSION";const Rf=Sf;/**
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
 */function PI(n){return Promise.all(n.map(async e=>{try{return{fulfilled:!0,value:await e}}catch(t){return{fulfilled:!1,reason:t}}}))}/**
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
 */class Es{constructor(e){this.eventTarget=e,this.handlersMap={},this.boundEventHandler=this.handleEvent.bind(this)}static _getInstance(e){const t=this.receivers.find(i=>i.isListeningto(e));if(t)return t;const r=new Es(e);return this.receivers.push(r),r}isListeningto(e){return this.eventTarget===e}async handleEvent(e){const t=e,{eventId:r,eventType:i,data:s}=t.data,a=this.handlersMap[i];if(!(a!=null&&a.size))return;t.ports[0].postMessage({status:"ack",eventId:r,eventType:i});const c=Array.from(a).map(async h=>h(t.origin,s)),u=await PI(c);t.ports[0].postMessage({status:"done",eventId:r,eventType:i,response:u})}_subscribe(e,t){Object.keys(this.handlersMap).length===0&&this.eventTarget.addEventListener("message",this.boundEventHandler),this.handlersMap[e]||(this.handlersMap[e]=new Set),this.handlersMap[e].add(t)}_unsubscribe(e,t){this.handlersMap[e]&&t&&this.handlersMap[e].delete(t),(!t||this.handlersMap[e].size===0)&&delete this.handlersMap[e],Object.keys(this.handlersMap).length===0&&this.eventTarget.removeEventListener("message",this.boundEventHandler)}}Es.receivers=[];/**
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
 */function Pa(n="",e=10){let t="";for(let r=0;r<e;r++)t+=Math.floor(Math.random()*10);return n+t}/**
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
 */class CI{constructor(e){this.target=e,this.handlers=new Set}removeMessageHandler(e){e.messageChannel&&(e.messageChannel.port1.removeEventListener("message",e.onMessage),e.messageChannel.port1.close()),this.handlers.delete(e)}async _send(e,t,r=50){const i=typeof MessageChannel<"u"?new MessageChannel:null;if(!i)throw new Error("connection_unavailable");let s,a;return new Promise((c,u)=>{const h=Pa("",20);i.port1.start();const f=setTimeout(()=>{u(new Error("unsupported_event"))},r);a={messageChannel:i,onMessage(p){const g=p;if(g.data.eventId===h)switch(g.data.status){case"ack":clearTimeout(f),s=setTimeout(()=>{u(new Error("timeout"))},3e3);break;case"done":clearTimeout(s),c(g.data.response);break;default:clearTimeout(f),clearTimeout(s),u(new Error("invalid_response"));break}}},this.handlers.add(a),i.port1.addEventListener("message",a.onMessage),this.target.postMessage({eventType:e,eventId:h,data:t},[i.port2])}).finally(()=>{a&&this.removeMessageHandler(a)})}}/**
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
 */function Ze(){return window}function kI(n){Ze().location.href=n}/**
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
 */function Pf(){return typeof Ze().WorkerGlobalScope<"u"&&typeof Ze().importScripts=="function"}async function NI(){if(!(navigator!=null&&navigator.serviceWorker))return null;try{return(await navigator.serviceWorker.ready).active}catch{return null}}function OI(){var n;return((n=navigator==null?void 0:navigator.serviceWorker)==null?void 0:n.controller)||null}function DI(){return Pf()?self:null}/**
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
 */const Cf="firebaseLocalStorageDb",LI=1,Zi="firebaseLocalStorage",kf="fbase_key";class Gr{constructor(e){this.request=e}toPromise(){return new Promise((e,t)=>{this.request.addEventListener("success",()=>{e(this.request.result)}),this.request.addEventListener("error",()=>{t(this.request.error)})})}}function Is(n,e){return n.transaction([Zi],e?"readwrite":"readonly").objectStore(Zi)}function VI(){const n=indexedDB.deleteDatabase(Cf);return new Gr(n).toPromise()}function Go(){const n=indexedDB.open(Cf,LI);return new Promise((e,t)=>{n.addEventListener("error",()=>{t(n.error)}),n.addEventListener("upgradeneeded",()=>{const r=n.result;try{r.createObjectStore(Zi,{keyPath:kf})}catch(i){t(i)}}),n.addEventListener("success",async()=>{const r=n.result;r.objectStoreNames.contains(Zi)?e(r):(r.close(),await VI(),e(await Go()))})})}async function ih(n,e,t){const r=Is(n,!0).put({[kf]:e,value:t});return new Gr(r).toPromise()}async function MI(n,e){const t=Is(n,!1).get(e),r=await new Gr(t).toPromise();return r===void 0?null:r.value}function sh(n,e){const t=Is(n,!0).delete(e);return new Gr(t).toPromise()}const UI=800,xI=3;class Nf{constructor(){this.type="LOCAL",this._shouldAllowMigration=!0,this.listeners={},this.localCache={},this.pollTimer=null,this.pendingWrites=0,this.receiver=null,this.sender=null,this.serviceWorkerReceiverAvailable=!1,this.activeServiceWorker=null,this._workerInitializationPromise=this.initializeServiceWorkerMessaging().then(()=>{},()=>{})}async _openDb(){return this.db?this.db:(this.db=await Go(),this.db)}async _withRetries(e){let t=0;for(;;)try{const r=await this._openDb();return await e(r)}catch(r){if(t++>xI)throw r;this.db&&(this.db.close(),this.db=void 0)}}async initializeServiceWorkerMessaging(){return Pf()?this.initializeReceiver():this.initializeSender()}async initializeReceiver(){this.receiver=Es._getInstance(DI()),this.receiver._subscribe("keyChanged",async(e,t)=>({keyProcessed:(await this._poll()).includes(t.key)})),this.receiver._subscribe("ping",async(e,t)=>["keyChanged"])}async initializeSender(){var t,r;if(this.activeServiceWorker=await NI(),!this.activeServiceWorker)return;this.sender=new CI(this.activeServiceWorker);const e=await this.sender._send("ping",{},800);e&&(t=e[0])!=null&&t.fulfilled&&(r=e[0])!=null&&r.value.includes("keyChanged")&&(this.serviceWorkerReceiverAvailable=!0)}async notifyServiceWorker(e){if(!(!this.sender||!this.activeServiceWorker||OI()!==this.activeServiceWorker))try{await this.sender._send("keyChanged",{key:e},this.serviceWorkerReceiverAvailable?800:50)}catch{}}async _isAvailable(){try{if(!indexedDB)return!1;const e=await Go();return await ih(e,Xi,"1"),await sh(e,Xi),!0}catch{}return!1}async _withPendingWrite(e){this.pendingWrites++;try{await e()}finally{this.pendingWrites--}}async _set(e,t){return this._withPendingWrite(async()=>(await this._withRetries(r=>ih(r,e,t)),this.localCache[e]=t,this.notifyServiceWorker(e)))}async _get(e){const t=await this._withRetries(r=>MI(r,e));return this.localCache[e]=t,t}async _remove(e){return this._withPendingWrite(async()=>(await this._withRetries(t=>sh(t,e)),delete this.localCache[e],this.notifyServiceWorker(e)))}async _poll(){const e=await this._withRetries(i=>{const s=Is(i,!1).getAll();return new Gr(s).toPromise()});if(!e)return[];if(this.pendingWrites!==0)return[];const t=[],r=new Set;if(e.length!==0)for(const{fbase_key:i,value:s}of e)r.add(i),JSON.stringify(this.localCache[i])!==JSON.stringify(s)&&(this.notifyListeners(i,s),t.push(i));for(const i of Object.keys(this.localCache))this.localCache[i]&&!r.has(i)&&(this.notifyListeners(i,null),t.push(i));return t}notifyListeners(e,t){this.localCache[e]=t;const r=this.listeners[e];if(r)for(const i of Array.from(r))i(t)}startPolling(){this.stopPolling(),this.pollTimer=setInterval(async()=>this._poll(),UI)}stopPolling(){this.pollTimer&&(clearInterval(this.pollTimer),this.pollTimer=null)}_addListener(e,t){Object.keys(this.listeners).length===0&&this.startPolling(),this.listeners[e]||(this.listeners[e]=new Set,this._get(e)),this.listeners[e].add(t)}_removeListener(e,t){this.listeners[e]&&(this.listeners[e].delete(t),this.listeners[e].size===0&&delete this.listeners[e]),Object.keys(this.listeners).length===0&&this.stopPolling()}}Nf.type="LOCAL";const FI=Nf;new Fr(3e4,6e4);/**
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
 */function Of(n,e){return e?ut(e):($(n._popupRedirectResolver,n,"argument-error"),n._popupRedirectResolver)}/**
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
 */class Ca extends wf{constructor(e){super("custom","custom"),this.params=e}_getIdTokenResponse(e){return kn(e,this._buildIdpRequest())}_linkToIdToken(e,t){return kn(e,this._buildIdpRequest(t))}_getReauthenticationResolver(e){return kn(e,this._buildIdpRequest())}_buildIdpRequest(e){const t={requestUri:this.params.requestUri,sessionId:this.params.sessionId,postBody:this.params.postBody,tenantId:this.params.tenantId,pendingToken:this.params.pendingToken,returnSecureToken:!0,returnIdpCredential:!0};return e&&(t.idToken=e),t}}function BI(n){return TI(n.auth,new Ca(n),n.bypassAuthState)}function jI(n){const{auth:e,user:t}=n;return $(t,e,"internal-error"),II(t,new Ca(n),n.bypassAuthState)}async function GI(n){const{auth:e,user:t}=n;return $(t,e,"internal-error"),EI(t,new Ca(n),n.bypassAuthState)}/**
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
 */class Df{constructor(e,t,r,i,s=!1){this.auth=e,this.resolver=r,this.user=i,this.bypassAuthState=s,this.pendingPromise=null,this.eventManager=null,this.filter=Array.isArray(t)?t:[t]}execute(){return new Promise(async(e,t)=>{this.pendingPromise={resolve:e,reject:t};try{this.eventManager=await this.resolver._initialize(this.auth),await this.onExecution(),this.eventManager.registerConsumer(this)}catch(r){this.reject(r)}})}async onAuthEvent(e){const{urlResponse:t,sessionId:r,postBody:i,tenantId:s,error:a,type:c}=e;if(a){this.reject(a);return}const u={auth:this.auth,requestUri:t,sessionId:r,tenantId:s||void 0,postBody:i||void 0,user:this.user,bypassAuthState:this.bypassAuthState};try{this.resolve(await this.getIdpTask(c)(u))}catch(h){this.reject(h)}}onError(e){this.reject(e)}getIdpTask(e){switch(e){case"signInViaPopup":case"signInViaRedirect":return BI;case"linkViaPopup":case"linkViaRedirect":return GI;case"reauthViaPopup":case"reauthViaRedirect":return jI;default:it(this.auth,"internal-error")}}resolve(e){mt(this.pendingPromise,"Pending promise was never set"),this.pendingPromise.resolve(e),this.unregisterAndCleanUp()}reject(e){mt(this.pendingPromise,"Pending promise was never set"),this.pendingPromise.reject(e),this.unregisterAndCleanUp()}unregisterAndCleanUp(){this.eventManager&&this.eventManager.unregisterConsumer(this),this.pendingPromise=null,this.cleanUp()}}/**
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
 */const qI=new Fr(2e3,1e4);async function Dv(n,e,t){if(Ge(n.app))return Promise.reject(ze(n,"operation-not-supported-in-this-environment"));const r=Br(n);BE(n,e,Ra);const i=Of(r,t);return new tn(r,"signInViaPopup",e,i).executeNotNull()}class tn extends Df{constructor(e,t,r,i,s){super(e,t,i,s),this.provider=r,this.authWindow=null,this.pollId=null,tn.currentPopupAction&&tn.currentPopupAction.cancel(),tn.currentPopupAction=this}async executeNotNull(){const e=await this.execute();return $(e,this.auth,"internal-error"),e}async onExecution(){mt(this.filter.length===1,"Popup operations only handle one event");const e=Pa();this.authWindow=await this.resolver._openPopup(this.auth,this.provider,this.filter[0],e),this.authWindow.associatedEvent=e,this.resolver._originValidation(this.auth).catch(t=>{this.reject(t)}),this.resolver._isIframeWebStorageSupported(this.auth,t=>{t||this.reject(ze(this.auth,"web-storage-unsupported"))}),this.pollUserCancellation()}get eventId(){var e;return((e=this.authWindow)==null?void 0:e.associatedEvent)||null}cancel(){this.reject(ze(this.auth,"cancelled-popup-request"))}cleanUp(){this.authWindow&&this.authWindow.close(),this.pollId&&window.clearTimeout(this.pollId),this.authWindow=null,this.pollId=null,tn.currentPopupAction=null}pollUserCancellation(){const e=()=>{var t,r;if((r=(t=this.authWindow)==null?void 0:t.window)!=null&&r.closed){this.pollId=window.setTimeout(()=>{this.pollId=null,this.reject(ze(this.auth,"popup-closed-by-user"))},8e3);return}this.pollId=window.setTimeout(e,qI.get())};e()}}tn.currentPopupAction=null;/**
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
 */const $I="pendingRedirect",Ni=new Map;class HI extends Df{constructor(e,t,r=!1){super(e,["signInViaRedirect","linkViaRedirect","reauthViaRedirect","unknown"],t,void 0,r),this.eventId=null}async execute(){let e=Ni.get(this.auth._key());if(!e){try{const r=await zI(this.resolver,this.auth)?await super.execute():null;e=()=>Promise.resolve(r)}catch(t){e=()=>Promise.reject(t)}Ni.set(this.auth._key(),e)}return this.bypassAuthState||Ni.set(this.auth._key(),()=>Promise.resolve(null)),e()}async onAuthEvent(e){if(e.type==="signInViaRedirect")return super.onAuthEvent(e);if(e.type==="unknown"){this.resolve(null);return}if(e.eventId){const t=await this.auth._redirectUserForId(e.eventId);if(t)return this.user=t,super.onAuthEvent(e);this.resolve(null)}}async onExecution(){}cleanUp(){}}async function zI(n,e){const t=YI(e),r=KI(n);if(!await r._isAvailable())return!1;const i=await r._get(t)==="true";return await r._remove(t),i}function WI(n,e){Ni.set(n._key(),e)}function KI(n){return ut(n._redirectPersistence)}function YI(n){return ki($I,n.config.apiKey,n.name)}async function QI(n,e,t=!1){if(Ge(n.app))return Promise.reject(Lt(n));const r=Br(n),i=Of(r,e),a=await new HI(r,i,t).execute();return a&&!t&&(delete a.user._redirectEventId,await r._persistUserIfCurrent(a.user),await r._setRedirectUser(null,e)),a}/**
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
 */const JI=600*1e3;class XI{constructor(e){this.auth=e,this.cachedEventUids=new Set,this.consumers=new Set,this.queuedRedirectEvent=null,this.hasHandledPotentialRedirect=!1,this.lastProcessedEventTime=Date.now()}registerConsumer(e){this.consumers.add(e),this.queuedRedirectEvent&&this.isEventForConsumer(this.queuedRedirectEvent,e)&&(this.sendToConsumer(this.queuedRedirectEvent,e),this.saveEventToCache(this.queuedRedirectEvent),this.queuedRedirectEvent=null)}unregisterConsumer(e){this.consumers.delete(e)}onEvent(e){if(this.hasEventBeenHandled(e))return!1;let t=!1;return this.consumers.forEach(r=>{this.isEventForConsumer(e,r)&&(t=!0,this.sendToConsumer(e,r),this.saveEventToCache(e))}),this.hasHandledPotentialRedirect||!ZI(e)||(this.hasHandledPotentialRedirect=!0,t||(this.queuedRedirectEvent=e,t=!0)),t}sendToConsumer(e,t){var r;if(e.error&&!Lf(e)){const i=((r=e.error.code)==null?void 0:r.split("auth/")[1])||"internal-error";t.onError(ze(this.auth,i))}else t.onAuthEvent(e)}isEventForConsumer(e,t){const r=t.eventId===null||!!e.eventId&&e.eventId===t.eventId;return t.filter.includes(e.type)&&r}hasEventBeenHandled(e){return Date.now()-this.lastProcessedEventTime>=JI&&this.cachedEventUids.clear(),this.cachedEventUids.has(oh(e))}saveEventToCache(e){this.cachedEventUids.add(oh(e)),this.lastProcessedEventTime=Date.now()}}function oh(n){return[n.type,n.eventId,n.sessionId,n.tenantId].filter(e=>e).join("-")}function Lf({type:n,error:e}){return n==="unknown"&&(e==null?void 0:e.code)==="auth/no-auth-event"}function ZI(n){switch(n.type){case"signInViaRedirect":case"linkViaRedirect":case"reauthViaRedirect":return!0;case"unknown":return Lf(n);default:return!1}}/**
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
 */async function eT(n,e={}){return $n(n,"GET","/v1/projects",e)}/**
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
 */const tT=/^\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}$/,nT=/^https?/;async function rT(n){if(n.config.emulator)return;const{authorizedDomains:e}=await eT(n);for(const t of e)try{if(iT(t))return}catch{}it(n,"unauthorized-domain")}function iT(n){const e=Bo(),{protocol:t,hostname:r}=new URL(e);if(n.startsWith("chrome-extension://")){const a=new URL(n);return a.hostname===""&&r===""?t==="chrome-extension:"&&n.replace("chrome-extension://","")===e.replace("chrome-extension://",""):t==="chrome-extension:"&&a.hostname===r}if(!nT.test(t))return!1;if(tT.test(n))return r===n;const i=n.replace(/\./g,"\\.");return new RegExp("^(.+\\."+i+"|"+i+")$","i").test(r)}/**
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
 */const sT=new Fr(3e4,6e4);function ah(){const n=Ze().___jsl;if(n!=null&&n.H){for(const e of Object.keys(n.H))if(n.H[e].r=n.H[e].r||[],n.H[e].L=n.H[e].L||[],n.H[e].r=[...n.H[e].L],n.CP)for(let t=0;t<n.CP.length;t++)n.CP[t]=null}}function oT(n){return new Promise((e,t)=>{var i,s,a;function r(){ah(),gapi.load("gapi.iframes",{callback:()=>{e(gapi.iframes.getContext())},ontimeout:()=>{ah(),t(ze(n,"network-request-failed"))},timeout:sT.get()})}if((s=(i=Ze().gapi)==null?void 0:i.iframes)!=null&&s.Iframe)e(gapi.iframes.getContext());else if((a=Ze().gapi)!=null&&a.load)r();else{const c=dI("iframefcb");return Ze()[c]=()=>{gapi.load?r():t(ze(n,"network-request-failed"))},uI(`${hI()}?onload=${c}`).catch(u=>t(u))}}).catch(e=>{throw Oi=null,e})}let Oi=null;function aT(n){return Oi=Oi||oT(n),Oi}/**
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
 */const cT=new Fr(5e3,15e3),lT="__/auth/iframe",uT="emulator/auth/iframe",hT={style:{position:"absolute",top:"-100px",width:"1px",height:"1px"},"aria-hidden":"true",tabindex:"-1"},dT=new Map([["identitytoolkit.googleapis.com","p"],["staging-identitytoolkit.sandbox.googleapis.com","s"],["test-identitytoolkit.sandbox.googleapis.com","t"]]);function fT(n){const e=n.config;$(e.authDomain,n,"auth-domain-config-required");const t=e.emulator?Aa(e,uT):`https://${n.config.authDomain}/${lT}`,r={apiKey:e.apiKey,appName:n.name,v:qn},i=dT.get(n.config.apiHost);i&&(r.eid=i);const s=n._getFrameworks();return s.length&&(r.fw=s.join(",")),`${t}?${xr(r).slice(1)}`}async function pT(n){const e=await aT(n),t=Ze().gapi;return $(t,n,"internal-error"),e.open({where:document.body,url:fT(n),messageHandlersFilter:t.iframes.CROSS_ORIGIN_IFRAMES_FILTER,attributes:hT,dontclear:!0},r=>new Promise(async(i,s)=>{await r.restyle({setHideOnLeave:!1});const a=ze(n,"network-request-failed"),c=Ze().setTimeout(()=>{s(a)},cT.get());function u(){Ze().clearTimeout(c),i(r)}r.ping(u).then(u,()=>{s(a)})}))}/**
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
 */const mT={location:"yes",resizable:"yes",statusbar:"yes",toolbar:"no"},gT=500,_T=600,yT="_blank",ET="http://localhost";class ch{constructor(e){this.window=e,this.associatedEvent=null}close(){if(this.window)try{this.window.close()}catch{}}}function IT(n,e,t,r=gT,i=_T){const s=Math.max((window.screen.availHeight-i)/2,0).toString(),a=Math.max((window.screen.availWidth-r)/2,0).toString();let c="";const u={...mT,width:r.toString(),height:i.toString(),top:s,left:a},h=Pe().toLowerCase();t&&(c=pf(h)?yT:t),df(h)&&(e=e||ET,u.scrollbars="yes");const f=Object.entries(u).reduce((g,[y,R])=>`${g}${y}=${R},`,"");if(nI(h)&&c!=="_self")return TT(e||"",c),new ch(null);const p=window.open(e||"",c,f);$(p,n,"popup-blocked");try{p.focus()}catch{}return new ch(p)}function TT(n,e){const t=document.createElement("a");t.href=n,t.target=e;const r=document.createEvent("MouseEvent");r.initMouseEvent("click",!0,!0,window,1,0,0,0,0,!1,!1,!1,!1,1,null),t.dispatchEvent(r)}/**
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
 */const wT="__/auth/handler",AT="emulator/auth/handler",bT=encodeURIComponent("fac");async function lh(n,e,t,r,i,s){$(n.config.authDomain,n,"auth-domain-config-required"),$(n.config.apiKey,n,"invalid-api-key");const a={apiKey:n.config.apiKey,appName:n.name,authType:t,redirectUrl:r,v:qn,eventId:i};if(e instanceof Ra){e.setDefaultLanguage(n.languageCode),a.providerId=e.providerId||"",Sy(e.getCustomParameters())||(a.customParameters=JSON.stringify(e.getCustomParameters()));for(const[f,p]of Object.entries({}))a[f]=p}if(e instanceof jr){const f=e.getScopes().filter(p=>p!=="");f.length>0&&(a.scopes=f.join(","))}n.tenantId&&(a.tid=n.tenantId);const c=a;for(const f of Object.keys(c))c[f]===void 0&&delete c[f];const u=await n._getAppCheckToken(),h=u?`#${bT}=${encodeURIComponent(u)}`:"";return`${vT(n)}?${xr(c).slice(1)}${h}`}function vT({config:n}){return n.emulator?Aa(n,AT):`https://${n.authDomain}/${wT}`}/**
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
 */const yo="webStorageSupport";class ST{constructor(){this.eventManagers={},this.iframes={},this.originValidationPromises={},this._redirectPersistence=Rf,this._completeRedirectFn=QI,this._overrideRedirectResult=WI}async _openPopup(e,t,r,i){var a;mt((a=this.eventManagers[e._key()])==null?void 0:a.manager,"_initialize() not called before _openPopup()");const s=await lh(e,t,r,Bo(),i);return IT(e,s,Pa())}async _openRedirect(e,t,r,i){await this._originValidation(e);const s=await lh(e,t,r,Bo(),i);return kI(s),new Promise(()=>{})}_initialize(e){const t=e._key();if(this.eventManagers[t]){const{manager:i,promise:s}=this.eventManagers[t];return i?Promise.resolve(i):(mt(s,"If manager is not set, promise should be"),s)}const r=this.initAndGetManager(e);return this.eventManagers[t]={promise:r},r.catch(()=>{delete this.eventManagers[t]}),r}async initAndGetManager(e){const t=await pT(e),r=new XI(e);return t.register("authEvent",i=>($(i==null?void 0:i.authEvent,e,"invalid-auth-event"),{status:r.onEvent(i.authEvent)?"ACK":"ERROR"}),gapi.iframes.CROSS_ORIGIN_IFRAMES_FILTER),this.eventManagers[e._key()]={manager:r},this.iframes[e._key()]=t,r}_isIframeWebStorageSupported(e,t){this.iframes[e._key()].send(yo,{type:yo},i=>{var a;const s=(a=i==null?void 0:i[0])==null?void 0:a[yo];s!==void 0&&t(!!s),it(e,"internal-error")},gapi.iframes.CROSS_ORIGIN_IFRAMES_FILTER)}_originValidation(e){const t=e._key();return this.originValidationPromises[t]||(this.originValidationPromises[t]=rT(e)),this.originValidationPromises[t]}get _shouldInitProactively(){return Ef()||ff()||va()}}const RT=ST;var uh="@firebase/auth",hh="1.12.0";/**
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
 */class PT{constructor(e){this.auth=e,this.internalListeners=new Map}getUid(){var e;return this.assertAuthConfigured(),((e=this.auth.currentUser)==null?void 0:e.uid)||null}async getToken(e){return this.assertAuthConfigured(),await this.auth._initializationPromise,this.auth.currentUser?{accessToken:await this.auth.currentUser.getIdToken(e)}:null}addAuthTokenListener(e){if(this.assertAuthConfigured(),this.internalListeners.has(e))return;const t=this.auth.onIdTokenChanged(r=>{e((r==null?void 0:r.stsTokenManager.accessToken)||null)});this.internalListeners.set(e,t),this.updateProactiveRefresh()}removeAuthTokenListener(e){this.assertAuthConfigured();const t=this.internalListeners.get(e);t&&(this.internalListeners.delete(e),t(),this.updateProactiveRefresh())}assertAuthConfigured(){$(this.auth._initializationPromise,"dependent-sdk-initialized-before-auth")}updateProactiveRefresh(){this.internalListeners.size>0?this.auth._startProactiveRefresh():this.auth._stopProactiveRefresh()}}/**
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
 */function CT(n){switch(n){case"Node":return"node";case"ReactNative":return"rn";case"Worker":return"webworker";case"Cordova":return"cordova";case"WebExtension":return"web-extension";default:return}}function kT(n){Vn(new on("auth",(e,{options:t})=>{const r=e.getProvider("app").getImmediate(),i=e.getProvider("heartbeat"),s=e.getProvider("app-check-internal"),{apiKey:a,authDomain:c}=r.options;$(a&&!a.includes(":"),"invalid-api-key",{appName:r.name});const u={apiKey:a,authDomain:c,clientPlatform:n,apiHost:"identitytoolkit.googleapis.com",tokenApiHost:"securetoken.googleapis.com",apiScheme:"https",sdkClientVersion:If(n)},h=new cI(r,i,s,u);return pI(h,t),h},"PUBLIC").setInstantiationMode("EXPLICIT").setInstanceCreatedCallback((e,t,r)=>{e.getProvider("auth-internal").initialize()})),Vn(new on("auth-internal",e=>{const t=Br(e.getProvider("auth").getImmediate());return(r=>new PT(r))(t)},"PRIVATE").setInstantiationMode("EXPLICIT")),Dt(uh,hh,CT(n)),Dt(uh,hh,"esm2020")}/**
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
 */const NT=300,OT=Kd("authIdTokenMaxAge")||NT;let dh=null;const DT=n=>async e=>{const t=e&&await e.getIdTokenResult(),r=t&&(new Date().getTime()-Date.parse(t.issuedAtTime))/1e3;if(r&&r>OT)return;const i=t==null?void 0:t.token;dh!==i&&(dh=i,await fetch(n,{method:i?"POST":"DELETE",headers:i?{Authorization:`Bearer ${i}`}:{}}))};function Vf(n=Zd()){const e=Ea(n,"auth");if(e.isInitialized())return e.getImmediate();const t=fI(n,{popupRedirectResolver:RT,persistence:[FI,RI,Rf]}),r=Kd("authTokenSyncURL");if(r&&typeof isSecureContext=="boolean"&&isSecureContext){const s=new URL(r,location.origin);if(location.origin===s.origin){const a=DT(s.toString());bI(t,a,()=>a(t.currentUser)),AI(t,c=>a(c))}}const i=zd("auth");return i&&mI(t,`http://${i}`),t}function LT(){var n;return((n=document.getElementsByTagName("head"))==null?void 0:n[0])??document}lI({loadJS(n){return new Promise((e,t)=>{const r=document.createElement("script");r.setAttribute("src",n),r.onload=e,r.onerror=i=>{const s=ze("internal-error");s.customData=i,t(s)},r.type="text/javascript",r.charset="UTF-8",LT().appendChild(r)})},gapiScript:"https://apis.google.com/js/api.js",recaptchaV2Script:"https://www.google.com/recaptcha/api.js",recaptchaEnterpriseScript:"https://www.google.com/recaptcha/enterprise.js?render="});kT("Browser");var VT="firebase",MT="12.7.0";/**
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
 */Dt(VT,MT,"app");var fh=typeof globalThis<"u"?globalThis:typeof window<"u"?window:typeof global<"u"?global:typeof self<"u"?self:{};/** @license
Copyright The Closure Library Authors.
SPDX-License-Identifier: Apache-2.0
*/var Vt,Mf;(function(){var n;/** @license

 Copyright The Closure Library Authors.
 SPDX-License-Identifier: Apache-2.0
*/function e(T,_){function E(){}E.prototype=_.prototype,T.F=_.prototype,T.prototype=new E,T.prototype.constructor=T,T.D=function(A,w,v){for(var I=Array(arguments.length-2),ge=2;ge<arguments.length;ge++)I[ge-2]=arguments[ge];return _.prototype[w].apply(A,I)}}function t(){this.blockSize=-1}function r(){this.blockSize=-1,this.blockSize=64,this.g=Array(4),this.C=Array(this.blockSize),this.o=this.h=0,this.u()}e(r,t),r.prototype.u=function(){this.g[0]=1732584193,this.g[1]=4023233417,this.g[2]=2562383102,this.g[3]=271733878,this.o=this.h=0};function i(T,_,E){E||(E=0);const A=Array(16);if(typeof _=="string")for(var w=0;w<16;++w)A[w]=_.charCodeAt(E++)|_.charCodeAt(E++)<<8|_.charCodeAt(E++)<<16|_.charCodeAt(E++)<<24;else for(w=0;w<16;++w)A[w]=_[E++]|_[E++]<<8|_[E++]<<16|_[E++]<<24;_=T.g[0],E=T.g[1],w=T.g[2];let v=T.g[3],I;I=_+(v^E&(w^v))+A[0]+3614090360&4294967295,_=E+(I<<7&4294967295|I>>>25),I=v+(w^_&(E^w))+A[1]+3905402710&4294967295,v=_+(I<<12&4294967295|I>>>20),I=w+(E^v&(_^E))+A[2]+606105819&4294967295,w=v+(I<<17&4294967295|I>>>15),I=E+(_^w&(v^_))+A[3]+3250441966&4294967295,E=w+(I<<22&4294967295|I>>>10),I=_+(v^E&(w^v))+A[4]+4118548399&4294967295,_=E+(I<<7&4294967295|I>>>25),I=v+(w^_&(E^w))+A[5]+1200080426&4294967295,v=_+(I<<12&4294967295|I>>>20),I=w+(E^v&(_^E))+A[6]+2821735955&4294967295,w=v+(I<<17&4294967295|I>>>15),I=E+(_^w&(v^_))+A[7]+4249261313&4294967295,E=w+(I<<22&4294967295|I>>>10),I=_+(v^E&(w^v))+A[8]+1770035416&4294967295,_=E+(I<<7&4294967295|I>>>25),I=v+(w^_&(E^w))+A[9]+2336552879&4294967295,v=_+(I<<12&4294967295|I>>>20),I=w+(E^v&(_^E))+A[10]+4294925233&4294967295,w=v+(I<<17&4294967295|I>>>15),I=E+(_^w&(v^_))+A[11]+2304563134&4294967295,E=w+(I<<22&4294967295|I>>>10),I=_+(v^E&(w^v))+A[12]+1804603682&4294967295,_=E+(I<<7&4294967295|I>>>25),I=v+(w^_&(E^w))+A[13]+4254626195&4294967295,v=_+(I<<12&4294967295|I>>>20),I=w+(E^v&(_^E))+A[14]+2792965006&4294967295,w=v+(I<<17&4294967295|I>>>15),I=E+(_^w&(v^_))+A[15]+1236535329&4294967295,E=w+(I<<22&4294967295|I>>>10),I=_+(w^v&(E^w))+A[1]+4129170786&4294967295,_=E+(I<<5&4294967295|I>>>27),I=v+(E^w&(_^E))+A[6]+3225465664&4294967295,v=_+(I<<9&4294967295|I>>>23),I=w+(_^E&(v^_))+A[11]+643717713&4294967295,w=v+(I<<14&4294967295|I>>>18),I=E+(v^_&(w^v))+A[0]+3921069994&4294967295,E=w+(I<<20&4294967295|I>>>12),I=_+(w^v&(E^w))+A[5]+3593408605&4294967295,_=E+(I<<5&4294967295|I>>>27),I=v+(E^w&(_^E))+A[10]+38016083&4294967295,v=_+(I<<9&4294967295|I>>>23),I=w+(_^E&(v^_))+A[15]+3634488961&4294967295,w=v+(I<<14&4294967295|I>>>18),I=E+(v^_&(w^v))+A[4]+3889429448&4294967295,E=w+(I<<20&4294967295|I>>>12),I=_+(w^v&(E^w))+A[9]+568446438&4294967295,_=E+(I<<5&4294967295|I>>>27),I=v+(E^w&(_^E))+A[14]+3275163606&4294967295,v=_+(I<<9&4294967295|I>>>23),I=w+(_^E&(v^_))+A[3]+4107603335&4294967295,w=v+(I<<14&4294967295|I>>>18),I=E+(v^_&(w^v))+A[8]+1163531501&4294967295,E=w+(I<<20&4294967295|I>>>12),I=_+(w^v&(E^w))+A[13]+2850285829&4294967295,_=E+(I<<5&4294967295|I>>>27),I=v+(E^w&(_^E))+A[2]+4243563512&4294967295,v=_+(I<<9&4294967295|I>>>23),I=w+(_^E&(v^_))+A[7]+1735328473&4294967295,w=v+(I<<14&4294967295|I>>>18),I=E+(v^_&(w^v))+A[12]+2368359562&4294967295,E=w+(I<<20&4294967295|I>>>12),I=_+(E^w^v)+A[5]+4294588738&4294967295,_=E+(I<<4&4294967295|I>>>28),I=v+(_^E^w)+A[8]+2272392833&4294967295,v=_+(I<<11&4294967295|I>>>21),I=w+(v^_^E)+A[11]+1839030562&4294967295,w=v+(I<<16&4294967295|I>>>16),I=E+(w^v^_)+A[14]+4259657740&4294967295,E=w+(I<<23&4294967295|I>>>9),I=_+(E^w^v)+A[1]+2763975236&4294967295,_=E+(I<<4&4294967295|I>>>28),I=v+(_^E^w)+A[4]+1272893353&4294967295,v=_+(I<<11&4294967295|I>>>21),I=w+(v^_^E)+A[7]+4139469664&4294967295,w=v+(I<<16&4294967295|I>>>16),I=E+(w^v^_)+A[10]+3200236656&4294967295,E=w+(I<<23&4294967295|I>>>9),I=_+(E^w^v)+A[13]+681279174&4294967295,_=E+(I<<4&4294967295|I>>>28),I=v+(_^E^w)+A[0]+3936430074&4294967295,v=_+(I<<11&4294967295|I>>>21),I=w+(v^_^E)+A[3]+3572445317&4294967295,w=v+(I<<16&4294967295|I>>>16),I=E+(w^v^_)+A[6]+76029189&4294967295,E=w+(I<<23&4294967295|I>>>9),I=_+(E^w^v)+A[9]+3654602809&4294967295,_=E+(I<<4&4294967295|I>>>28),I=v+(_^E^w)+A[12]+3873151461&4294967295,v=_+(I<<11&4294967295|I>>>21),I=w+(v^_^E)+A[15]+530742520&4294967295,w=v+(I<<16&4294967295|I>>>16),I=E+(w^v^_)+A[2]+3299628645&4294967295,E=w+(I<<23&4294967295|I>>>9),I=_+(w^(E|~v))+A[0]+4096336452&4294967295,_=E+(I<<6&4294967295|I>>>26),I=v+(E^(_|~w))+A[7]+1126891415&4294967295,v=_+(I<<10&4294967295|I>>>22),I=w+(_^(v|~E))+A[14]+2878612391&4294967295,w=v+(I<<15&4294967295|I>>>17),I=E+(v^(w|~_))+A[5]+4237533241&4294967295,E=w+(I<<21&4294967295|I>>>11),I=_+(w^(E|~v))+A[12]+1700485571&4294967295,_=E+(I<<6&4294967295|I>>>26),I=v+(E^(_|~w))+A[3]+2399980690&4294967295,v=_+(I<<10&4294967295|I>>>22),I=w+(_^(v|~E))+A[10]+4293915773&4294967295,w=v+(I<<15&4294967295|I>>>17),I=E+(v^(w|~_))+A[1]+2240044497&4294967295,E=w+(I<<21&4294967295|I>>>11),I=_+(w^(E|~v))+A[8]+1873313359&4294967295,_=E+(I<<6&4294967295|I>>>26),I=v+(E^(_|~w))+A[15]+4264355552&4294967295,v=_+(I<<10&4294967295|I>>>22),I=w+(_^(v|~E))+A[6]+2734768916&4294967295,w=v+(I<<15&4294967295|I>>>17),I=E+(v^(w|~_))+A[13]+1309151649&4294967295,E=w+(I<<21&4294967295|I>>>11),I=_+(w^(E|~v))+A[4]+4149444226&4294967295,_=E+(I<<6&4294967295|I>>>26),I=v+(E^(_|~w))+A[11]+3174756917&4294967295,v=_+(I<<10&4294967295|I>>>22),I=w+(_^(v|~E))+A[2]+718787259&4294967295,w=v+(I<<15&4294967295|I>>>17),I=E+(v^(w|~_))+A[9]+3951481745&4294967295,T.g[0]=T.g[0]+_&4294967295,T.g[1]=T.g[1]+(w+(I<<21&4294967295|I>>>11))&4294967295,T.g[2]=T.g[2]+w&4294967295,T.g[3]=T.g[3]+v&4294967295}r.prototype.v=function(T,_){_===void 0&&(_=T.length);const E=_-this.blockSize,A=this.C;let w=this.h,v=0;for(;v<_;){if(w==0)for(;v<=E;)i(this,T,v),v+=this.blockSize;if(typeof T=="string"){for(;v<_;)if(A[w++]=T.charCodeAt(v++),w==this.blockSize){i(this,A),w=0;break}}else for(;v<_;)if(A[w++]=T[v++],w==this.blockSize){i(this,A),w=0;break}}this.h=w,this.o+=_},r.prototype.A=function(){var T=Array((this.h<56?this.blockSize:this.blockSize*2)-this.h);T[0]=128;for(var _=1;_<T.length-8;++_)T[_]=0;_=this.o*8;for(var E=T.length-8;E<T.length;++E)T[E]=_&255,_/=256;for(this.v(T),T=Array(16),_=0,E=0;E<4;++E)for(let A=0;A<32;A+=8)T[_++]=this.g[E]>>>A&255;return T};function s(T,_){var E=c;return Object.prototype.hasOwnProperty.call(E,T)?E[T]:E[T]=_(T)}function a(T,_){this.h=_;const E=[];let A=!0;for(let w=T.length-1;w>=0;w--){const v=T[w]|0;A&&v==_||(E[w]=v,A=!1)}this.g=E}var c={};function u(T){return-128<=T&&T<128?s(T,function(_){return new a([_|0],_<0?-1:0)}):new a([T|0],T<0?-1:0)}function h(T){if(isNaN(T)||!isFinite(T))return p;if(T<0)return b(h(-T));const _=[];let E=1;for(let A=0;T>=E;A++)_[A]=T/E|0,E*=4294967296;return new a(_,0)}function f(T,_){if(T.length==0)throw Error("number format error: empty string");if(_=_||10,_<2||36<_)throw Error("radix out of range: "+_);if(T.charAt(0)=="-")return b(f(T.substring(1),_));if(T.indexOf("-")>=0)throw Error('number format error: interior "-" character');const E=h(Math.pow(_,8));let A=p;for(let v=0;v<T.length;v+=8){var w=Math.min(8,T.length-v);const I=parseInt(T.substring(v,v+w),_);w<8?(w=h(Math.pow(_,w)),A=A.j(w).add(h(I))):(A=A.j(E),A=A.add(h(I)))}return A}var p=u(0),g=u(1),y=u(16777216);n=a.prototype,n.m=function(){if(P(this))return-b(this).m();let T=0,_=1;for(let E=0;E<this.g.length;E++){const A=this.i(E);T+=(A>=0?A:4294967296+A)*_,_*=4294967296}return T},n.toString=function(T){if(T=T||10,T<2||36<T)throw Error("radix out of range: "+T);if(R(this))return"0";if(P(this))return"-"+b(this).toString(T);const _=h(Math.pow(T,6));var E=this;let A="";for(;;){const w=V(E,_).g;E=O(E,w.j(_));let v=((E.g.length>0?E.g[0]:E.h)>>>0).toString(T);if(E=w,R(E))return v+A;for(;v.length<6;)v="0"+v;A=v+A}},n.i=function(T){return T<0?0:T<this.g.length?this.g[T]:this.h};function R(T){if(T.h!=0)return!1;for(let _=0;_<T.g.length;_++)if(T.g[_]!=0)return!1;return!0}function P(T){return T.h==-1}n.l=function(T){return T=O(this,T),P(T)?-1:R(T)?0:1};function b(T){const _=T.g.length,E=[];for(let A=0;A<_;A++)E[A]=~T.g[A];return new a(E,~T.h).add(g)}n.abs=function(){return P(this)?b(this):this},n.add=function(T){const _=Math.max(this.g.length,T.g.length),E=[];let A=0;for(let w=0;w<=_;w++){let v=A+(this.i(w)&65535)+(T.i(w)&65535),I=(v>>>16)+(this.i(w)>>>16)+(T.i(w)>>>16);A=I>>>16,v&=65535,I&=65535,E[w]=I<<16|v}return new a(E,E[E.length-1]&-2147483648?-1:0)};function O(T,_){return T.add(b(_))}n.j=function(T){if(R(this)||R(T))return p;if(P(this))return P(T)?b(this).j(b(T)):b(b(this).j(T));if(P(T))return b(this.j(b(T)));if(this.l(y)<0&&T.l(y)<0)return h(this.m()*T.m());const _=this.g.length+T.g.length,E=[];for(var A=0;A<2*_;A++)E[A]=0;for(A=0;A<this.g.length;A++)for(let w=0;w<T.g.length;w++){const v=this.i(A)>>>16,I=this.i(A)&65535,ge=T.i(w)>>>16,Ye=T.i(w)&65535;E[2*A+2*w]+=I*Ye,C(E,2*A+2*w),E[2*A+2*w+1]+=v*Ye,C(E,2*A+2*w+1),E[2*A+2*w+1]+=I*ge,C(E,2*A+2*w+1),E[2*A+2*w+2]+=v*ge,C(E,2*A+2*w+2)}for(T=0;T<_;T++)E[T]=E[2*T+1]<<16|E[2*T];for(T=_;T<2*_;T++)E[T]=0;return new a(E,0)};function C(T,_){for(;(T[_]&65535)!=T[_];)T[_+1]+=T[_]>>>16,T[_]&=65535,_++}function N(T,_){this.g=T,this.h=_}function V(T,_){if(R(_))throw Error("division by zero");if(R(T))return new N(p,p);if(P(T))return _=V(b(T),_),new N(b(_.g),b(_.h));if(P(_))return _=V(T,b(_)),new N(b(_.g),_.h);if(T.g.length>30){if(P(T)||P(_))throw Error("slowDivide_ only works with positive integers.");for(var E=g,A=_;A.l(T)<=0;)E=B(E),A=B(A);var w=F(E,1),v=F(A,1);for(A=F(A,2),E=F(E,2);!R(A);){var I=v.add(A);I.l(T)<=0&&(w=w.add(E),v=I),A=F(A,1),E=F(E,1)}return _=O(T,w.j(_)),new N(w,_)}for(w=p;T.l(_)>=0;){for(E=Math.max(1,Math.floor(T.m()/_.m())),A=Math.ceil(Math.log(E)/Math.LN2),A=A<=48?1:Math.pow(2,A-48),v=h(E),I=v.j(_);P(I)||I.l(T)>0;)E-=A,v=h(E),I=v.j(_);R(v)&&(v=g),w=w.add(v),T=O(T,I)}return new N(w,T)}n.B=function(T){return V(this,T).h},n.and=function(T){const _=Math.max(this.g.length,T.g.length),E=[];for(let A=0;A<_;A++)E[A]=this.i(A)&T.i(A);return new a(E,this.h&T.h)},n.or=function(T){const _=Math.max(this.g.length,T.g.length),E=[];for(let A=0;A<_;A++)E[A]=this.i(A)|T.i(A);return new a(E,this.h|T.h)},n.xor=function(T){const _=Math.max(this.g.length,T.g.length),E=[];for(let A=0;A<_;A++)E[A]=this.i(A)^T.i(A);return new a(E,this.h^T.h)};function B(T){const _=T.g.length+1,E=[];for(let A=0;A<_;A++)E[A]=T.i(A)<<1|T.i(A-1)>>>31;return new a(E,T.h)}function F(T,_){const E=_>>5;_%=32;const A=T.g.length-E,w=[];for(let v=0;v<A;v++)w[v]=_>0?T.i(v+E)>>>_|T.i(v+E+1)<<32-_:T.i(v+E);return new a(w,T.h)}r.prototype.digest=r.prototype.A,r.prototype.reset=r.prototype.u,r.prototype.update=r.prototype.v,Mf=r,a.prototype.add=a.prototype.add,a.prototype.multiply=a.prototype.j,a.prototype.modulo=a.prototype.B,a.prototype.compare=a.prototype.l,a.prototype.toNumber=a.prototype.m,a.prototype.toString=a.prototype.toString,a.prototype.getBits=a.prototype.i,a.fromNumber=h,a.fromString=f,Vt=a}).apply(typeof fh<"u"?fh:typeof self<"u"?self:typeof window<"u"?window:{});var bi=typeof globalThis<"u"?globalThis:typeof window<"u"?window:typeof global<"u"?global:typeof self<"u"?self:{};/** @license
Copyright The Closure Library Authors.
SPDX-License-Identifier: Apache-2.0
*/var Uf,pr,xf,Di,qo,Ff,Bf,jf;(function(){var n,e=Object.defineProperty;function t(o){o=[typeof globalThis=="object"&&globalThis,o,typeof window=="object"&&window,typeof self=="object"&&self,typeof bi=="object"&&bi];for(var l=0;l<o.length;++l){var d=o[l];if(d&&d.Math==Math)return d}throw Error("Cannot find global object")}var r=t(this);function i(o,l){if(l)e:{var d=r;o=o.split(".");for(var m=0;m<o.length-1;m++){var S=o[m];if(!(S in d))break e;d=d[S]}o=o[o.length-1],m=d[o],l=l(m),l!=m&&l!=null&&e(d,o,{configurable:!0,writable:!0,value:l})}}i("Symbol.dispose",function(o){return o||Symbol("Symbol.dispose")}),i("Array.prototype.values",function(o){return o||function(){return this[Symbol.iterator]()}}),i("Object.entries",function(o){return o||function(l){var d=[],m;for(m in l)Object.prototype.hasOwnProperty.call(l,m)&&d.push([m,l[m]]);return d}});/** @license

 Copyright The Closure Library Authors.
 SPDX-License-Identifier: Apache-2.0
*/var s=s||{},a=this||self;function c(o){var l=typeof o;return l=="object"&&o!=null||l=="function"}function u(o,l,d){return o.call.apply(o.bind,arguments)}function h(o,l,d){return h=u,h.apply(null,arguments)}function f(o,l){var d=Array.prototype.slice.call(arguments,1);return function(){var m=d.slice();return m.push.apply(m,arguments),o.apply(this,m)}}function p(o,l){function d(){}d.prototype=l.prototype,o.Z=l.prototype,o.prototype=new d,o.prototype.constructor=o,o.Ob=function(m,S,k){for(var M=Array(arguments.length-2),z=2;z<arguments.length;z++)M[z-2]=arguments[z];return l.prototype[S].apply(m,M)}}var g=typeof AsyncContext<"u"&&typeof AsyncContext.Snapshot=="function"?o=>o&&AsyncContext.Snapshot.wrap(o):o=>o;function y(o){const l=o.length;if(l>0){const d=Array(l);for(let m=0;m<l;m++)d[m]=o[m];return d}return[]}function R(o,l){for(let m=1;m<arguments.length;m++){const S=arguments[m];var d=typeof S;if(d=d!="object"?d:S?Array.isArray(S)?"array":d:"null",d=="array"||d=="object"&&typeof S.length=="number"){d=o.length||0;const k=S.length||0;o.length=d+k;for(let M=0;M<k;M++)o[d+M]=S[M]}else o.push(S)}}class P{constructor(l,d){this.i=l,this.j=d,this.h=0,this.g=null}get(){let l;return this.h>0?(this.h--,l=this.g,this.g=l.next,l.next=null):l=this.i(),l}}function b(o){a.setTimeout(()=>{throw o},0)}function O(){var o=T;let l=null;return o.g&&(l=o.g,o.g=o.g.next,o.g||(o.h=null),l.next=null),l}class C{constructor(){this.h=this.g=null}add(l,d){const m=N.get();m.set(l,d),this.h?this.h.next=m:this.g=m,this.h=m}}var N=new P(()=>new V,o=>o.reset());class V{constructor(){this.next=this.g=this.h=null}set(l,d){this.h=l,this.g=d,this.next=null}reset(){this.next=this.g=this.h=null}}let B,F=!1,T=new C,_=()=>{const o=Promise.resolve(void 0);B=()=>{o.then(E)}};function E(){for(var o;o=O();){try{o.h.call(o.g)}catch(d){b(d)}var l=N;l.j(o),l.h<100&&(l.h++,o.next=l.g,l.g=o)}F=!1}function A(){this.u=this.u,this.C=this.C}A.prototype.u=!1,A.prototype.dispose=function(){this.u||(this.u=!0,this.N())},A.prototype[Symbol.dispose]=function(){this.dispose()},A.prototype.N=function(){if(this.C)for(;this.C.length;)this.C.shift()()};function w(o,l){this.type=o,this.g=this.target=l,this.defaultPrevented=!1}w.prototype.h=function(){this.defaultPrevented=!0};var v=(function(){if(!a.addEventListener||!Object.defineProperty)return!1;var o=!1,l=Object.defineProperty({},"passive",{get:function(){o=!0}});try{const d=()=>{};a.addEventListener("test",d,l),a.removeEventListener("test",d,l)}catch{}return o})();function I(o){return/^[\s\xa0]*$/.test(o)}function ge(o,l){w.call(this,o?o.type:""),this.relatedTarget=this.g=this.target=null,this.button=this.screenY=this.screenX=this.clientY=this.clientX=0,this.key="",this.metaKey=this.shiftKey=this.altKey=this.ctrlKey=!1,this.state=null,this.pointerId=0,this.pointerType="",this.i=null,o&&this.init(o,l)}p(ge,w),ge.prototype.init=function(o,l){const d=this.type=o.type,m=o.changedTouches&&o.changedTouches.length?o.changedTouches[0]:null;this.target=o.target||o.srcElement,this.g=l,l=o.relatedTarget,l||(d=="mouseover"?l=o.fromElement:d=="mouseout"&&(l=o.toElement)),this.relatedTarget=l,m?(this.clientX=m.clientX!==void 0?m.clientX:m.pageX,this.clientY=m.clientY!==void 0?m.clientY:m.pageY,this.screenX=m.screenX||0,this.screenY=m.screenY||0):(this.clientX=o.clientX!==void 0?o.clientX:o.pageX,this.clientY=o.clientY!==void 0?o.clientY:o.pageY,this.screenX=o.screenX||0,this.screenY=o.screenY||0),this.button=o.button,this.key=o.key||"",this.ctrlKey=o.ctrlKey,this.altKey=o.altKey,this.shiftKey=o.shiftKey,this.metaKey=o.metaKey,this.pointerId=o.pointerId||0,this.pointerType=o.pointerType,this.state=o.state,this.i=o,o.defaultPrevented&&ge.Z.h.call(this)},ge.prototype.h=function(){ge.Z.h.call(this);const o=this.i;o.preventDefault?o.preventDefault():o.returnValue=!1};var Ye="closure_listenable_"+(Math.random()*1e6|0),Xr=0;function bm(o,l,d,m,S){this.listener=o,this.proxy=null,this.src=l,this.type=d,this.capture=!!m,this.ha=S,this.key=++Xr,this.da=this.fa=!1}function Zr(o){o.da=!0,o.listener=null,o.proxy=null,o.src=null,o.ha=null}function ei(o,l,d){for(const m in o)l.call(d,o[m],m,o)}function vm(o,l){for(const d in o)l.call(void 0,o[d],d,o)}function dc(o){const l={};for(const d in o)l[d]=o[d];return l}const fc="constructor hasOwnProperty isPrototypeOf propertyIsEnumerable toLocaleString toString valueOf".split(" ");function pc(o,l){let d,m;for(let S=1;S<arguments.length;S++){m=arguments[S];for(d in m)o[d]=m[d];for(let k=0;k<fc.length;k++)d=fc[k],Object.prototype.hasOwnProperty.call(m,d)&&(o[d]=m[d])}}function ti(o){this.src=o,this.g={},this.h=0}ti.prototype.add=function(o,l,d,m,S){const k=o.toString();o=this.g[k],o||(o=this.g[k]=[],this.h++);const M=xs(o,l,m,S);return M>-1?(l=o[M],d||(l.fa=!1)):(l=new bm(l,this.src,k,!!m,S),l.fa=d,o.push(l)),l};function Us(o,l){const d=l.type;if(d in o.g){var m=o.g[d],S=Array.prototype.indexOf.call(m,l,void 0),k;(k=S>=0)&&Array.prototype.splice.call(m,S,1),k&&(Zr(l),o.g[d].length==0&&(delete o.g[d],o.h--))}}function xs(o,l,d,m){for(let S=0;S<o.length;++S){const k=o[S];if(!k.da&&k.listener==l&&k.capture==!!d&&k.ha==m)return S}return-1}var Fs="closure_lm_"+(Math.random()*1e6|0),Bs={};function mc(o,l,d,m,S){if(Array.isArray(l)){for(let k=0;k<l.length;k++)mc(o,l[k],d,m,S);return null}return d=yc(d),o&&o[Ye]?o.J(l,d,c(m)?!!m.capture:!1,S):Sm(o,l,d,!1,m,S)}function Sm(o,l,d,m,S,k){if(!l)throw Error("Invalid event type");const M=c(S)?!!S.capture:!!S;let z=Gs(o);if(z||(o[Fs]=z=new ti(o)),d=z.add(l,d,m,M,k),d.proxy)return d;if(m=Rm(),d.proxy=m,m.src=o,m.listener=d,o.addEventListener)v||(S=M),S===void 0&&(S=!1),o.addEventListener(l.toString(),m,S);else if(o.attachEvent)o.attachEvent(_c(l.toString()),m);else if(o.addListener&&o.removeListener)o.addListener(m);else throw Error("addEventListener and attachEvent are unavailable.");return d}function Rm(){function o(d){return l.call(o.src,o.listener,d)}const l=Pm;return o}function gc(o,l,d,m,S){if(Array.isArray(l))for(var k=0;k<l.length;k++)gc(o,l[k],d,m,S);else m=c(m)?!!m.capture:!!m,d=yc(d),o&&o[Ye]?(o=o.i,k=String(l).toString(),k in o.g&&(l=o.g[k],d=xs(l,d,m,S),d>-1&&(Zr(l[d]),Array.prototype.splice.call(l,d,1),l.length==0&&(delete o.g[k],o.h--)))):o&&(o=Gs(o))&&(l=o.g[l.toString()],o=-1,l&&(o=xs(l,d,m,S)),(d=o>-1?l[o]:null)&&js(d))}function js(o){if(typeof o!="number"&&o&&!o.da){var l=o.src;if(l&&l[Ye])Us(l.i,o);else{var d=o.type,m=o.proxy;l.removeEventListener?l.removeEventListener(d,m,o.capture):l.detachEvent?l.detachEvent(_c(d),m):l.addListener&&l.removeListener&&l.removeListener(m),(d=Gs(l))?(Us(d,o),d.h==0&&(d.src=null,l[Fs]=null)):Zr(o)}}}function _c(o){return o in Bs?Bs[o]:Bs[o]="on"+o}function Pm(o,l){if(o.da)o=!0;else{l=new ge(l,this);const d=o.listener,m=o.ha||o.src;o.fa&&js(o),o=d.call(m,l)}return o}function Gs(o){return o=o[Fs],o instanceof ti?o:null}var qs="__closure_events_fn_"+(Math.random()*1e9>>>0);function yc(o){return typeof o=="function"?o:(o[qs]||(o[qs]=function(l){return o.handleEvent(l)}),o[qs])}function ve(){A.call(this),this.i=new ti(this),this.M=this,this.G=null}p(ve,A),ve.prototype[Ye]=!0,ve.prototype.removeEventListener=function(o,l,d,m){gc(this,o,l,d,m)};function Ce(o,l){var d,m=o.G;if(m)for(d=[];m;m=m.G)d.push(m);if(o=o.M,m=l.type||l,typeof l=="string")l=new w(l,o);else if(l instanceof w)l.target=l.target||o;else{var S=l;l=new w(m,o),pc(l,S)}S=!0;let k,M;if(d)for(M=d.length-1;M>=0;M--)k=l.g=d[M],S=ni(k,m,!0,l)&&S;if(k=l.g=o,S=ni(k,m,!0,l)&&S,S=ni(k,m,!1,l)&&S,d)for(M=0;M<d.length;M++)k=l.g=d[M],S=ni(k,m,!1,l)&&S}ve.prototype.N=function(){if(ve.Z.N.call(this),this.i){var o=this.i;for(const l in o.g){const d=o.g[l];for(let m=0;m<d.length;m++)Zr(d[m]);delete o.g[l],o.h--}}this.G=null},ve.prototype.J=function(o,l,d,m){return this.i.add(String(o),l,!1,d,m)},ve.prototype.K=function(o,l,d,m){return this.i.add(String(o),l,!0,d,m)};function ni(o,l,d,m){if(l=o.i.g[String(l)],!l)return!0;l=l.concat();let S=!0;for(let k=0;k<l.length;++k){const M=l[k];if(M&&!M.da&&M.capture==d){const z=M.listener,fe=M.ha||M.src;M.fa&&Us(o.i,M),S=z.call(fe,m)!==!1&&S}}return S&&!m.defaultPrevented}function Cm(o,l){if(typeof o!="function")if(o&&typeof o.handleEvent=="function")o=h(o.handleEvent,o);else throw Error("Invalid listener argument");return Number(l)>2147483647?-1:a.setTimeout(o,l||0)}function Ec(o){o.g=Cm(()=>{o.g=null,o.i&&(o.i=!1,Ec(o))},o.l);const l=o.h;o.h=null,o.m.apply(null,l)}class km extends A{constructor(l,d){super(),this.m=l,this.l=d,this.h=null,this.i=!1,this.g=null}j(l){this.h=arguments,this.g?this.i=!0:Ec(this)}N(){super.N(),this.g&&(a.clearTimeout(this.g),this.g=null,this.i=!1,this.h=null)}}function Qn(o){A.call(this),this.h=o,this.g={}}p(Qn,A);var Ic=[];function Tc(o){ei(o.g,function(l,d){this.g.hasOwnProperty(d)&&js(l)},o),o.g={}}Qn.prototype.N=function(){Qn.Z.N.call(this),Tc(this)},Qn.prototype.handleEvent=function(){throw Error("EventHandler.handleEvent not implemented")};var $s=a.JSON.stringify,Nm=a.JSON.parse,Om=class{stringify(o){return a.JSON.stringify(o,void 0)}parse(o){return a.JSON.parse(o,void 0)}};function wc(){}function Ac(){}var Jn={OPEN:"a",hb:"b",ERROR:"c",tb:"d"};function Hs(){w.call(this,"d")}p(Hs,w);function zs(){w.call(this,"c")}p(zs,w);var zt={},bc=null;function ri(){return bc=bc||new ve}zt.Ia="serverreachability";function vc(o){w.call(this,zt.Ia,o)}p(vc,w);function Xn(o){const l=ri();Ce(l,new vc(l))}zt.STAT_EVENT="statevent";function Sc(o,l){w.call(this,zt.STAT_EVENT,o),this.stat=l}p(Sc,w);function ke(o){const l=ri();Ce(l,new Sc(l,o))}zt.Ja="timingevent";function Rc(o,l){w.call(this,zt.Ja,o),this.size=l}p(Rc,w);function Zn(o,l){if(typeof o!="function")throw Error("Fn must not be null and must be a function");return a.setTimeout(function(){o()},l)}function er(){this.g=!0}er.prototype.ua=function(){this.g=!1};function Dm(o,l,d,m,S,k){o.info(function(){if(o.g)if(k){var M="",z=k.split("&");for(let ee=0;ee<z.length;ee++){var fe=z[ee].split("=");if(fe.length>1){const _e=fe[0];fe=fe[1];const Je=_e.split("_");M=Je.length>=2&&Je[1]=="type"?M+(_e+"="+fe+"&"):M+(_e+"=redacted&")}}}else M=null;else M=k;return"XMLHTTP REQ ("+m+") [attempt "+S+"]: "+l+`
`+d+`
`+M})}function Lm(o,l,d,m,S,k,M){o.info(function(){return"XMLHTTP RESP ("+m+") [ attempt "+S+"]: "+l+`
`+d+`
`+k+" "+M})}function pn(o,l,d,m){o.info(function(){return"XMLHTTP TEXT ("+l+"): "+Mm(o,d)+(m?" "+m:"")})}function Vm(o,l){o.info(function(){return"TIMEOUT: "+l})}er.prototype.info=function(){};function Mm(o,l){if(!o.g)return l;if(!l)return null;try{const k=JSON.parse(l);if(k){for(o=0;o<k.length;o++)if(Array.isArray(k[o])){var d=k[o];if(!(d.length<2)){var m=d[1];if(Array.isArray(m)&&!(m.length<1)){var S=m[0];if(S!="noop"&&S!="stop"&&S!="close")for(let M=1;M<m.length;M++)m[M]=""}}}}return $s(k)}catch{return l}}var ii={NO_ERROR:0,cb:1,qb:2,pb:3,kb:4,ob:5,rb:6,Ga:7,TIMEOUT:8,ub:9},Pc={ib:"complete",Fb:"success",ERROR:"error",Ga:"abort",xb:"ready",yb:"readystatechange",TIMEOUT:"timeout",sb:"incrementaldata",wb:"progress",lb:"downloadprogress",Nb:"uploadprogress"},Cc;function Ws(){}p(Ws,wc),Ws.prototype.g=function(){return new XMLHttpRequest},Cc=new Ws;function tr(o){return encodeURIComponent(String(o))}function Um(o){var l=1;o=o.split(":");const d=[];for(;l>0&&o.length;)d.push(o.shift()),l--;return o.length&&d.push(o.join(":")),d}function Et(o,l,d,m){this.j=o,this.i=l,this.l=d,this.S=m||1,this.V=new Qn(this),this.H=45e3,this.J=null,this.o=!1,this.u=this.B=this.A=this.M=this.F=this.T=this.D=null,this.G=[],this.g=null,this.C=0,this.m=this.v=null,this.X=-1,this.K=!1,this.P=0,this.O=null,this.W=this.L=this.U=this.R=!1,this.h=new kc}function kc(){this.i=null,this.g="",this.h=!1}var Nc={},Ks={};function Ys(o,l,d){o.M=1,o.A=oi(Qe(l)),o.u=d,o.R=!0,Oc(o,null)}function Oc(o,l){o.F=Date.now(),si(o),o.B=Qe(o.A);var d=o.B,m=o.S;Array.isArray(m)||(m=[String(m)]),Hc(d.i,"t",m),o.C=0,d=o.j.L,o.h=new kc,o.g=ll(o.j,d?l:null,!o.u),o.P>0&&(o.O=new km(h(o.Y,o,o.g),o.P)),l=o.V,d=o.g,m=o.ba;var S="readystatechange";Array.isArray(S)||(S&&(Ic[0]=S.toString()),S=Ic);for(let k=0;k<S.length;k++){const M=mc(d,S[k],m||l.handleEvent,!1,l.h||l);if(!M)break;l.g[M.key]=M}l=o.J?dc(o.J):{},o.u?(o.v||(o.v="POST"),l["Content-Type"]="application/x-www-form-urlencoded",o.g.ea(o.B,o.v,o.u,l)):(o.v="GET",o.g.ea(o.B,o.v,null,l)),Xn(),Dm(o.i,o.v,o.B,o.l,o.S,o.u)}Et.prototype.ba=function(o){o=o.target;const l=this.O;l&&wt(o)==3?l.j():this.Y(o)},Et.prototype.Y=function(o){try{if(o==this.g)e:{const z=wt(this.g),fe=this.g.ya(),ee=this.g.ca();if(!(z<3)&&(z!=3||this.g&&(this.h.h||this.g.la()||Xc(this.g)))){this.K||z!=4||fe==7||(fe==8||ee<=0?Xn(3):Xn(2)),Qs(this);var l=this.g.ca();this.X=l;var d=xm(this);if(this.o=l==200,Lm(this.i,this.v,this.B,this.l,this.S,z,l),this.o){if(this.U&&!this.L){t:{if(this.g){var m,S=this.g;if((m=S.g?S.g.getResponseHeader("X-HTTP-Initial-Response"):null)&&!I(m)){var k=m;break t}}k=null}if(o=k)pn(this.i,this.l,o,"Initial handshake response via X-HTTP-Initial-Response"),this.L=!0,Js(this,o);else{this.o=!1,this.m=3,ke(12),Wt(this),nr(this);break e}}if(this.R){o=!0;let _e;for(;!this.K&&this.C<d.length;)if(_e=Fm(this,d),_e==Ks){z==4&&(this.m=4,ke(14),o=!1),pn(this.i,this.l,null,"[Incomplete Response]");break}else if(_e==Nc){this.m=4,ke(15),pn(this.i,this.l,d,"[Invalid Chunk]"),o=!1;break}else pn(this.i,this.l,_e,null),Js(this,_e);if(Dc(this)&&this.C!=0&&(this.h.g=this.h.g.slice(this.C),this.C=0),z!=4||d.length!=0||this.h.h||(this.m=1,ke(16),o=!1),this.o=this.o&&o,!o)pn(this.i,this.l,d,"[Invalid Chunked Response]"),Wt(this),nr(this);else if(d.length>0&&!this.W){this.W=!0;var M=this.j;M.g==this&&M.aa&&!M.P&&(M.j.info("Great, no buffering proxy detected. Bytes received: "+d.length),so(M),M.P=!0,ke(11))}}else pn(this.i,this.l,d,null),Js(this,d);z==4&&Wt(this),this.o&&!this.K&&(z==4?sl(this.j,this):(this.o=!1,si(this)))}else Zm(this.g),l==400&&d.indexOf("Unknown SID")>0?(this.m=3,ke(12)):(this.m=0,ke(13)),Wt(this),nr(this)}}}catch{}finally{}};function xm(o){if(!Dc(o))return o.g.la();const l=Xc(o.g);if(l==="")return"";let d="";const m=l.length,S=wt(o.g)==4;if(!o.h.i){if(typeof TextDecoder>"u")return Wt(o),nr(o),"";o.h.i=new a.TextDecoder}for(let k=0;k<m;k++)o.h.h=!0,d+=o.h.i.decode(l[k],{stream:!(S&&k==m-1)});return l.length=0,o.h.g+=d,o.C=0,o.h.g}function Dc(o){return o.g?o.v=="GET"&&o.M!=2&&o.j.Aa:!1}function Fm(o,l){var d=o.C,m=l.indexOf(`
`,d);return m==-1?Ks:(d=Number(l.substring(d,m)),isNaN(d)?Nc:(m+=1,m+d>l.length?Ks:(l=l.slice(m,m+d),o.C=m+d,l)))}Et.prototype.cancel=function(){this.K=!0,Wt(this)};function si(o){o.T=Date.now()+o.H,Lc(o,o.H)}function Lc(o,l){if(o.D!=null)throw Error("WatchDog timer not null");o.D=Zn(h(o.aa,o),l)}function Qs(o){o.D&&(a.clearTimeout(o.D),o.D=null)}Et.prototype.aa=function(){this.D=null;const o=Date.now();o-this.T>=0?(Vm(this.i,this.B),this.M!=2&&(Xn(),ke(17)),Wt(this),this.m=2,nr(this)):Lc(this,this.T-o)};function nr(o){o.j.I==0||o.K||sl(o.j,o)}function Wt(o){Qs(o);var l=o.O;l&&typeof l.dispose=="function"&&l.dispose(),o.O=null,Tc(o.V),o.g&&(l=o.g,o.g=null,l.abort(),l.dispose())}function Js(o,l){try{var d=o.j;if(d.I!=0&&(d.g==o||Xs(d.h,o))){if(!o.L&&Xs(d.h,o)&&d.I==3){try{var m=d.Ba.g.parse(l)}catch{m=null}if(Array.isArray(m)&&m.length==3){var S=m;if(S[0]==0){e:if(!d.v){if(d.g)if(d.g.F+3e3<o.F)hi(d),li(d);else break e;io(d),ke(18)}}else d.xa=S[1],0<d.xa-d.K&&S[2]<37500&&d.F&&d.A==0&&!d.C&&(d.C=Zn(h(d.Va,d),6e3));Uc(d.h)<=1&&d.ta&&(d.ta=void 0)}else Yt(d,11)}else if((o.L||d.g==o)&&hi(d),!I(l))for(S=d.Ba.g.parse(l),l=0;l<S.length;l++){let ee=S[l];const _e=ee[0];if(!(_e<=d.K))if(d.K=_e,ee=ee[1],d.I==2)if(ee[0]=="c"){d.M=ee[1],d.ba=ee[2];const Je=ee[3];Je!=null&&(d.ka=Je,d.j.info("VER="+d.ka));const Qt=ee[4];Qt!=null&&(d.za=Qt,d.j.info("SVER="+d.za));const At=ee[5];At!=null&&typeof At=="number"&&At>0&&(m=1.5*At,d.O=m,d.j.info("backChannelRequestTimeoutMs_="+m)),m=d;const bt=o.g;if(bt){const fi=bt.g?bt.g.getResponseHeader("X-Client-Wire-Protocol"):null;if(fi){var k=m.h;k.g||fi.indexOf("spdy")==-1&&fi.indexOf("quic")==-1&&fi.indexOf("h2")==-1||(k.j=k.l,k.g=new Set,k.h&&(Zs(k,k.h),k.h=null))}if(m.G){const oo=bt.g?bt.g.getResponseHeader("X-HTTP-Session-Id"):null;oo&&(m.wa=oo,te(m.J,m.G,oo))}}d.I=3,d.l&&d.l.ra(),d.aa&&(d.T=Date.now()-o.F,d.j.info("Handshake RTT: "+d.T+"ms")),m=d;var M=o;if(m.na=cl(m,m.L?m.ba:null,m.W),M.L){xc(m.h,M);var z=M,fe=m.O;fe&&(z.H=fe),z.D&&(Qs(z),si(z)),m.g=M}else rl(m);d.i.length>0&&ui(d)}else ee[0]!="stop"&&ee[0]!="close"||Yt(d,7);else d.I==3&&(ee[0]=="stop"||ee[0]=="close"?ee[0]=="stop"?Yt(d,7):ro(d):ee[0]!="noop"&&d.l&&d.l.qa(ee),d.A=0)}}Xn(4)}catch{}}var Bm=class{constructor(o,l){this.g=o,this.map=l}};function Vc(o){this.l=o||10,a.PerformanceNavigationTiming?(o=a.performance.getEntriesByType("navigation"),o=o.length>0&&(o[0].nextHopProtocol=="hq"||o[0].nextHopProtocol=="h2")):o=!!(a.chrome&&a.chrome.loadTimes&&a.chrome.loadTimes()&&a.chrome.loadTimes().wasFetchedViaSpdy),this.j=o?this.l:1,this.g=null,this.j>1&&(this.g=new Set),this.h=null,this.i=[]}function Mc(o){return o.h?!0:o.g?o.g.size>=o.j:!1}function Uc(o){return o.h?1:o.g?o.g.size:0}function Xs(o,l){return o.h?o.h==l:o.g?o.g.has(l):!1}function Zs(o,l){o.g?o.g.add(l):o.h=l}function xc(o,l){o.h&&o.h==l?o.h=null:o.g&&o.g.has(l)&&o.g.delete(l)}Vc.prototype.cancel=function(){if(this.i=Fc(this),this.h)this.h.cancel(),this.h=null;else if(this.g&&this.g.size!==0){for(const o of this.g.values())o.cancel();this.g.clear()}};function Fc(o){if(o.h!=null)return o.i.concat(o.h.G);if(o.g!=null&&o.g.size!==0){let l=o.i;for(const d of o.g.values())l=l.concat(d.G);return l}return y(o.i)}var Bc=RegExp("^(?:([^:/?#.]+):)?(?://(?:([^\\\\/?#]*)@)?([^\\\\/?#]*?)(?::([0-9]+))?(?=[\\\\/?#]|$))?([^?#]+)?(?:\\?([^#]*))?(?:#([\\s\\S]*))?$");function jm(o,l){if(o){o=o.split("&");for(let d=0;d<o.length;d++){const m=o[d].indexOf("=");let S,k=null;m>=0?(S=o[d].substring(0,m),k=o[d].substring(m+1)):S=o[d],l(S,k?decodeURIComponent(k.replace(/\+/g," ")):"")}}}function It(o){this.g=this.o=this.j="",this.u=null,this.m=this.h="",this.l=!1;let l;o instanceof It?(this.l=o.l,rr(this,o.j),this.o=o.o,this.g=o.g,ir(this,o.u),this.h=o.h,eo(this,zc(o.i)),this.m=o.m):o&&(l=String(o).match(Bc))?(this.l=!1,rr(this,l[1]||"",!0),this.o=sr(l[2]||""),this.g=sr(l[3]||"",!0),ir(this,l[4]),this.h=sr(l[5]||"",!0),eo(this,l[6]||"",!0),this.m=sr(l[7]||"")):(this.l=!1,this.i=new ar(null,this.l))}It.prototype.toString=function(){const o=[];var l=this.j;l&&o.push(or(l,jc,!0),":");var d=this.g;return(d||l=="file")&&(o.push("//"),(l=this.o)&&o.push(or(l,jc,!0),"@"),o.push(tr(d).replace(/%25([0-9a-fA-F]{2})/g,"%$1")),d=this.u,d!=null&&o.push(":",String(d))),(d=this.h)&&(this.g&&d.charAt(0)!="/"&&o.push("/"),o.push(or(d,d.charAt(0)=="/"?$m:qm,!0))),(d=this.i.toString())&&o.push("?",d),(d=this.m)&&o.push("#",or(d,zm)),o.join("")},It.prototype.resolve=function(o){const l=Qe(this);let d=!!o.j;d?rr(l,o.j):d=!!o.o,d?l.o=o.o:d=!!o.g,d?l.g=o.g:d=o.u!=null;var m=o.h;if(d)ir(l,o.u);else if(d=!!o.h){if(m.charAt(0)!="/")if(this.g&&!this.h)m="/"+m;else{var S=l.h.lastIndexOf("/");S!=-1&&(m=l.h.slice(0,S+1)+m)}if(S=m,S==".."||S==".")m="";else if(S.indexOf("./")!=-1||S.indexOf("/.")!=-1){m=S.lastIndexOf("/",0)==0,S=S.split("/");const k=[];for(let M=0;M<S.length;){const z=S[M++];z=="."?m&&M==S.length&&k.push(""):z==".."?((k.length>1||k.length==1&&k[0]!="")&&k.pop(),m&&M==S.length&&k.push("")):(k.push(z),m=!0)}m=k.join("/")}else m=S}return d?l.h=m:d=o.i.toString()!=="",d?eo(l,zc(o.i)):d=!!o.m,d&&(l.m=o.m),l};function Qe(o){return new It(o)}function rr(o,l,d){o.j=d?sr(l,!0):l,o.j&&(o.j=o.j.replace(/:$/,""))}function ir(o,l){if(l){if(l=Number(l),isNaN(l)||l<0)throw Error("Bad port number "+l);o.u=l}else o.u=null}function eo(o,l,d){l instanceof ar?(o.i=l,Wm(o.i,o.l)):(d||(l=or(l,Hm)),o.i=new ar(l,o.l))}function te(o,l,d){o.i.set(l,d)}function oi(o){return te(o,"zx",Math.floor(Math.random()*2147483648).toString(36)+Math.abs(Math.floor(Math.random()*2147483648)^Date.now()).toString(36)),o}function sr(o,l){return o?l?decodeURI(o.replace(/%25/g,"%2525")):decodeURIComponent(o):""}function or(o,l,d){return typeof o=="string"?(o=encodeURI(o).replace(l,Gm),d&&(o=o.replace(/%25([0-9a-fA-F]{2})/g,"%$1")),o):null}function Gm(o){return o=o.charCodeAt(0),"%"+(o>>4&15).toString(16)+(o&15).toString(16)}var jc=/[#\/\?@]/g,qm=/[#\?:]/g,$m=/[#\?]/g,Hm=/[#\?@]/g,zm=/#/g;function ar(o,l){this.h=this.g=null,this.i=o||null,this.j=!!l}function Kt(o){o.g||(o.g=new Map,o.h=0,o.i&&jm(o.i,function(l,d){o.add(decodeURIComponent(l.replace(/\+/g," ")),d)}))}n=ar.prototype,n.add=function(o,l){Kt(this),this.i=null,o=mn(this,o);let d=this.g.get(o);return d||this.g.set(o,d=[]),d.push(l),this.h+=1,this};function Gc(o,l){Kt(o),l=mn(o,l),o.g.has(l)&&(o.i=null,o.h-=o.g.get(l).length,o.g.delete(l))}function qc(o,l){return Kt(o),l=mn(o,l),o.g.has(l)}n.forEach=function(o,l){Kt(this),this.g.forEach(function(d,m){d.forEach(function(S){o.call(l,S,m,this)},this)},this)};function $c(o,l){Kt(o);let d=[];if(typeof l=="string")qc(o,l)&&(d=d.concat(o.g.get(mn(o,l))));else for(o=Array.from(o.g.values()),l=0;l<o.length;l++)d=d.concat(o[l]);return d}n.set=function(o,l){return Kt(this),this.i=null,o=mn(this,o),qc(this,o)&&(this.h-=this.g.get(o).length),this.g.set(o,[l]),this.h+=1,this},n.get=function(o,l){return o?(o=$c(this,o),o.length>0?String(o[0]):l):l};function Hc(o,l,d){Gc(o,l),d.length>0&&(o.i=null,o.g.set(mn(o,l),y(d)),o.h+=d.length)}n.toString=function(){if(this.i)return this.i;if(!this.g)return"";const o=[],l=Array.from(this.g.keys());for(let m=0;m<l.length;m++){var d=l[m];const S=tr(d);d=$c(this,d);for(let k=0;k<d.length;k++){let M=S;d[k]!==""&&(M+="="+tr(d[k])),o.push(M)}}return this.i=o.join("&")};function zc(o){const l=new ar;return l.i=o.i,o.g&&(l.g=new Map(o.g),l.h=o.h),l}function mn(o,l){return l=String(l),o.j&&(l=l.toLowerCase()),l}function Wm(o,l){l&&!o.j&&(Kt(o),o.i=null,o.g.forEach(function(d,m){const S=m.toLowerCase();m!=S&&(Gc(this,m),Hc(this,S,d))},o)),o.j=l}function Km(o,l){const d=new er;if(a.Image){const m=new Image;m.onload=f(Tt,d,"TestLoadImage: loaded",!0,l,m),m.onerror=f(Tt,d,"TestLoadImage: error",!1,l,m),m.onabort=f(Tt,d,"TestLoadImage: abort",!1,l,m),m.ontimeout=f(Tt,d,"TestLoadImage: timeout",!1,l,m),a.setTimeout(function(){m.ontimeout&&m.ontimeout()},1e4),m.src=o}else l(!1)}function Ym(o,l){const d=new er,m=new AbortController,S=setTimeout(()=>{m.abort(),Tt(d,"TestPingServer: timeout",!1,l)},1e4);fetch(o,{signal:m.signal}).then(k=>{clearTimeout(S),k.ok?Tt(d,"TestPingServer: ok",!0,l):Tt(d,"TestPingServer: server error",!1,l)}).catch(()=>{clearTimeout(S),Tt(d,"TestPingServer: error",!1,l)})}function Tt(o,l,d,m,S){try{S&&(S.onload=null,S.onerror=null,S.onabort=null,S.ontimeout=null),m(d)}catch{}}function Qm(){this.g=new Om}function to(o){this.i=o.Sb||null,this.h=o.ab||!1}p(to,wc),to.prototype.g=function(){return new ai(this.i,this.h)};function ai(o,l){ve.call(this),this.H=o,this.o=l,this.m=void 0,this.status=this.readyState=0,this.responseType=this.responseText=this.response=this.statusText="",this.onreadystatechange=null,this.A=new Headers,this.h=null,this.F="GET",this.D="",this.g=!1,this.B=this.j=this.l=null,this.v=new AbortController}p(ai,ve),n=ai.prototype,n.open=function(o,l){if(this.readyState!=0)throw this.abort(),Error("Error reopening a connection");this.F=o,this.D=l,this.readyState=1,lr(this)},n.send=function(o){if(this.readyState!=1)throw this.abort(),Error("need to call open() first. ");if(this.v.signal.aborted)throw this.abort(),Error("Request was aborted.");this.g=!0;const l={headers:this.A,method:this.F,credentials:this.m,cache:void 0,signal:this.v.signal};o&&(l.body=o),(this.H||a).fetch(new Request(this.D,l)).then(this.Pa.bind(this),this.ga.bind(this))},n.abort=function(){this.response=this.responseText="",this.A=new Headers,this.status=0,this.v.abort(),this.j&&this.j.cancel("Request was aborted.").catch(()=>{}),this.readyState>=1&&this.g&&this.readyState!=4&&(this.g=!1,cr(this)),this.readyState=0},n.Pa=function(o){if(this.g&&(this.l=o,this.h||(this.status=this.l.status,this.statusText=this.l.statusText,this.h=o.headers,this.readyState=2,lr(this)),this.g&&(this.readyState=3,lr(this),this.g)))if(this.responseType==="arraybuffer")o.arrayBuffer().then(this.Na.bind(this),this.ga.bind(this));else if(typeof a.ReadableStream<"u"&&"body"in o){if(this.j=o.body.getReader(),this.o){if(this.responseType)throw Error('responseType must be empty for "streamBinaryChunks" mode responses.');this.response=[]}else this.response=this.responseText="",this.B=new TextDecoder;Wc(this)}else o.text().then(this.Oa.bind(this),this.ga.bind(this))};function Wc(o){o.j.read().then(o.Ma.bind(o)).catch(o.ga.bind(o))}n.Ma=function(o){if(this.g){if(this.o&&o.value)this.response.push(o.value);else if(!this.o){var l=o.value?o.value:new Uint8Array(0);(l=this.B.decode(l,{stream:!o.done}))&&(this.response=this.responseText+=l)}o.done?cr(this):lr(this),this.readyState==3&&Wc(this)}},n.Oa=function(o){this.g&&(this.response=this.responseText=o,cr(this))},n.Na=function(o){this.g&&(this.response=o,cr(this))},n.ga=function(){this.g&&cr(this)};function cr(o){o.readyState=4,o.l=null,o.j=null,o.B=null,lr(o)}n.setRequestHeader=function(o,l){this.A.append(o,l)},n.getResponseHeader=function(o){return this.h&&this.h.get(o.toLowerCase())||""},n.getAllResponseHeaders=function(){if(!this.h)return"";const o=[],l=this.h.entries();for(var d=l.next();!d.done;)d=d.value,o.push(d[0]+": "+d[1]),d=l.next();return o.join(`\r
`)};function lr(o){o.onreadystatechange&&o.onreadystatechange.call(o)}Object.defineProperty(ai.prototype,"withCredentials",{get:function(){return this.m==="include"},set:function(o){this.m=o?"include":"same-origin"}});function Kc(o){let l="";return ei(o,function(d,m){l+=m,l+=":",l+=d,l+=`\r
`}),l}function no(o,l,d){e:{for(m in d){var m=!1;break e}m=!0}m||(d=Kc(d),typeof o=="string"?d!=null&&tr(d):te(o,l,d))}function oe(o){ve.call(this),this.headers=new Map,this.L=o||null,this.h=!1,this.g=null,this.D="",this.o=0,this.l="",this.j=this.B=this.v=this.A=!1,this.m=null,this.F="",this.H=!1}p(oe,ve);var Jm=/^https?$/i,Xm=["POST","PUT"];n=oe.prototype,n.Fa=function(o){this.H=o},n.ea=function(o,l,d,m){if(this.g)throw Error("[goog.net.XhrIo] Object is active with another request="+this.D+"; newUri="+o);l=l?l.toUpperCase():"GET",this.D=o,this.l="",this.o=0,this.A=!1,this.h=!0,this.g=this.L?this.L.g():Cc.g(),this.g.onreadystatechange=g(h(this.Ca,this));try{this.B=!0,this.g.open(l,String(o),!0),this.B=!1}catch(k){Yc(this,k);return}if(o=d||"",d=new Map(this.headers),m)if(Object.getPrototypeOf(m)===Object.prototype)for(var S in m)d.set(S,m[S]);else if(typeof m.keys=="function"&&typeof m.get=="function")for(const k of m.keys())d.set(k,m.get(k));else throw Error("Unknown input type for opt_headers: "+String(m));m=Array.from(d.keys()).find(k=>k.toLowerCase()=="content-type"),S=a.FormData&&o instanceof a.FormData,!(Array.prototype.indexOf.call(Xm,l,void 0)>=0)||m||S||d.set("Content-Type","application/x-www-form-urlencoded;charset=utf-8");for(const[k,M]of d)this.g.setRequestHeader(k,M);this.F&&(this.g.responseType=this.F),"withCredentials"in this.g&&this.g.withCredentials!==this.H&&(this.g.withCredentials=this.H);try{this.m&&(clearTimeout(this.m),this.m=null),this.v=!0,this.g.send(o),this.v=!1}catch(k){Yc(this,k)}};function Yc(o,l){o.h=!1,o.g&&(o.j=!0,o.g.abort(),o.j=!1),o.l=l,o.o=5,Qc(o),ci(o)}function Qc(o){o.A||(o.A=!0,Ce(o,"complete"),Ce(o,"error"))}n.abort=function(o){this.g&&this.h&&(this.h=!1,this.j=!0,this.g.abort(),this.j=!1,this.o=o||7,Ce(this,"complete"),Ce(this,"abort"),ci(this))},n.N=function(){this.g&&(this.h&&(this.h=!1,this.j=!0,this.g.abort(),this.j=!1),ci(this,!0)),oe.Z.N.call(this)},n.Ca=function(){this.u||(this.B||this.v||this.j?Jc(this):this.Xa())},n.Xa=function(){Jc(this)};function Jc(o){if(o.h&&typeof s<"u"){if(o.v&&wt(o)==4)setTimeout(o.Ca.bind(o),0);else if(Ce(o,"readystatechange"),wt(o)==4){o.h=!1;try{const k=o.ca();e:switch(k){case 200:case 201:case 202:case 204:case 206:case 304:case 1223:var l=!0;break e;default:l=!1}var d;if(!(d=l)){var m;if(m=k===0){let M=String(o.D).match(Bc)[1]||null;!M&&a.self&&a.self.location&&(M=a.self.location.protocol.slice(0,-1)),m=!Jm.test(M?M.toLowerCase():"")}d=m}if(d)Ce(o,"complete"),Ce(o,"success");else{o.o=6;try{var S=wt(o)>2?o.g.statusText:""}catch{S=""}o.l=S+" ["+o.ca()+"]",Qc(o)}}finally{ci(o)}}}}function ci(o,l){if(o.g){o.m&&(clearTimeout(o.m),o.m=null);const d=o.g;o.g=null,l||Ce(o,"ready");try{d.onreadystatechange=null}catch{}}}n.isActive=function(){return!!this.g};function wt(o){return o.g?o.g.readyState:0}n.ca=function(){try{return wt(this)>2?this.g.status:-1}catch{return-1}},n.la=function(){try{return this.g?this.g.responseText:""}catch{return""}},n.La=function(o){if(this.g){var l=this.g.responseText;return o&&l.indexOf(o)==0&&(l=l.substring(o.length)),Nm(l)}};function Xc(o){try{if(!o.g)return null;if("response"in o.g)return o.g.response;switch(o.F){case"":case"text":return o.g.responseText;case"arraybuffer":if("mozResponseArrayBuffer"in o.g)return o.g.mozResponseArrayBuffer}return null}catch{return null}}function Zm(o){const l={};o=(o.g&&wt(o)>=2&&o.g.getAllResponseHeaders()||"").split(`\r
`);for(let m=0;m<o.length;m++){if(I(o[m]))continue;var d=Um(o[m]);const S=d[0];if(d=d[1],typeof d!="string")continue;d=d.trim();const k=l[S]||[];l[S]=k,k.push(d)}vm(l,function(m){return m.join(", ")})}n.ya=function(){return this.o},n.Ha=function(){return typeof this.l=="string"?this.l:String(this.l)};function ur(o,l,d){return d&&d.internalChannelParams&&d.internalChannelParams[o]||l}function Zc(o){this.za=0,this.i=[],this.j=new er,this.ba=this.na=this.J=this.W=this.g=this.wa=this.G=this.H=this.u=this.U=this.o=null,this.Ya=this.V=0,this.Sa=ur("failFast",!1,o),this.F=this.C=this.v=this.m=this.l=null,this.X=!0,this.xa=this.K=-1,this.Y=this.A=this.D=0,this.Qa=ur("baseRetryDelayMs",5e3,o),this.Za=ur("retryDelaySeedMs",1e4,o),this.Ta=ur("forwardChannelMaxRetries",2,o),this.va=ur("forwardChannelRequestTimeoutMs",2e4,o),this.ma=o&&o.xmlHttpFactory||void 0,this.Ua=o&&o.Rb||void 0,this.Aa=o&&o.useFetchStreams||!1,this.O=void 0,this.L=o&&o.supportsCrossDomainXhr||!1,this.M="",this.h=new Vc(o&&o.concurrentRequestLimit),this.Ba=new Qm,this.S=o&&o.fastHandshake||!1,this.R=o&&o.encodeInitMessageHeaders||!1,this.S&&this.R&&(this.R=!1),this.Ra=o&&o.Pb||!1,o&&o.ua&&this.j.ua(),o&&o.forceLongPolling&&(this.X=!1),this.aa=!this.S&&this.X&&o&&o.detectBufferingProxy||!1,this.ia=void 0,o&&o.longPollingTimeout&&o.longPollingTimeout>0&&(this.ia=o.longPollingTimeout),this.ta=void 0,this.T=0,this.P=!1,this.ja=this.B=null}n=Zc.prototype,n.ka=8,n.I=1,n.connect=function(o,l,d,m){ke(0),this.W=o,this.H=l||{},d&&m!==void 0&&(this.H.OSID=d,this.H.OAID=m),this.F=this.X,this.J=cl(this,null,this.W),ui(this)};function ro(o){if(el(o),o.I==3){var l=o.V++,d=Qe(o.J);if(te(d,"SID",o.M),te(d,"RID",l),te(d,"TYPE","terminate"),hr(o,d),l=new Et(o,o.j,l),l.M=2,l.A=oi(Qe(d)),d=!1,a.navigator&&a.navigator.sendBeacon)try{d=a.navigator.sendBeacon(l.A.toString(),"")}catch{}!d&&a.Image&&(new Image().src=l.A,d=!0),d||(l.g=ll(l.j,null),l.g.ea(l.A)),l.F=Date.now(),si(l)}al(o)}function li(o){o.g&&(so(o),o.g.cancel(),o.g=null)}function el(o){li(o),o.v&&(a.clearTimeout(o.v),o.v=null),hi(o),o.h.cancel(),o.m&&(typeof o.m=="number"&&a.clearTimeout(o.m),o.m=null)}function ui(o){if(!Mc(o.h)&&!o.m){o.m=!0;var l=o.Ea;B||_(),F||(B(),F=!0),T.add(l,o),o.D=0}}function eg(o,l){return Uc(o.h)>=o.h.j-(o.m?1:0)?!1:o.m?(o.i=l.G.concat(o.i),!0):o.I==1||o.I==2||o.D>=(o.Sa?0:o.Ta)?!1:(o.m=Zn(h(o.Ea,o,l),ol(o,o.D)),o.D++,!0)}n.Ea=function(o){if(this.m)if(this.m=null,this.I==1){if(!o){this.V=Math.floor(Math.random()*1e5),o=this.V++;const S=new Et(this,this.j,o);let k=this.o;if(this.U&&(k?(k=dc(k),pc(k,this.U)):k=this.U),this.u!==null||this.R||(S.J=k,k=null),this.S)e:{for(var l=0,d=0;d<this.i.length;d++){t:{var m=this.i[d];if("__data__"in m.map&&(m=m.map.__data__,typeof m=="string")){m=m.length;break t}m=void 0}if(m===void 0)break;if(l+=m,l>4096){l=d;break e}if(l===4096||d===this.i.length-1){l=d+1;break e}}l=1e3}else l=1e3;l=nl(this,S,l),d=Qe(this.J),te(d,"RID",o),te(d,"CVER",22),this.G&&te(d,"X-HTTP-Session-Id",this.G),hr(this,d),k&&(this.R?l="headers="+tr(Kc(k))+"&"+l:this.u&&no(d,this.u,k)),Zs(this.h,S),this.Ra&&te(d,"TYPE","init"),this.S?(te(d,"$req",l),te(d,"SID","null"),S.U=!0,Ys(S,d,null)):Ys(S,d,l),this.I=2}}else this.I==3&&(o?tl(this,o):this.i.length==0||Mc(this.h)||tl(this))};function tl(o,l){var d;l?d=l.l:d=o.V++;const m=Qe(o.J);te(m,"SID",o.M),te(m,"RID",d),te(m,"AID",o.K),hr(o,m),o.u&&o.o&&no(m,o.u,o.o),d=new Et(o,o.j,d,o.D+1),o.u===null&&(d.J=o.o),l&&(o.i=l.G.concat(o.i)),l=nl(o,d,1e3),d.H=Math.round(o.va*.5)+Math.round(o.va*.5*Math.random()),Zs(o.h,d),Ys(d,m,l)}function hr(o,l){o.H&&ei(o.H,function(d,m){te(l,m,d)}),o.l&&ei({},function(d,m){te(l,m,d)})}function nl(o,l,d){d=Math.min(o.i.length,d);const m=o.l?h(o.l.Ka,o.l,o):null;e:{var S=o.i;let z=-1;for(;;){const fe=["count="+d];z==-1?d>0?(z=S[0].g,fe.push("ofs="+z)):z=0:fe.push("ofs="+z);let ee=!0;for(let _e=0;_e<d;_e++){var k=S[_e].g;const Je=S[_e].map;if(k-=z,k<0)z=Math.max(0,S[_e].g-100),ee=!1;else try{k="req"+k+"_"||"";try{var M=Je instanceof Map?Je:Object.entries(Je);for(const[Qt,At]of M){let bt=At;c(At)&&(bt=$s(At)),fe.push(k+Qt+"="+encodeURIComponent(bt))}}catch(Qt){throw fe.push(k+"type="+encodeURIComponent("_badmap")),Qt}}catch{m&&m(Je)}}if(ee){M=fe.join("&");break e}}M=void 0}return o=o.i.splice(0,d),l.G=o,M}function rl(o){if(!o.g&&!o.v){o.Y=1;var l=o.Da;B||_(),F||(B(),F=!0),T.add(l,o),o.A=0}}function io(o){return o.g||o.v||o.A>=3?!1:(o.Y++,o.v=Zn(h(o.Da,o),ol(o,o.A)),o.A++,!0)}n.Da=function(){if(this.v=null,il(this),this.aa&&!(this.P||this.g==null||this.T<=0)){var o=4*this.T;this.j.info("BP detection timer enabled: "+o),this.B=Zn(h(this.Wa,this),o)}},n.Wa=function(){this.B&&(this.B=null,this.j.info("BP detection timeout reached."),this.j.info("Buffering proxy detected and switch to long-polling!"),this.F=!1,this.P=!0,ke(10),li(this),il(this))};function so(o){o.B!=null&&(a.clearTimeout(o.B),o.B=null)}function il(o){o.g=new Et(o,o.j,"rpc",o.Y),o.u===null&&(o.g.J=o.o),o.g.P=0;var l=Qe(o.na);te(l,"RID","rpc"),te(l,"SID",o.M),te(l,"AID",o.K),te(l,"CI",o.F?"0":"1"),!o.F&&o.ia&&te(l,"TO",o.ia),te(l,"TYPE","xmlhttp"),hr(o,l),o.u&&o.o&&no(l,o.u,o.o),o.O&&(o.g.H=o.O);var d=o.g;o=o.ba,d.M=1,d.A=oi(Qe(l)),d.u=null,d.R=!0,Oc(d,o)}n.Va=function(){this.C!=null&&(this.C=null,li(this),io(this),ke(19))};function hi(o){o.C!=null&&(a.clearTimeout(o.C),o.C=null)}function sl(o,l){var d=null;if(o.g==l){hi(o),so(o),o.g=null;var m=2}else if(Xs(o.h,l))d=l.G,xc(o.h,l),m=1;else return;if(o.I!=0){if(l.o)if(m==1){d=l.u?l.u.length:0,l=Date.now()-l.F;var S=o.D;m=ri(),Ce(m,new Rc(m,d)),ui(o)}else rl(o);else if(S=l.m,S==3||S==0&&l.X>0||!(m==1&&eg(o,l)||m==2&&io(o)))switch(d&&d.length>0&&(l=o.h,l.i=l.i.concat(d)),S){case 1:Yt(o,5);break;case 4:Yt(o,10);break;case 3:Yt(o,6);break;default:Yt(o,2)}}}function ol(o,l){let d=o.Qa+Math.floor(Math.random()*o.Za);return o.isActive()||(d*=2),d*l}function Yt(o,l){if(o.j.info("Error code "+l),l==2){var d=h(o.bb,o),m=o.Ua;const S=!m;m=new It(m||"//www.google.com/images/cleardot.gif"),a.location&&a.location.protocol=="http"||rr(m,"https"),oi(m),S?Km(m.toString(),d):Ym(m.toString(),d)}else ke(2);o.I=0,o.l&&o.l.pa(l),al(o),el(o)}n.bb=function(o){o?(this.j.info("Successfully pinged google.com"),ke(2)):(this.j.info("Failed to ping google.com"),ke(1))};function al(o){if(o.I=0,o.ja=[],o.l){const l=Fc(o.h);(l.length!=0||o.i.length!=0)&&(R(o.ja,l),R(o.ja,o.i),o.h.i.length=0,y(o.i),o.i.length=0),o.l.oa()}}function cl(o,l,d){var m=d instanceof It?Qe(d):new It(d);if(m.g!="")l&&(m.g=l+"."+m.g),ir(m,m.u);else{var S=a.location;m=S.protocol,l=l?l+"."+S.hostname:S.hostname,S=+S.port;const k=new It(null);m&&rr(k,m),l&&(k.g=l),S&&ir(k,S),d&&(k.h=d),m=k}return d=o.G,l=o.wa,d&&l&&te(m,d,l),te(m,"VER",o.ka),hr(o,m),m}function ll(o,l,d){if(l&&!o.L)throw Error("Can't create secondary domain capable XhrIo object.");return l=o.Aa&&!o.ma?new oe(new to({ab:d})):new oe(o.ma),l.Fa(o.L),l}n.isActive=function(){return!!this.l&&this.l.isActive(this)};function ul(){}n=ul.prototype,n.ra=function(){},n.qa=function(){},n.pa=function(){},n.oa=function(){},n.isActive=function(){return!0},n.Ka=function(){};function di(){}di.prototype.g=function(o,l){return new Me(o,l)};function Me(o,l){ve.call(this),this.g=new Zc(l),this.l=o,this.h=l&&l.messageUrlParams||null,o=l&&l.messageHeaders||null,l&&l.clientProtocolHeaderRequired&&(o?o["X-Client-Protocol"]="webchannel":o={"X-Client-Protocol":"webchannel"}),this.g.o=o,o=l&&l.initMessageHeaders||null,l&&l.messageContentType&&(o?o["X-WebChannel-Content-Type"]=l.messageContentType:o={"X-WebChannel-Content-Type":l.messageContentType}),l&&l.sa&&(o?o["X-WebChannel-Client-Profile"]=l.sa:o={"X-WebChannel-Client-Profile":l.sa}),this.g.U=o,(o=l&&l.Qb)&&!I(o)&&(this.g.u=o),this.A=l&&l.supportsCrossDomainXhr||!1,this.v=l&&l.sendRawJson||!1,(l=l&&l.httpSessionIdParam)&&!I(l)&&(this.g.G=l,o=this.h,o!==null&&l in o&&(o=this.h,l in o&&delete o[l])),this.j=new gn(this)}p(Me,ve),Me.prototype.m=function(){this.g.l=this.j,this.A&&(this.g.L=!0),this.g.connect(this.l,this.h||void 0)},Me.prototype.close=function(){ro(this.g)},Me.prototype.o=function(o){var l=this.g;if(typeof o=="string"){var d={};d.__data__=o,o=d}else this.v&&(d={},d.__data__=$s(o),o=d);l.i.push(new Bm(l.Ya++,o)),l.I==3&&ui(l)},Me.prototype.N=function(){this.g.l=null,delete this.j,ro(this.g),delete this.g,Me.Z.N.call(this)};function hl(o){Hs.call(this),o.__headers__&&(this.headers=o.__headers__,this.statusCode=o.__status__,delete o.__headers__,delete o.__status__);var l=o.__sm__;if(l){e:{for(const d in l){o=d;break e}o=void 0}(this.i=o)&&(o=this.i,l=l!==null&&o in l?l[o]:void 0),this.data=l}else this.data=o}p(hl,Hs);function dl(){zs.call(this),this.status=1}p(dl,zs);function gn(o){this.g=o}p(gn,ul),gn.prototype.ra=function(){Ce(this.g,"a")},gn.prototype.qa=function(o){Ce(this.g,new hl(o))},gn.prototype.pa=function(o){Ce(this.g,new dl)},gn.prototype.oa=function(){Ce(this.g,"b")},di.prototype.createWebChannel=di.prototype.g,Me.prototype.send=Me.prototype.o,Me.prototype.open=Me.prototype.m,Me.prototype.close=Me.prototype.close,jf=function(){return new di},Bf=function(){return ri()},Ff=zt,qo={jb:0,mb:1,nb:2,Hb:3,Mb:4,Jb:5,Kb:6,Ib:7,Gb:8,Lb:9,PROXY:10,NOPROXY:11,Eb:12,Ab:13,Bb:14,zb:15,Cb:16,Db:17,fb:18,eb:19,gb:20},ii.NO_ERROR=0,ii.TIMEOUT=8,ii.HTTP_ERROR=6,Di=ii,Pc.COMPLETE="complete",xf=Pc,Ac.EventType=Jn,Jn.OPEN="a",Jn.CLOSE="b",Jn.ERROR="c",Jn.MESSAGE="d",ve.prototype.listen=ve.prototype.J,pr=Ac,oe.prototype.listenOnce=oe.prototype.K,oe.prototype.getLastError=oe.prototype.Ha,oe.prototype.getLastErrorCode=oe.prototype.ya,oe.prototype.getStatus=oe.prototype.ca,oe.prototype.getResponseJson=oe.prototype.La,oe.prototype.getResponseText=oe.prototype.la,oe.prototype.send=oe.prototype.ea,oe.prototype.setWithCredentials=oe.prototype.Fa,Uf=oe}).apply(typeof bi<"u"?bi:typeof self<"u"?self:typeof window<"u"?window:{});const ph="@firebase/firestore",mh="4.9.3";/**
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
 */class Re{constructor(e){this.uid=e}isAuthenticated(){return this.uid!=null}toKey(){return this.isAuthenticated()?"uid:"+this.uid:"anonymous-user"}isEqual(e){return e.uid===this.uid}}Re.UNAUTHENTICATED=new Re(null),Re.GOOGLE_CREDENTIALS=new Re("google-credentials-uid"),Re.FIRST_PARTY=new Re("first-party-uid"),Re.MOCK_USER=new Re("mock-user");/**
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
 */let Hn="12.7.0";/**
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
 */const ln=new _a("@firebase/firestore");function Tn(){return ln.logLevel}function x(n,...e){if(ln.logLevel<=W.DEBUG){const t=e.map(ka);ln.debug(`Firestore (${Hn}): ${n}`,...t)}}function gt(n,...e){if(ln.logLevel<=W.ERROR){const t=e.map(ka);ln.error(`Firestore (${Hn}): ${n}`,...t)}}function Mn(n,...e){if(ln.logLevel<=W.WARN){const t=e.map(ka);ln.warn(`Firestore (${Hn}): ${n}`,...t)}}function ka(n){if(typeof n=="string")return n;try{/**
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
 */function G(n,e,t){let r="Unexpected state";typeof e=="string"?r=e:t=e,Gf(n,r,t)}function Gf(n,e,t){let r=`FIRESTORE (${Hn}) INTERNAL ASSERTION FAILED: ${e} (ID: ${n.toString(16)})`;if(t!==void 0)try{r+=" CONTEXT: "+JSON.stringify(t)}catch{r+=" CONTEXT: "+t}throw gt(r),new Error(r)}function X(n,e,t,r){let i="Unexpected state";typeof t=="string"?i=t:r=t,n||Gf(e,i,r)}function H(n,e){return n}/**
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
 */const D={OK:"ok",CANCELLED:"cancelled",UNKNOWN:"unknown",INVALID_ARGUMENT:"invalid-argument",DEADLINE_EXCEEDED:"deadline-exceeded",NOT_FOUND:"not-found",ALREADY_EXISTS:"already-exists",PERMISSION_DENIED:"permission-denied",UNAUTHENTICATED:"unauthenticated",RESOURCE_EXHAUSTED:"resource-exhausted",FAILED_PRECONDITION:"failed-precondition",ABORTED:"aborted",OUT_OF_RANGE:"out-of-range",UNIMPLEMENTED:"unimplemented",INTERNAL:"internal",UNAVAILABLE:"unavailable",DATA_LOSS:"data-loss"};class U extends yt{constructor(e,t){super(e,t),this.code=e,this.message=t,this.toString=()=>`${this.name}: [code=${this.code}]: ${this.message}`}}/**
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
 */class ft{constructor(){this.promise=new Promise(((e,t)=>{this.resolve=e,this.reject=t}))}}/**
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
 */class qf{constructor(e,t){this.user=t,this.type="OAuth",this.headers=new Map,this.headers.set("Authorization",`Bearer ${e}`)}}class UT{getToken(){return Promise.resolve(null)}invalidateToken(){}start(e,t){e.enqueueRetryable((()=>t(Re.UNAUTHENTICATED)))}shutdown(){}}class xT{constructor(e){this.token=e,this.changeListener=null}getToken(){return Promise.resolve(this.token)}invalidateToken(){}start(e,t){this.changeListener=t,e.enqueueRetryable((()=>t(this.token.user)))}shutdown(){this.changeListener=null}}class FT{constructor(e){this.t=e,this.currentUser=Re.UNAUTHENTICATED,this.i=0,this.forceRefresh=!1,this.auth=null}start(e,t){X(this.o===void 0,42304);let r=this.i;const i=u=>this.i!==r?(r=this.i,t(u)):Promise.resolve();let s=new ft;this.o=()=>{this.i++,this.currentUser=this.u(),s.resolve(),s=new ft,e.enqueueRetryable((()=>i(this.currentUser)))};const a=()=>{const u=s;e.enqueueRetryable((async()=>{await u.promise,await i(this.currentUser)}))},c=u=>{x("FirebaseAuthCredentialsProvider","Auth detected"),this.auth=u,this.o&&(this.auth.addAuthTokenListener(this.o),a())};this.t.onInit((u=>c(u))),setTimeout((()=>{if(!this.auth){const u=this.t.getImmediate({optional:!0});u?c(u):(x("FirebaseAuthCredentialsProvider","Auth not yet detected"),s.resolve(),s=new ft)}}),0),a()}getToken(){const e=this.i,t=this.forceRefresh;return this.forceRefresh=!1,this.auth?this.auth.getToken(t).then((r=>this.i!==e?(x("FirebaseAuthCredentialsProvider","getToken aborted due to token change."),this.getToken()):r?(X(typeof r.accessToken=="string",31837,{l:r}),new qf(r.accessToken,this.currentUser)):null)):Promise.resolve(null)}invalidateToken(){this.forceRefresh=!0}shutdown(){this.auth&&this.o&&this.auth.removeAuthTokenListener(this.o),this.o=void 0}u(){const e=this.auth&&this.auth.getUid();return X(e===null||typeof e=="string",2055,{h:e}),new Re(e)}}class BT{constructor(e,t,r){this.P=e,this.T=t,this.I=r,this.type="FirstParty",this.user=Re.FIRST_PARTY,this.A=new Map}R(){return this.I?this.I():null}get headers(){this.A.set("X-Goog-AuthUser",this.P);const e=this.R();return e&&this.A.set("Authorization",e),this.T&&this.A.set("X-Goog-Iam-Authorization-Token",this.T),this.A}}class jT{constructor(e,t,r){this.P=e,this.T=t,this.I=r}getToken(){return Promise.resolve(new BT(this.P,this.T,this.I))}start(e,t){e.enqueueRetryable((()=>t(Re.FIRST_PARTY)))}shutdown(){}invalidateToken(){}}class gh{constructor(e){this.value=e,this.type="AppCheck",this.headers=new Map,e&&e.length>0&&this.headers.set("x-firebase-appcheck",this.value)}}class GT{constructor(e,t){this.V=t,this.forceRefresh=!1,this.appCheck=null,this.m=null,this.p=null,Ge(e)&&e.settings.appCheckToken&&(this.p=e.settings.appCheckToken)}start(e,t){X(this.o===void 0,3512);const r=s=>{s.error!=null&&x("FirebaseAppCheckTokenProvider",`Error getting App Check token; using placeholder token instead. Error: ${s.error.message}`);const a=s.token!==this.m;return this.m=s.token,x("FirebaseAppCheckTokenProvider",`Received ${a?"new":"existing"} token.`),a?t(s.token):Promise.resolve()};this.o=s=>{e.enqueueRetryable((()=>r(s)))};const i=s=>{x("FirebaseAppCheckTokenProvider","AppCheck detected"),this.appCheck=s,this.o&&this.appCheck.addTokenListener(this.o)};this.V.onInit((s=>i(s))),setTimeout((()=>{if(!this.appCheck){const s=this.V.getImmediate({optional:!0});s?i(s):x("FirebaseAppCheckTokenProvider","AppCheck not yet detected")}}),0)}getToken(){if(this.p)return Promise.resolve(new gh(this.p));const e=this.forceRefresh;return this.forceRefresh=!1,this.appCheck?this.appCheck.getToken(e).then((t=>t?(X(typeof t.token=="string",44558,{tokenResult:t}),this.m=t.token,new gh(t.token)):null)):Promise.resolve(null)}invalidateToken(){this.forceRefresh=!0}shutdown(){this.appCheck&&this.o&&this.appCheck.removeTokenListener(this.o),this.o=void 0}}/**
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
 */function qT(n){const e=typeof self<"u"&&(self.crypto||self.msCrypto),t=new Uint8Array(n);if(e&&typeof e.getRandomValues=="function")e.getRandomValues(t);else for(let r=0;r<n;r++)t[r]=Math.floor(256*Math.random());return t}/**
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
 */class Na{static newId(){const e="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789",t=62*Math.floor(4.129032258064516);let r="";for(;r.length<20;){const i=qT(40);for(let s=0;s<i.length;++s)r.length<20&&i[s]<t&&(r+=e.charAt(i[s]%62))}return r}}function K(n,e){return n<e?-1:n>e?1:0}function $o(n,e){const t=Math.min(n.length,e.length);for(let r=0;r<t;r++){const i=n.charAt(r),s=e.charAt(r);if(i!==s)return Eo(i)===Eo(s)?K(i,s):Eo(i)?1:-1}return K(n.length,e.length)}const $T=55296,HT=57343;function Eo(n){const e=n.charCodeAt(0);return e>=$T&&e<=HT}function Un(n,e,t){return n.length===e.length&&n.every(((r,i)=>t(r,e[i])))}/**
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
 */const _h="__name__";class Xe{constructor(e,t,r){t===void 0?t=0:t>e.length&&G(637,{offset:t,range:e.length}),r===void 0?r=e.length-t:r>e.length-t&&G(1746,{length:r,range:e.length-t}),this.segments=e,this.offset=t,this.len=r}get length(){return this.len}isEqual(e){return Xe.comparator(this,e)===0}child(e){const t=this.segments.slice(this.offset,this.limit());return e instanceof Xe?e.forEach((r=>{t.push(r)})):t.push(e),this.construct(t)}limit(){return this.offset+this.length}popFirst(e){return e=e===void 0?1:e,this.construct(this.segments,this.offset+e,this.length-e)}popLast(){return this.construct(this.segments,this.offset,this.length-1)}firstSegment(){return this.segments[this.offset]}lastSegment(){return this.get(this.length-1)}get(e){return this.segments[this.offset+e]}isEmpty(){return this.length===0}isPrefixOf(e){if(e.length<this.length)return!1;for(let t=0;t<this.length;t++)if(this.get(t)!==e.get(t))return!1;return!0}isImmediateParentOf(e){if(this.length+1!==e.length)return!1;for(let t=0;t<this.length;t++)if(this.get(t)!==e.get(t))return!1;return!0}forEach(e){for(let t=this.offset,r=this.limit();t<r;t++)e(this.segments[t])}toArray(){return this.segments.slice(this.offset,this.limit())}static comparator(e,t){const r=Math.min(e.length,t.length);for(let i=0;i<r;i++){const s=Xe.compareSegments(e.get(i),t.get(i));if(s!==0)return s}return K(e.length,t.length)}static compareSegments(e,t){const r=Xe.isNumericId(e),i=Xe.isNumericId(t);return r&&!i?-1:!r&&i?1:r&&i?Xe.extractNumericId(e).compare(Xe.extractNumericId(t)):$o(e,t)}static isNumericId(e){return e.startsWith("__id")&&e.endsWith("__")}static extractNumericId(e){return Vt.fromString(e.substring(4,e.length-2))}}class Z extends Xe{construct(e,t,r){return new Z(e,t,r)}canonicalString(){return this.toArray().join("/")}toString(){return this.canonicalString()}toUriEncodedString(){return this.toArray().map(encodeURIComponent).join("/")}static fromString(...e){const t=[];for(const r of e){if(r.indexOf("//")>=0)throw new U(D.INVALID_ARGUMENT,`Invalid segment (${r}). Paths must not contain // in them.`);t.push(...r.split("/").filter((i=>i.length>0)))}return new Z(t)}static emptyPath(){return new Z([])}}const zT=/^[_a-zA-Z][_a-zA-Z0-9]*$/;class we extends Xe{construct(e,t,r){return new we(e,t,r)}static isValidIdentifier(e){return zT.test(e)}canonicalString(){return this.toArray().map((e=>(e=e.replace(/\\/g,"\\\\").replace(/`/g,"\\`"),we.isValidIdentifier(e)||(e="`"+e+"`"),e))).join(".")}toString(){return this.canonicalString()}isKeyField(){return this.length===1&&this.get(0)===_h}static keyField(){return new we([_h])}static fromServerFormat(e){const t=[];let r="",i=0;const s=()=>{if(r.length===0)throw new U(D.INVALID_ARGUMENT,`Invalid field path (${e}). Paths must not be empty, begin with '.', end with '.', or contain '..'`);t.push(r),r=""};let a=!1;for(;i<e.length;){const c=e[i];if(c==="\\"){if(i+1===e.length)throw new U(D.INVALID_ARGUMENT,"Path has trailing escape character: "+e);const u=e[i+1];if(u!=="\\"&&u!=="."&&u!=="`")throw new U(D.INVALID_ARGUMENT,"Path has invalid escape sequence: "+e);r+=u,i+=2}else c==="`"?(a=!a,i++):c!=="."||a?(r+=c,i++):(s(),i++)}if(s(),a)throw new U(D.INVALID_ARGUMENT,"Unterminated ` in path: "+e);return new we(t)}static emptyPath(){return new we([])}}/**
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
 */function $f(n,e,t){if(!t)throw new U(D.INVALID_ARGUMENT,`Function ${n}() cannot be called with an empty ${e}.`)}function WT(n,e,t,r){if(e===!0&&r===!0)throw new U(D.INVALID_ARGUMENT,`${n} and ${t} cannot be used together.`)}function yh(n){if(!j.isDocumentKey(n))throw new U(D.INVALID_ARGUMENT,`Invalid document reference. Document references must have an even number of segments, but ${n} has ${n.length}.`)}function Eh(n){if(j.isDocumentKey(n))throw new U(D.INVALID_ARGUMENT,`Invalid collection reference. Collection references must have an odd number of segments, but ${n} has ${n.length}.`)}function Hf(n){return typeof n=="object"&&n!==null&&(Object.getPrototypeOf(n)===Object.prototype||Object.getPrototypeOf(n)===null)}function Ts(n){if(n===void 0)return"undefined";if(n===null)return"null";if(typeof n=="string")return n.length>20&&(n=`${n.substring(0,20)}...`),JSON.stringify(n);if(typeof n=="number"||typeof n=="boolean")return""+n;if(typeof n=="object"){if(n instanceof Array)return"an array";{const e=(function(r){return r.constructor?r.constructor.name:null})(n);return e?`a custom ${e} object`:"an object"}}return typeof n=="function"?"a function":G(12329,{type:typeof n})}function We(n,e){if("_delegate"in n&&(n=n._delegate),!(n instanceof e)){if(e.name===n.constructor.name)throw new U(D.INVALID_ARGUMENT,"Type does not match the expected instance. Did you pass a reference from a different Firestore SDK?");{const t=Ts(n);throw new U(D.INVALID_ARGUMENT,`Expected type '${e.name}', but it was: ${t}`)}}return n}/**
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
 */function he(n,e){const t={typeString:n};return e&&(t.value=e),t}function qr(n,e){if(!Hf(n))throw new U(D.INVALID_ARGUMENT,"JSON must be an object");let t;for(const r in e)if(e[r]){const i=e[r].typeString,s="value"in e[r]?{value:e[r].value}:void 0;if(!(r in n)){t=`JSON missing required field: '${r}'`;break}const a=n[r];if(i&&typeof a!==i){t=`JSON field '${r}' must be a ${i}.`;break}if(s!==void 0&&a!==s.value){t=`Expected '${r}' field to equal '${s.value}'`;break}}if(t)throw new U(D.INVALID_ARGUMENT,t);return!0}/**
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
 */const Ih=-62135596800,Th=1e6;class ne{static now(){return ne.fromMillis(Date.now())}static fromDate(e){return ne.fromMillis(e.getTime())}static fromMillis(e){const t=Math.floor(e/1e3),r=Math.floor((e-1e3*t)*Th);return new ne(t,r)}constructor(e,t){if(this.seconds=e,this.nanoseconds=t,t<0)throw new U(D.INVALID_ARGUMENT,"Timestamp nanoseconds out of range: "+t);if(t>=1e9)throw new U(D.INVALID_ARGUMENT,"Timestamp nanoseconds out of range: "+t);if(e<Ih)throw new U(D.INVALID_ARGUMENT,"Timestamp seconds out of range: "+e);if(e>=253402300800)throw new U(D.INVALID_ARGUMENT,"Timestamp seconds out of range: "+e)}toDate(){return new Date(this.toMillis())}toMillis(){return 1e3*this.seconds+this.nanoseconds/Th}_compareTo(e){return this.seconds===e.seconds?K(this.nanoseconds,e.nanoseconds):K(this.seconds,e.seconds)}isEqual(e){return e.seconds===this.seconds&&e.nanoseconds===this.nanoseconds}toString(){return"Timestamp(seconds="+this.seconds+", nanoseconds="+this.nanoseconds+")"}toJSON(){return{type:ne._jsonSchemaVersion,seconds:this.seconds,nanoseconds:this.nanoseconds}}static fromJSON(e){if(qr(e,ne._jsonSchema))return new ne(e.seconds,e.nanoseconds)}valueOf(){const e=this.seconds-Ih;return String(e).padStart(12,"0")+"."+String(this.nanoseconds).padStart(9,"0")}}ne._jsonSchemaVersion="firestore/timestamp/1.0",ne._jsonSchema={type:he("string",ne._jsonSchemaVersion),seconds:he("number"),nanoseconds:he("number")};/**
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
 */const Nr=-1;function KT(n,e){const t=n.toTimestamp().seconds,r=n.toTimestamp().nanoseconds+1,i=q.fromTimestamp(r===1e9?new ne(t+1,0):new ne(t,r));return new xt(i,j.empty(),e)}function YT(n){return new xt(n.readTime,n.key,Nr)}class xt{constructor(e,t,r){this.readTime=e,this.documentKey=t,this.largestBatchId=r}static min(){return new xt(q.min(),j.empty(),Nr)}static max(){return new xt(q.max(),j.empty(),Nr)}}function QT(n,e){let t=n.readTime.compareTo(e.readTime);return t!==0?t:(t=j.comparator(n.documentKey,e.documentKey),t!==0?t:K(n.largestBatchId,e.largestBatchId))}/**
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
 */const JT="The current tab is not in the required state to perform this operation. It might be necessary to refresh the browser tab.";class XT{constructor(){this.onCommittedListeners=[]}addOnCommittedListener(e){this.onCommittedListeners.push(e)}raiseOnCommittedEvent(){this.onCommittedListeners.forEach((e=>e()))}}/**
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
 */async function zn(n){if(n.code!==D.FAILED_PRECONDITION||n.message!==JT)throw n;x("LocalStore","Unexpectedly lost primary lease")}/**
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
 */class L{constructor(e){this.nextCallback=null,this.catchCallback=null,this.result=void 0,this.error=void 0,this.isDone=!1,this.callbackAttached=!1,e((t=>{this.isDone=!0,this.result=t,this.nextCallback&&this.nextCallback(t)}),(t=>{this.isDone=!0,this.error=t,this.catchCallback&&this.catchCallback(t)}))}catch(e){return this.next(void 0,e)}next(e,t){return this.callbackAttached&&G(59440),this.callbackAttached=!0,this.isDone?this.error?this.wrapFailure(t,this.error):this.wrapSuccess(e,this.result):new L(((r,i)=>{this.nextCallback=s=>{this.wrapSuccess(e,s).next(r,i)},this.catchCallback=s=>{this.wrapFailure(t,s).next(r,i)}}))}toPromise(){return new Promise(((e,t)=>{this.next(e,t)}))}wrapUserFunction(e){try{const t=e();return t instanceof L?t:L.resolve(t)}catch(t){return L.reject(t)}}wrapSuccess(e,t){return e?this.wrapUserFunction((()=>e(t))):L.resolve(t)}wrapFailure(e,t){return e?this.wrapUserFunction((()=>e(t))):L.reject(t)}static resolve(e){return new L(((t,r)=>{t(e)}))}static reject(e){return new L(((t,r)=>{r(e)}))}static waitFor(e){return new L(((t,r)=>{let i=0,s=0,a=!1;e.forEach((c=>{++i,c.next((()=>{++s,a&&s===i&&t()}),(u=>r(u)))})),a=!0,s===i&&t()}))}static or(e){let t=L.resolve(!1);for(const r of e)t=t.next((i=>i?L.resolve(i):r()));return t}static forEach(e,t){const r=[];return e.forEach(((i,s)=>{r.push(t.call(this,i,s))})),this.waitFor(r)}static mapArray(e,t){return new L(((r,i)=>{const s=e.length,a=new Array(s);let c=0;for(let u=0;u<s;u++){const h=u;t(e[h]).next((f=>{a[h]=f,++c,c===s&&r(a)}),(f=>i(f)))}}))}static doWhile(e,t){return new L(((r,i)=>{const s=()=>{e()===!0?t().next((()=>{s()}),i):r()};s()}))}}function ZT(n){const e=n.match(/Android ([\d.]+)/i),t=e?e[1].split(".").slice(0,2).join("."):"-1";return Number(t)}function Wn(n){return n.name==="IndexedDbTransactionError"}/**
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
 */class ws{constructor(e,t){this.previousValue=e,t&&(t.sequenceNumberHandler=r=>this.ae(r),this.ue=r=>t.writeSequenceNumber(r))}ae(e){return this.previousValue=Math.max(e,this.previousValue),this.previousValue}next(){const e=++this.previousValue;return this.ue&&this.ue(e),e}}ws.ce=-1;/**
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
 */const Oa=-1;function $r(n){return n==null}function es(n){return n===0&&1/n==-1/0}function ew(n){return typeof n=="number"&&Number.isInteger(n)&&!es(n)&&n<=Number.MAX_SAFE_INTEGER&&n>=Number.MIN_SAFE_INTEGER}/**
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
 */const zf="";function tw(n){let e="";for(let t=0;t<n.length;t++)e.length>0&&(e=wh(e)),e=nw(n.get(t),e);return wh(e)}function nw(n,e){let t=e;const r=n.length;for(let i=0;i<r;i++){const s=n.charAt(i);switch(s){case"\0":t+="";break;case zf:t+="";break;default:t+=s}}return t}function wh(n){return n+zf+""}/**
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
 */function Ah(n){let e=0;for(const t in n)Object.prototype.hasOwnProperty.call(n,t)&&e++;return e}function $t(n,e){for(const t in n)Object.prototype.hasOwnProperty.call(n,t)&&e(t,n[t])}function Wf(n){for(const e in n)if(Object.prototype.hasOwnProperty.call(n,e))return!1;return!0}/**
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
 */class se{constructor(e,t){this.comparator=e,this.root=t||Te.EMPTY}insert(e,t){return new se(this.comparator,this.root.insert(e,t,this.comparator).copy(null,null,Te.BLACK,null,null))}remove(e){return new se(this.comparator,this.root.remove(e,this.comparator).copy(null,null,Te.BLACK,null,null))}get(e){let t=this.root;for(;!t.isEmpty();){const r=this.comparator(e,t.key);if(r===0)return t.value;r<0?t=t.left:r>0&&(t=t.right)}return null}indexOf(e){let t=0,r=this.root;for(;!r.isEmpty();){const i=this.comparator(e,r.key);if(i===0)return t+r.left.size;i<0?r=r.left:(t+=r.left.size+1,r=r.right)}return-1}isEmpty(){return this.root.isEmpty()}get size(){return this.root.size}minKey(){return this.root.minKey()}maxKey(){return this.root.maxKey()}inorderTraversal(e){return this.root.inorderTraversal(e)}forEach(e){this.inorderTraversal(((t,r)=>(e(t,r),!1)))}toString(){const e=[];return this.inorderTraversal(((t,r)=>(e.push(`${t}:${r}`),!1))),`{${e.join(", ")}}`}reverseTraversal(e){return this.root.reverseTraversal(e)}getIterator(){return new vi(this.root,null,this.comparator,!1)}getIteratorFrom(e){return new vi(this.root,e,this.comparator,!1)}getReverseIterator(){return new vi(this.root,null,this.comparator,!0)}getReverseIteratorFrom(e){return new vi(this.root,e,this.comparator,!0)}}class vi{constructor(e,t,r,i){this.isReverse=i,this.nodeStack=[];let s=1;for(;!e.isEmpty();)if(s=t?r(e.key,t):1,t&&i&&(s*=-1),s<0)e=this.isReverse?e.left:e.right;else{if(s===0){this.nodeStack.push(e);break}this.nodeStack.push(e),e=this.isReverse?e.right:e.left}}getNext(){let e=this.nodeStack.pop();const t={key:e.key,value:e.value};if(this.isReverse)for(e=e.left;!e.isEmpty();)this.nodeStack.push(e),e=e.right;else for(e=e.right;!e.isEmpty();)this.nodeStack.push(e),e=e.left;return t}hasNext(){return this.nodeStack.length>0}peek(){if(this.nodeStack.length===0)return null;const e=this.nodeStack[this.nodeStack.length-1];return{key:e.key,value:e.value}}}class Te{constructor(e,t,r,i,s){this.key=e,this.value=t,this.color=r??Te.RED,this.left=i??Te.EMPTY,this.right=s??Te.EMPTY,this.size=this.left.size+1+this.right.size}copy(e,t,r,i,s){return new Te(e??this.key,t??this.value,r??this.color,i??this.left,s??this.right)}isEmpty(){return!1}inorderTraversal(e){return this.left.inorderTraversal(e)||e(this.key,this.value)||this.right.inorderTraversal(e)}reverseTraversal(e){return this.right.reverseTraversal(e)||e(this.key,this.value)||this.left.reverseTraversal(e)}min(){return this.left.isEmpty()?this:this.left.min()}minKey(){return this.min().key}maxKey(){return this.right.isEmpty()?this.key:this.right.maxKey()}insert(e,t,r){let i=this;const s=r(e,i.key);return i=s<0?i.copy(null,null,null,i.left.insert(e,t,r),null):s===0?i.copy(null,t,null,null,null):i.copy(null,null,null,null,i.right.insert(e,t,r)),i.fixUp()}removeMin(){if(this.left.isEmpty())return Te.EMPTY;let e=this;return e.left.isRed()||e.left.left.isRed()||(e=e.moveRedLeft()),e=e.copy(null,null,null,e.left.removeMin(),null),e.fixUp()}remove(e,t){let r,i=this;if(t(e,i.key)<0)i.left.isEmpty()||i.left.isRed()||i.left.left.isRed()||(i=i.moveRedLeft()),i=i.copy(null,null,null,i.left.remove(e,t),null);else{if(i.left.isRed()&&(i=i.rotateRight()),i.right.isEmpty()||i.right.isRed()||i.right.left.isRed()||(i=i.moveRedRight()),t(e,i.key)===0){if(i.right.isEmpty())return Te.EMPTY;r=i.right.min(),i=i.copy(r.key,r.value,null,null,i.right.removeMin())}i=i.copy(null,null,null,null,i.right.remove(e,t))}return i.fixUp()}isRed(){return this.color}fixUp(){let e=this;return e.right.isRed()&&!e.left.isRed()&&(e=e.rotateLeft()),e.left.isRed()&&e.left.left.isRed()&&(e=e.rotateRight()),e.left.isRed()&&e.right.isRed()&&(e=e.colorFlip()),e}moveRedLeft(){let e=this.colorFlip();return e.right.left.isRed()&&(e=e.copy(null,null,null,null,e.right.rotateRight()),e=e.rotateLeft(),e=e.colorFlip()),e}moveRedRight(){let e=this.colorFlip();return e.left.left.isRed()&&(e=e.rotateRight(),e=e.colorFlip()),e}rotateLeft(){const e=this.copy(null,null,Te.RED,null,this.right.left);return this.right.copy(null,null,this.color,e,null)}rotateRight(){const e=this.copy(null,null,Te.RED,this.left.right,null);return this.left.copy(null,null,this.color,null,e)}colorFlip(){const e=this.left.copy(null,null,!this.left.color,null,null),t=this.right.copy(null,null,!this.right.color,null,null);return this.copy(null,null,!this.color,e,t)}checkMaxDepth(){const e=this.check();return Math.pow(2,e)<=this.size+1}check(){if(this.isRed()&&this.left.isRed())throw G(43730,{key:this.key,value:this.value});if(this.right.isRed())throw G(14113,{key:this.key,value:this.value});const e=this.left.check();if(e!==this.right.check())throw G(27949);return e+(this.isRed()?0:1)}}Te.EMPTY=null,Te.RED=!0,Te.BLACK=!1;Te.EMPTY=new class{constructor(){this.size=0}get key(){throw G(57766)}get value(){throw G(16141)}get color(){throw G(16727)}get left(){throw G(29726)}get right(){throw G(36894)}copy(e,t,r,i,s){return this}insert(e,t,r){return new Te(e,t)}remove(e,t){return this}isEmpty(){return!0}inorderTraversal(e){return!1}reverseTraversal(e){return!1}minKey(){return null}maxKey(){return null}isRed(){return!1}checkMaxDepth(){return!0}check(){return 0}};/**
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
 */class me{constructor(e){this.comparator=e,this.data=new se(this.comparator)}has(e){return this.data.get(e)!==null}first(){return this.data.minKey()}last(){return this.data.maxKey()}get size(){return this.data.size}indexOf(e){return this.data.indexOf(e)}forEach(e){this.data.inorderTraversal(((t,r)=>(e(t),!1)))}forEachInRange(e,t){const r=this.data.getIteratorFrom(e[0]);for(;r.hasNext();){const i=r.getNext();if(this.comparator(i.key,e[1])>=0)return;t(i.key)}}forEachWhile(e,t){let r;for(r=t!==void 0?this.data.getIteratorFrom(t):this.data.getIterator();r.hasNext();)if(!e(r.getNext().key))return}firstAfterOrEqual(e){const t=this.data.getIteratorFrom(e);return t.hasNext()?t.getNext().key:null}getIterator(){return new bh(this.data.getIterator())}getIteratorFrom(e){return new bh(this.data.getIteratorFrom(e))}add(e){return this.copy(this.data.remove(e).insert(e,!0))}delete(e){return this.has(e)?this.copy(this.data.remove(e)):this}isEmpty(){return this.data.isEmpty()}unionWith(e){let t=this;return t.size<e.size&&(t=e,e=this),e.forEach((r=>{t=t.add(r)})),t}isEqual(e){if(!(e instanceof me)||this.size!==e.size)return!1;const t=this.data.getIterator(),r=e.data.getIterator();for(;t.hasNext();){const i=t.getNext().key,s=r.getNext().key;if(this.comparator(i,s)!==0)return!1}return!0}toArray(){const e=[];return this.forEach((t=>{e.push(t)})),e}toString(){const e=[];return this.forEach((t=>e.push(t))),"SortedSet("+e.toString()+")"}copy(e){const t=new me(this.comparator);return t.data=e,t}}class bh{constructor(e){this.iter=e}getNext(){return this.iter.getNext().key}hasNext(){return this.iter.hasNext()}}/**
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
 */class xe{constructor(e){this.fields=e,e.sort(we.comparator)}static empty(){return new xe([])}unionWith(e){let t=new me(we.comparator);for(const r of this.fields)t=t.add(r);for(const r of e)t=t.add(r);return new xe(t.toArray())}covers(e){for(const t of this.fields)if(t.isPrefixOf(e))return!0;return!1}isEqual(e){return Un(this.fields,e.fields,((t,r)=>t.isEqual(r)))}}/**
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
 */class Kf extends Error{constructor(){super(...arguments),this.name="Base64DecodeError"}}/**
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
 */class Ae{constructor(e){this.binaryString=e}static fromBase64String(e){const t=(function(i){try{return atob(i)}catch(s){throw typeof DOMException<"u"&&s instanceof DOMException?new Kf("Invalid base64 string: "+s):s}})(e);return new Ae(t)}static fromUint8Array(e){const t=(function(i){let s="";for(let a=0;a<i.length;++a)s+=String.fromCharCode(i[a]);return s})(e);return new Ae(t)}[Symbol.iterator](){let e=0;return{next:()=>e<this.binaryString.length?{value:this.binaryString.charCodeAt(e++),done:!1}:{value:void 0,done:!0}}}toBase64(){return(function(t){return btoa(t)})(this.binaryString)}toUint8Array(){return(function(t){const r=new Uint8Array(t.length);for(let i=0;i<t.length;i++)r[i]=t.charCodeAt(i);return r})(this.binaryString)}approximateByteSize(){return 2*this.binaryString.length}compareTo(e){return K(this.binaryString,e.binaryString)}isEqual(e){return this.binaryString===e.binaryString}}Ae.EMPTY_BYTE_STRING=new Ae("");const rw=new RegExp(/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.(\d+))?Z$/);function Ft(n){if(X(!!n,39018),typeof n=="string"){let e=0;const t=rw.exec(n);if(X(!!t,46558,{timestamp:n}),t[1]){let i=t[1];i=(i+"000000000").substr(0,9),e=Number(i)}const r=new Date(n);return{seconds:Math.floor(r.getTime()/1e3),nanos:e}}return{seconds:ce(n.seconds),nanos:ce(n.nanos)}}function ce(n){return typeof n=="number"?n:typeof n=="string"?Number(n):0}function Bt(n){return typeof n=="string"?Ae.fromBase64String(n):Ae.fromUint8Array(n)}/**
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
 */const Yf="server_timestamp",Qf="__type__",Jf="__previous_value__",Xf="__local_write_time__";function Da(n){var t,r;return((r=(((t=n==null?void 0:n.mapValue)==null?void 0:t.fields)||{})[Qf])==null?void 0:r.stringValue)===Yf}function As(n){const e=n.mapValue.fields[Jf];return Da(e)?As(e):e}function Or(n){const e=Ft(n.mapValue.fields[Xf].timestampValue);return new ne(e.seconds,e.nanos)}/**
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
 */class iw{constructor(e,t,r,i,s,a,c,u,h,f){this.databaseId=e,this.appId=t,this.persistenceKey=r,this.host=i,this.ssl=s,this.forceLongPolling=a,this.autoDetectLongPolling=c,this.longPollingOptions=u,this.useFetchStreams=h,this.isUsingEmulator=f}}const ts="(default)";class Dr{constructor(e,t){this.projectId=e,this.database=t||ts}static empty(){return new Dr("","")}get isDefaultDatabase(){return this.database===ts}isEqual(e){return e instanceof Dr&&e.projectId===this.projectId&&e.database===this.database}}/**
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
 */const Zf="__type__",sw="__max__",Si={mapValue:{}},ep="__vector__",ns="value";function jt(n){return"nullValue"in n?0:"booleanValue"in n?1:"integerValue"in n||"doubleValue"in n?2:"timestampValue"in n?3:"stringValue"in n?5:"bytesValue"in n?6:"referenceValue"in n?7:"geoPointValue"in n?8:"arrayValue"in n?9:"mapValue"in n?Da(n)?4:aw(n)?9007199254740991:ow(n)?10:11:G(28295,{value:n})}function st(n,e){if(n===e)return!0;const t=jt(n);if(t!==jt(e))return!1;switch(t){case 0:case 9007199254740991:return!0;case 1:return n.booleanValue===e.booleanValue;case 4:return Or(n).isEqual(Or(e));case 3:return(function(i,s){if(typeof i.timestampValue=="string"&&typeof s.timestampValue=="string"&&i.timestampValue.length===s.timestampValue.length)return i.timestampValue===s.timestampValue;const a=Ft(i.timestampValue),c=Ft(s.timestampValue);return a.seconds===c.seconds&&a.nanos===c.nanos})(n,e);case 5:return n.stringValue===e.stringValue;case 6:return(function(i,s){return Bt(i.bytesValue).isEqual(Bt(s.bytesValue))})(n,e);case 7:return n.referenceValue===e.referenceValue;case 8:return(function(i,s){return ce(i.geoPointValue.latitude)===ce(s.geoPointValue.latitude)&&ce(i.geoPointValue.longitude)===ce(s.geoPointValue.longitude)})(n,e);case 2:return(function(i,s){if("integerValue"in i&&"integerValue"in s)return ce(i.integerValue)===ce(s.integerValue);if("doubleValue"in i&&"doubleValue"in s){const a=ce(i.doubleValue),c=ce(s.doubleValue);return a===c?es(a)===es(c):isNaN(a)&&isNaN(c)}return!1})(n,e);case 9:return Un(n.arrayValue.values||[],e.arrayValue.values||[],st);case 10:case 11:return(function(i,s){const a=i.mapValue.fields||{},c=s.mapValue.fields||{};if(Ah(a)!==Ah(c))return!1;for(const u in a)if(a.hasOwnProperty(u)&&(c[u]===void 0||!st(a[u],c[u])))return!1;return!0})(n,e);default:return G(52216,{left:n})}}function Lr(n,e){return(n.values||[]).find((t=>st(t,e)))!==void 0}function xn(n,e){if(n===e)return 0;const t=jt(n),r=jt(e);if(t!==r)return K(t,r);switch(t){case 0:case 9007199254740991:return 0;case 1:return K(n.booleanValue,e.booleanValue);case 2:return(function(s,a){const c=ce(s.integerValue||s.doubleValue),u=ce(a.integerValue||a.doubleValue);return c<u?-1:c>u?1:c===u?0:isNaN(c)?isNaN(u)?0:-1:1})(n,e);case 3:return vh(n.timestampValue,e.timestampValue);case 4:return vh(Or(n),Or(e));case 5:return $o(n.stringValue,e.stringValue);case 6:return(function(s,a){const c=Bt(s),u=Bt(a);return c.compareTo(u)})(n.bytesValue,e.bytesValue);case 7:return(function(s,a){const c=s.split("/"),u=a.split("/");for(let h=0;h<c.length&&h<u.length;h++){const f=K(c[h],u[h]);if(f!==0)return f}return K(c.length,u.length)})(n.referenceValue,e.referenceValue);case 8:return(function(s,a){const c=K(ce(s.latitude),ce(a.latitude));return c!==0?c:K(ce(s.longitude),ce(a.longitude))})(n.geoPointValue,e.geoPointValue);case 9:return Sh(n.arrayValue,e.arrayValue);case 10:return(function(s,a){var g,y,R,P;const c=s.fields||{},u=a.fields||{},h=(g=c[ns])==null?void 0:g.arrayValue,f=(y=u[ns])==null?void 0:y.arrayValue,p=K(((R=h==null?void 0:h.values)==null?void 0:R.length)||0,((P=f==null?void 0:f.values)==null?void 0:P.length)||0);return p!==0?p:Sh(h,f)})(n.mapValue,e.mapValue);case 11:return(function(s,a){if(s===Si.mapValue&&a===Si.mapValue)return 0;if(s===Si.mapValue)return 1;if(a===Si.mapValue)return-1;const c=s.fields||{},u=Object.keys(c),h=a.fields||{},f=Object.keys(h);u.sort(),f.sort();for(let p=0;p<u.length&&p<f.length;++p){const g=$o(u[p],f[p]);if(g!==0)return g;const y=xn(c[u[p]],h[f[p]]);if(y!==0)return y}return K(u.length,f.length)})(n.mapValue,e.mapValue);default:throw G(23264,{he:t})}}function vh(n,e){if(typeof n=="string"&&typeof e=="string"&&n.length===e.length)return K(n,e);const t=Ft(n),r=Ft(e),i=K(t.seconds,r.seconds);return i!==0?i:K(t.nanos,r.nanos)}function Sh(n,e){const t=n.values||[],r=e.values||[];for(let i=0;i<t.length&&i<r.length;++i){const s=xn(t[i],r[i]);if(s)return s}return K(t.length,r.length)}function Fn(n){return Ho(n)}function Ho(n){return"nullValue"in n?"null":"booleanValue"in n?""+n.booleanValue:"integerValue"in n?""+n.integerValue:"doubleValue"in n?""+n.doubleValue:"timestampValue"in n?(function(t){const r=Ft(t);return`time(${r.seconds},${r.nanos})`})(n.timestampValue):"stringValue"in n?n.stringValue:"bytesValue"in n?(function(t){return Bt(t).toBase64()})(n.bytesValue):"referenceValue"in n?(function(t){return j.fromName(t).toString()})(n.referenceValue):"geoPointValue"in n?(function(t){return`geo(${t.latitude},${t.longitude})`})(n.geoPointValue):"arrayValue"in n?(function(t){let r="[",i=!0;for(const s of t.values||[])i?i=!1:r+=",",r+=Ho(s);return r+"]"})(n.arrayValue):"mapValue"in n?(function(t){const r=Object.keys(t.fields||{}).sort();let i="{",s=!0;for(const a of r)s?s=!1:i+=",",i+=`${a}:${Ho(t.fields[a])}`;return i+"}"})(n.mapValue):G(61005,{value:n})}function Li(n){switch(jt(n)){case 0:case 1:return 4;case 2:return 8;case 3:case 8:return 16;case 4:const e=As(n);return e?16+Li(e):16;case 5:return 2*n.stringValue.length;case 6:return Bt(n.bytesValue).approximateByteSize();case 7:return n.referenceValue.length;case 9:return(function(r){return(r.values||[]).reduce(((i,s)=>i+Li(s)),0)})(n.arrayValue);case 10:case 11:return(function(r){let i=0;return $t(r.fields,((s,a)=>{i+=s.length+Li(a)})),i})(n.mapValue);default:throw G(13486,{value:n})}}function Rh(n,e){return{referenceValue:`projects/${n.projectId}/databases/${n.database}/documents/${e.path.canonicalString()}`}}function zo(n){return!!n&&"integerValue"in n}function La(n){return!!n&&"arrayValue"in n}function Ph(n){return!!n&&"nullValue"in n}function Ch(n){return!!n&&"doubleValue"in n&&isNaN(Number(n.doubleValue))}function Vi(n){return!!n&&"mapValue"in n}function ow(n){var t,r;return((r=(((t=n==null?void 0:n.mapValue)==null?void 0:t.fields)||{})[Zf])==null?void 0:r.stringValue)===ep}function wr(n){if(n.geoPointValue)return{geoPointValue:{...n.geoPointValue}};if(n.timestampValue&&typeof n.timestampValue=="object")return{timestampValue:{...n.timestampValue}};if(n.mapValue){const e={mapValue:{fields:{}}};return $t(n.mapValue.fields,((t,r)=>e.mapValue.fields[t]=wr(r))),e}if(n.arrayValue){const e={arrayValue:{values:[]}};for(let t=0;t<(n.arrayValue.values||[]).length;++t)e.arrayValue.values[t]=wr(n.arrayValue.values[t]);return e}return{...n}}function aw(n){return(((n.mapValue||{}).fields||{}).__type__||{}).stringValue===sw}/**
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
 */class Oe{constructor(e){this.value=e}static empty(){return new Oe({mapValue:{}})}field(e){if(e.isEmpty())return this.value;{let t=this.value;for(let r=0;r<e.length-1;++r)if(t=(t.mapValue.fields||{})[e.get(r)],!Vi(t))return null;return t=(t.mapValue.fields||{})[e.lastSegment()],t||null}}set(e,t){this.getFieldsMap(e.popLast())[e.lastSegment()]=wr(t)}setAll(e){let t=we.emptyPath(),r={},i=[];e.forEach(((a,c)=>{if(!t.isImmediateParentOf(c)){const u=this.getFieldsMap(t);this.applyChanges(u,r,i),r={},i=[],t=c.popLast()}a?r[c.lastSegment()]=wr(a):i.push(c.lastSegment())}));const s=this.getFieldsMap(t);this.applyChanges(s,r,i)}delete(e){const t=this.field(e.popLast());Vi(t)&&t.mapValue.fields&&delete t.mapValue.fields[e.lastSegment()]}isEqual(e){return st(this.value,e.value)}getFieldsMap(e){let t=this.value;t.mapValue.fields||(t.mapValue={fields:{}});for(let r=0;r<e.length;++r){let i=t.mapValue.fields[e.get(r)];Vi(i)&&i.mapValue.fields||(i={mapValue:{fields:{}}},t.mapValue.fields[e.get(r)]=i),t=i}return t.mapValue.fields}applyChanges(e,t,r){$t(t,((i,s)=>e[i]=s));for(const i of r)delete e[i]}clone(){return new Oe(wr(this.value))}}function tp(n){const e=[];return $t(n.fields,((t,r)=>{const i=new we([t]);if(Vi(r)){const s=tp(r.mapValue).fields;if(s.length===0)e.push(i);else for(const a of s)e.push(i.child(a))}else e.push(i)})),new xe(e)}/**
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
 */class Ie{constructor(e,t,r,i,s,a,c){this.key=e,this.documentType=t,this.version=r,this.readTime=i,this.createTime=s,this.data=a,this.documentState=c}static newInvalidDocument(e){return new Ie(e,0,q.min(),q.min(),q.min(),Oe.empty(),0)}static newFoundDocument(e,t,r,i){return new Ie(e,1,t,q.min(),r,i,0)}static newNoDocument(e,t){return new Ie(e,2,t,q.min(),q.min(),Oe.empty(),0)}static newUnknownDocument(e,t){return new Ie(e,3,t,q.min(),q.min(),Oe.empty(),2)}convertToFoundDocument(e,t){return!this.createTime.isEqual(q.min())||this.documentType!==2&&this.documentType!==0||(this.createTime=e),this.version=e,this.documentType=1,this.data=t,this.documentState=0,this}convertToNoDocument(e){return this.version=e,this.documentType=2,this.data=Oe.empty(),this.documentState=0,this}convertToUnknownDocument(e){return this.version=e,this.documentType=3,this.data=Oe.empty(),this.documentState=2,this}setHasCommittedMutations(){return this.documentState=2,this}setHasLocalMutations(){return this.documentState=1,this.version=q.min(),this}setReadTime(e){return this.readTime=e,this}get hasLocalMutations(){return this.documentState===1}get hasCommittedMutations(){return this.documentState===2}get hasPendingWrites(){return this.hasLocalMutations||this.hasCommittedMutations}isValidDocument(){return this.documentType!==0}isFoundDocument(){return this.documentType===1}isNoDocument(){return this.documentType===2}isUnknownDocument(){return this.documentType===3}isEqual(e){return e instanceof Ie&&this.key.isEqual(e.key)&&this.version.isEqual(e.version)&&this.documentType===e.documentType&&this.documentState===e.documentState&&this.data.isEqual(e.data)}mutableCopy(){return new Ie(this.key,this.documentType,this.version,this.readTime,this.createTime,this.data.clone(),this.documentState)}toString(){return`Document(${this.key}, ${this.version}, ${JSON.stringify(this.data.value)}, {createTime: ${this.createTime}}), {documentType: ${this.documentType}}), {documentState: ${this.documentState}})`}}/**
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
 */class rs{constructor(e,t){this.position=e,this.inclusive=t}}function kh(n,e,t){let r=0;for(let i=0;i<n.position.length;i++){const s=e[i],a=n.position[i];if(s.field.isKeyField()?r=j.comparator(j.fromName(a.referenceValue),t.key):r=xn(a,t.data.field(s.field)),s.dir==="desc"&&(r*=-1),r!==0)break}return r}function Nh(n,e){if(n===null)return e===null;if(e===null||n.inclusive!==e.inclusive||n.position.length!==e.position.length)return!1;for(let t=0;t<n.position.length;t++)if(!st(n.position[t],e.position[t]))return!1;return!0}/**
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
 */class is{constructor(e,t="asc"){this.field=e,this.dir=t}}function cw(n,e){return n.dir===e.dir&&n.field.isEqual(e.field)}/**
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
 */class np{}class ue extends np{constructor(e,t,r){super(),this.field=e,this.op=t,this.value=r}static create(e,t,r){return e.isKeyField()?t==="in"||t==="not-in"?this.createKeyFieldInFilter(e,t,r):new uw(e,t,r):t==="array-contains"?new fw(e,r):t==="in"?new pw(e,r):t==="not-in"?new mw(e,r):t==="array-contains-any"?new gw(e,r):new ue(e,t,r)}static createKeyFieldInFilter(e,t,r){return t==="in"?new hw(e,r):new dw(e,r)}matches(e){const t=e.data.field(this.field);return this.op==="!="?t!==null&&t.nullValue===void 0&&this.matchesComparison(xn(t,this.value)):t!==null&&jt(this.value)===jt(t)&&this.matchesComparison(xn(t,this.value))}matchesComparison(e){switch(this.op){case"<":return e<0;case"<=":return e<=0;case"==":return e===0;case"!=":return e!==0;case">":return e>0;case">=":return e>=0;default:return G(47266,{operator:this.op})}}isInequality(){return["<","<=",">",">=","!=","not-in"].indexOf(this.op)>=0}getFlattenedFilters(){return[this]}getFilters(){return[this]}}class Ke extends np{constructor(e,t){super(),this.filters=e,this.op=t,this.Pe=null}static create(e,t){return new Ke(e,t)}matches(e){return rp(this)?this.filters.find((t=>!t.matches(e)))===void 0:this.filters.find((t=>t.matches(e)))!==void 0}getFlattenedFilters(){return this.Pe!==null||(this.Pe=this.filters.reduce(((e,t)=>e.concat(t.getFlattenedFilters())),[])),this.Pe}getFilters(){return Object.assign([],this.filters)}}function rp(n){return n.op==="and"}function ip(n){return lw(n)&&rp(n)}function lw(n){for(const e of n.filters)if(e instanceof Ke)return!1;return!0}function Wo(n){if(n instanceof ue)return n.field.canonicalString()+n.op.toString()+Fn(n.value);if(ip(n))return n.filters.map((e=>Wo(e))).join(",");{const e=n.filters.map((t=>Wo(t))).join(",");return`${n.op}(${e})`}}function sp(n,e){return n instanceof ue?(function(r,i){return i instanceof ue&&r.op===i.op&&r.field.isEqual(i.field)&&st(r.value,i.value)})(n,e):n instanceof Ke?(function(r,i){return i instanceof Ke&&r.op===i.op&&r.filters.length===i.filters.length?r.filters.reduce(((s,a,c)=>s&&sp(a,i.filters[c])),!0):!1})(n,e):void G(19439)}function op(n){return n instanceof ue?(function(t){return`${t.field.canonicalString()} ${t.op} ${Fn(t.value)}`})(n):n instanceof Ke?(function(t){return t.op.toString()+" {"+t.getFilters().map(op).join(" ,")+"}"})(n):"Filter"}class uw extends ue{constructor(e,t,r){super(e,t,r),this.key=j.fromName(r.referenceValue)}matches(e){const t=j.comparator(e.key,this.key);return this.matchesComparison(t)}}class hw extends ue{constructor(e,t){super(e,"in",t),this.keys=ap("in",t)}matches(e){return this.keys.some((t=>t.isEqual(e.key)))}}class dw extends ue{constructor(e,t){super(e,"not-in",t),this.keys=ap("not-in",t)}matches(e){return!this.keys.some((t=>t.isEqual(e.key)))}}function ap(n,e){var t;return(((t=e.arrayValue)==null?void 0:t.values)||[]).map((r=>j.fromName(r.referenceValue)))}class fw extends ue{constructor(e,t){super(e,"array-contains",t)}matches(e){const t=e.data.field(this.field);return La(t)&&Lr(t.arrayValue,this.value)}}class pw extends ue{constructor(e,t){super(e,"in",t)}matches(e){const t=e.data.field(this.field);return t!==null&&Lr(this.value.arrayValue,t)}}class mw extends ue{constructor(e,t){super(e,"not-in",t)}matches(e){if(Lr(this.value.arrayValue,{nullValue:"NULL_VALUE"}))return!1;const t=e.data.field(this.field);return t!==null&&t.nullValue===void 0&&!Lr(this.value.arrayValue,t)}}class gw extends ue{constructor(e,t){super(e,"array-contains-any",t)}matches(e){const t=e.data.field(this.field);return!(!La(t)||!t.arrayValue.values)&&t.arrayValue.values.some((r=>Lr(this.value.arrayValue,r)))}}/**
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
 */class _w{constructor(e,t=null,r=[],i=[],s=null,a=null,c=null){this.path=e,this.collectionGroup=t,this.orderBy=r,this.filters=i,this.limit=s,this.startAt=a,this.endAt=c,this.Te=null}}function Oh(n,e=null,t=[],r=[],i=null,s=null,a=null){return new _w(n,e,t,r,i,s,a)}function Va(n){const e=H(n);if(e.Te===null){let t=e.path.canonicalString();e.collectionGroup!==null&&(t+="|cg:"+e.collectionGroup),t+="|f:",t+=e.filters.map((r=>Wo(r))).join(","),t+="|ob:",t+=e.orderBy.map((r=>(function(s){return s.field.canonicalString()+s.dir})(r))).join(","),$r(e.limit)||(t+="|l:",t+=e.limit),e.startAt&&(t+="|lb:",t+=e.startAt.inclusive?"b:":"a:",t+=e.startAt.position.map((r=>Fn(r))).join(",")),e.endAt&&(t+="|ub:",t+=e.endAt.inclusive?"a:":"b:",t+=e.endAt.position.map((r=>Fn(r))).join(",")),e.Te=t}return e.Te}function Ma(n,e){if(n.limit!==e.limit||n.orderBy.length!==e.orderBy.length)return!1;for(let t=0;t<n.orderBy.length;t++)if(!cw(n.orderBy[t],e.orderBy[t]))return!1;if(n.filters.length!==e.filters.length)return!1;for(let t=0;t<n.filters.length;t++)if(!sp(n.filters[t],e.filters[t]))return!1;return n.collectionGroup===e.collectionGroup&&!!n.path.isEqual(e.path)&&!!Nh(n.startAt,e.startAt)&&Nh(n.endAt,e.endAt)}function Ko(n){return j.isDocumentKey(n.path)&&n.collectionGroup===null&&n.filters.length===0}/**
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
 */class Hr{constructor(e,t=null,r=[],i=[],s=null,a="F",c=null,u=null){this.path=e,this.collectionGroup=t,this.explicitOrderBy=r,this.filters=i,this.limit=s,this.limitType=a,this.startAt=c,this.endAt=u,this.Ie=null,this.Ee=null,this.de=null,this.startAt,this.endAt}}function yw(n,e,t,r,i,s,a,c){return new Hr(n,e,t,r,i,s,a,c)}function bs(n){return new Hr(n)}function Dh(n){return n.filters.length===0&&n.limit===null&&n.startAt==null&&n.endAt==null&&(n.explicitOrderBy.length===0||n.explicitOrderBy.length===1&&n.explicitOrderBy[0].field.isKeyField())}function cp(n){return n.collectionGroup!==null}function Ar(n){const e=H(n);if(e.Ie===null){e.Ie=[];const t=new Set;for(const s of e.explicitOrderBy)e.Ie.push(s),t.add(s.field.canonicalString());const r=e.explicitOrderBy.length>0?e.explicitOrderBy[e.explicitOrderBy.length-1].dir:"asc";(function(a){let c=new me(we.comparator);return a.filters.forEach((u=>{u.getFlattenedFilters().forEach((h=>{h.isInequality()&&(c=c.add(h.field))}))})),c})(e).forEach((s=>{t.has(s.canonicalString())||s.isKeyField()||e.Ie.push(new is(s,r))})),t.has(we.keyField().canonicalString())||e.Ie.push(new is(we.keyField(),r))}return e.Ie}function et(n){const e=H(n);return e.Ee||(e.Ee=Ew(e,Ar(n))),e.Ee}function Ew(n,e){if(n.limitType==="F")return Oh(n.path,n.collectionGroup,e,n.filters,n.limit,n.startAt,n.endAt);{e=e.map((i=>{const s=i.dir==="desc"?"asc":"desc";return new is(i.field,s)}));const t=n.endAt?new rs(n.endAt.position,n.endAt.inclusive):null,r=n.startAt?new rs(n.startAt.position,n.startAt.inclusive):null;return Oh(n.path,n.collectionGroup,e,n.filters,n.limit,t,r)}}function Yo(n,e){const t=n.filters.concat([e]);return new Hr(n.path,n.collectionGroup,n.explicitOrderBy.slice(),t,n.limit,n.limitType,n.startAt,n.endAt)}function Qo(n,e,t){return new Hr(n.path,n.collectionGroup,n.explicitOrderBy.slice(),n.filters.slice(),e,t,n.startAt,n.endAt)}function vs(n,e){return Ma(et(n),et(e))&&n.limitType===e.limitType}function lp(n){return`${Va(et(n))}|lt:${n.limitType}`}function wn(n){return`Query(target=${(function(t){let r=t.path.canonicalString();return t.collectionGroup!==null&&(r+=" collectionGroup="+t.collectionGroup),t.filters.length>0&&(r+=`, filters: [${t.filters.map((i=>op(i))).join(", ")}]`),$r(t.limit)||(r+=", limit: "+t.limit),t.orderBy.length>0&&(r+=`, orderBy: [${t.orderBy.map((i=>(function(a){return`${a.field.canonicalString()} (${a.dir})`})(i))).join(", ")}]`),t.startAt&&(r+=", startAt: ",r+=t.startAt.inclusive?"b:":"a:",r+=t.startAt.position.map((i=>Fn(i))).join(",")),t.endAt&&(r+=", endAt: ",r+=t.endAt.inclusive?"a:":"b:",r+=t.endAt.position.map((i=>Fn(i))).join(",")),`Target(${r})`})(et(n))}; limitType=${n.limitType})`}function Ss(n,e){return e.isFoundDocument()&&(function(r,i){const s=i.key.path;return r.collectionGroup!==null?i.key.hasCollectionId(r.collectionGroup)&&r.path.isPrefixOf(s):j.isDocumentKey(r.path)?r.path.isEqual(s):r.path.isImmediateParentOf(s)})(n,e)&&(function(r,i){for(const s of Ar(r))if(!s.field.isKeyField()&&i.data.field(s.field)===null)return!1;return!0})(n,e)&&(function(r,i){for(const s of r.filters)if(!s.matches(i))return!1;return!0})(n,e)&&(function(r,i){return!(r.startAt&&!(function(a,c,u){const h=kh(a,c,u);return a.inclusive?h<=0:h<0})(r.startAt,Ar(r),i)||r.endAt&&!(function(a,c,u){const h=kh(a,c,u);return a.inclusive?h>=0:h>0})(r.endAt,Ar(r),i))})(n,e)}function Iw(n){return n.collectionGroup||(n.path.length%2==1?n.path.lastSegment():n.path.get(n.path.length-2))}function up(n){return(e,t)=>{let r=!1;for(const i of Ar(n)){const s=Tw(i,e,t);if(s!==0)return s;r=r||i.field.isKeyField()}return 0}}function Tw(n,e,t){const r=n.field.isKeyField()?j.comparator(e.key,t.key):(function(s,a,c){const u=a.data.field(s),h=c.data.field(s);return u!==null&&h!==null?xn(u,h):G(42886)})(n.field,e,t);switch(n.dir){case"asc":return r;case"desc":return-1*r;default:return G(19790,{direction:n.dir})}}/**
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
 */class dn{constructor(e,t){this.mapKeyFn=e,this.equalsFn=t,this.inner={},this.innerSize=0}get(e){const t=this.mapKeyFn(e),r=this.inner[t];if(r!==void 0){for(const[i,s]of r)if(this.equalsFn(i,e))return s}}has(e){return this.get(e)!==void 0}set(e,t){const r=this.mapKeyFn(e),i=this.inner[r];if(i===void 0)return this.inner[r]=[[e,t]],void this.innerSize++;for(let s=0;s<i.length;s++)if(this.equalsFn(i[s][0],e))return void(i[s]=[e,t]);i.push([e,t]),this.innerSize++}delete(e){const t=this.mapKeyFn(e),r=this.inner[t];if(r===void 0)return!1;for(let i=0;i<r.length;i++)if(this.equalsFn(r[i][0],e))return r.length===1?delete this.inner[t]:r.splice(i,1),this.innerSize--,!0;return!1}forEach(e){$t(this.inner,((t,r)=>{for(const[i,s]of r)e(i,s)}))}isEmpty(){return Wf(this.inner)}size(){return this.innerSize}}/**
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
 */const ww=new se(j.comparator);function _t(){return ww}const hp=new se(j.comparator);function mr(...n){let e=hp;for(const t of n)e=e.insert(t.key,t);return e}function dp(n){let e=hp;return n.forEach(((t,r)=>e=e.insert(t,r.overlayedDocument))),e}function nn(){return br()}function fp(){return br()}function br(){return new dn((n=>n.toString()),((n,e)=>n.isEqual(e)))}const Aw=new se(j.comparator),bw=new me(j.comparator);function Y(...n){let e=bw;for(const t of n)e=e.add(t);return e}const vw=new me(K);function Sw(){return vw}/**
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
 */function Ua(n,e){if(n.useProto3Json){if(isNaN(e))return{doubleValue:"NaN"};if(e===1/0)return{doubleValue:"Infinity"};if(e===-1/0)return{doubleValue:"-Infinity"}}return{doubleValue:es(e)?"-0":e}}function pp(n){return{integerValue:""+n}}function Rw(n,e){return ew(e)?pp(e):Ua(n,e)}/**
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
 */class Rs{constructor(){this._=void 0}}function Pw(n,e,t){return n instanceof ss?(function(i,s){const a={fields:{[Qf]:{stringValue:Yf},[Xf]:{timestampValue:{seconds:i.seconds,nanos:i.nanoseconds}}}};return s&&Da(s)&&(s=As(s)),s&&(a.fields[Jf]=s),{mapValue:a}})(t,e):n instanceof Vr?gp(n,e):n instanceof Mr?_p(n,e):(function(i,s){const a=mp(i,s),c=Lh(a)+Lh(i.Ae);return zo(a)&&zo(i.Ae)?pp(c):Ua(i.serializer,c)})(n,e)}function Cw(n,e,t){return n instanceof Vr?gp(n,e):n instanceof Mr?_p(n,e):t}function mp(n,e){return n instanceof os?(function(r){return zo(r)||(function(s){return!!s&&"doubleValue"in s})(r)})(e)?e:{integerValue:0}:null}class ss extends Rs{}class Vr extends Rs{constructor(e){super(),this.elements=e}}function gp(n,e){const t=yp(e);for(const r of n.elements)t.some((i=>st(i,r)))||t.push(r);return{arrayValue:{values:t}}}class Mr extends Rs{constructor(e){super(),this.elements=e}}function _p(n,e){let t=yp(e);for(const r of n.elements)t=t.filter((i=>!st(i,r)));return{arrayValue:{values:t}}}class os extends Rs{constructor(e,t){super(),this.serializer=e,this.Ae=t}}function Lh(n){return ce(n.integerValue||n.doubleValue)}function yp(n){return La(n)&&n.arrayValue.values?n.arrayValue.values.slice():[]}function kw(n,e){return n.field.isEqual(e.field)&&(function(r,i){return r instanceof Vr&&i instanceof Vr||r instanceof Mr&&i instanceof Mr?Un(r.elements,i.elements,st):r instanceof os&&i instanceof os?st(r.Ae,i.Ae):r instanceof ss&&i instanceof ss})(n.transform,e.transform)}class Nw{constructor(e,t){this.version=e,this.transformResults=t}}class De{constructor(e,t){this.updateTime=e,this.exists=t}static none(){return new De}static exists(e){return new De(void 0,e)}static updateTime(e){return new De(e)}get isNone(){return this.updateTime===void 0&&this.exists===void 0}isEqual(e){return this.exists===e.exists&&(this.updateTime?!!e.updateTime&&this.updateTime.isEqual(e.updateTime):!e.updateTime)}}function Mi(n,e){return n.updateTime!==void 0?e.isFoundDocument()&&e.version.isEqual(n.updateTime):n.exists===void 0||n.exists===e.isFoundDocument()}class Ps{}function Ep(n,e){if(!n.hasLocalMutations||e&&e.fields.length===0)return null;if(e===null)return n.isNoDocument()?new xa(n.key,De.none()):new zr(n.key,n.data,De.none());{const t=n.data,r=Oe.empty();let i=new me(we.comparator);for(let s of e.fields)if(!i.has(s)){let a=t.field(s);a===null&&s.length>1&&(s=s.popLast(),a=t.field(s)),a===null?r.delete(s):r.set(s,a),i=i.add(s)}return new Ht(n.key,r,new xe(i.toArray()),De.none())}}function Ow(n,e,t){n instanceof zr?(function(i,s,a){const c=i.value.clone(),u=Mh(i.fieldTransforms,s,a.transformResults);c.setAll(u),s.convertToFoundDocument(a.version,c).setHasCommittedMutations()})(n,e,t):n instanceof Ht?(function(i,s,a){if(!Mi(i.precondition,s))return void s.convertToUnknownDocument(a.version);const c=Mh(i.fieldTransforms,s,a.transformResults),u=s.data;u.setAll(Ip(i)),u.setAll(c),s.convertToFoundDocument(a.version,u).setHasCommittedMutations()})(n,e,t):(function(i,s,a){s.convertToNoDocument(a.version).setHasCommittedMutations()})(0,e,t)}function vr(n,e,t,r){return n instanceof zr?(function(s,a,c,u){if(!Mi(s.precondition,a))return c;const h=s.value.clone(),f=Uh(s.fieldTransforms,u,a);return h.setAll(f),a.convertToFoundDocument(a.version,h).setHasLocalMutations(),null})(n,e,t,r):n instanceof Ht?(function(s,a,c,u){if(!Mi(s.precondition,a))return c;const h=Uh(s.fieldTransforms,u,a),f=a.data;return f.setAll(Ip(s)),f.setAll(h),a.convertToFoundDocument(a.version,f).setHasLocalMutations(),c===null?null:c.unionWith(s.fieldMask.fields).unionWith(s.fieldTransforms.map((p=>p.field)))})(n,e,t,r):(function(s,a,c){return Mi(s.precondition,a)?(a.convertToNoDocument(a.version).setHasLocalMutations(),null):c})(n,e,t)}function Dw(n,e){let t=null;for(const r of n.fieldTransforms){const i=e.data.field(r.field),s=mp(r.transform,i||null);s!=null&&(t===null&&(t=Oe.empty()),t.set(r.field,s))}return t||null}function Vh(n,e){return n.type===e.type&&!!n.key.isEqual(e.key)&&!!n.precondition.isEqual(e.precondition)&&!!(function(r,i){return r===void 0&&i===void 0||!(!r||!i)&&Un(r,i,((s,a)=>kw(s,a)))})(n.fieldTransforms,e.fieldTransforms)&&(n.type===0?n.value.isEqual(e.value):n.type!==1||n.data.isEqual(e.data)&&n.fieldMask.isEqual(e.fieldMask))}class zr extends Ps{constructor(e,t,r,i=[]){super(),this.key=e,this.value=t,this.precondition=r,this.fieldTransforms=i,this.type=0}getFieldMask(){return null}}class Ht extends Ps{constructor(e,t,r,i,s=[]){super(),this.key=e,this.data=t,this.fieldMask=r,this.precondition=i,this.fieldTransforms=s,this.type=1}getFieldMask(){return this.fieldMask}}function Ip(n){const e=new Map;return n.fieldMask.fields.forEach((t=>{if(!t.isEmpty()){const r=n.data.field(t);e.set(t,r)}})),e}function Mh(n,e,t){const r=new Map;X(n.length===t.length,32656,{Re:t.length,Ve:n.length});for(let i=0;i<t.length;i++){const s=n[i],a=s.transform,c=e.data.field(s.field);r.set(s.field,Cw(a,c,t[i]))}return r}function Uh(n,e,t){const r=new Map;for(const i of n){const s=i.transform,a=t.data.field(i.field);r.set(i.field,Pw(s,a,e))}return r}class xa extends Ps{constructor(e,t){super(),this.key=e,this.precondition=t,this.type=2,this.fieldTransforms=[]}getFieldMask(){return null}}class Tp extends Ps{constructor(e,t){super(),this.key=e,this.precondition=t,this.type=3,this.fieldTransforms=[]}getFieldMask(){return null}}/**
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
 */class Lw{constructor(e,t,r,i){this.batchId=e,this.localWriteTime=t,this.baseMutations=r,this.mutations=i}applyToRemoteDocument(e,t){const r=t.mutationResults;for(let i=0;i<this.mutations.length;i++){const s=this.mutations[i];s.key.isEqual(e.key)&&Ow(s,e,r[i])}}applyToLocalView(e,t){for(const r of this.baseMutations)r.key.isEqual(e.key)&&(t=vr(r,e,t,this.localWriteTime));for(const r of this.mutations)r.key.isEqual(e.key)&&(t=vr(r,e,t,this.localWriteTime));return t}applyToLocalDocumentSet(e,t){const r=fp();return this.mutations.forEach((i=>{const s=e.get(i.key),a=s.overlayedDocument;let c=this.applyToLocalView(a,s.mutatedFields);c=t.has(i.key)?null:c;const u=Ep(a,c);u!==null&&r.set(i.key,u),a.isValidDocument()||a.convertToNoDocument(q.min())})),r}keys(){return this.mutations.reduce(((e,t)=>e.add(t.key)),Y())}isEqual(e){return this.batchId===e.batchId&&Un(this.mutations,e.mutations,((t,r)=>Vh(t,r)))&&Un(this.baseMutations,e.baseMutations,((t,r)=>Vh(t,r)))}}class Fa{constructor(e,t,r,i){this.batch=e,this.commitVersion=t,this.mutationResults=r,this.docVersions=i}static from(e,t,r){X(e.mutations.length===r.length,58842,{me:e.mutations.length,fe:r.length});let i=(function(){return Aw})();const s=e.mutations;for(let a=0;a<s.length;a++)i=i.insert(s[a].key,r[a].version);return new Fa(e,t,r,i)}}/**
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
 */class Vw{constructor(e,t){this.largestBatchId=e,this.mutation=t}getKey(){return this.mutation.key}isEqual(e){return e!==null&&this.mutation===e.mutation}toString(){return`Overlay{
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
 */class Mw{constructor(e,t){this.count=e,this.unchangedNames=t}}/**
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
 */var le,Q;function wp(n){switch(n){case D.OK:return G(64938);case D.CANCELLED:case D.UNKNOWN:case D.DEADLINE_EXCEEDED:case D.RESOURCE_EXHAUSTED:case D.INTERNAL:case D.UNAVAILABLE:case D.UNAUTHENTICATED:return!1;case D.INVALID_ARGUMENT:case D.NOT_FOUND:case D.ALREADY_EXISTS:case D.PERMISSION_DENIED:case D.FAILED_PRECONDITION:case D.ABORTED:case D.OUT_OF_RANGE:case D.UNIMPLEMENTED:case D.DATA_LOSS:return!0;default:return G(15467,{code:n})}}function Ap(n){if(n===void 0)return gt("GRPC error has no .code"),D.UNKNOWN;switch(n){case le.OK:return D.OK;case le.CANCELLED:return D.CANCELLED;case le.UNKNOWN:return D.UNKNOWN;case le.DEADLINE_EXCEEDED:return D.DEADLINE_EXCEEDED;case le.RESOURCE_EXHAUSTED:return D.RESOURCE_EXHAUSTED;case le.INTERNAL:return D.INTERNAL;case le.UNAVAILABLE:return D.UNAVAILABLE;case le.UNAUTHENTICATED:return D.UNAUTHENTICATED;case le.INVALID_ARGUMENT:return D.INVALID_ARGUMENT;case le.NOT_FOUND:return D.NOT_FOUND;case le.ALREADY_EXISTS:return D.ALREADY_EXISTS;case le.PERMISSION_DENIED:return D.PERMISSION_DENIED;case le.FAILED_PRECONDITION:return D.FAILED_PRECONDITION;case le.ABORTED:return D.ABORTED;case le.OUT_OF_RANGE:return D.OUT_OF_RANGE;case le.UNIMPLEMENTED:return D.UNIMPLEMENTED;case le.DATA_LOSS:return D.DATA_LOSS;default:return G(39323,{code:n})}}(Q=le||(le={}))[Q.OK=0]="OK",Q[Q.CANCELLED=1]="CANCELLED",Q[Q.UNKNOWN=2]="UNKNOWN",Q[Q.INVALID_ARGUMENT=3]="INVALID_ARGUMENT",Q[Q.DEADLINE_EXCEEDED=4]="DEADLINE_EXCEEDED",Q[Q.NOT_FOUND=5]="NOT_FOUND",Q[Q.ALREADY_EXISTS=6]="ALREADY_EXISTS",Q[Q.PERMISSION_DENIED=7]="PERMISSION_DENIED",Q[Q.UNAUTHENTICATED=16]="UNAUTHENTICATED",Q[Q.RESOURCE_EXHAUSTED=8]="RESOURCE_EXHAUSTED",Q[Q.FAILED_PRECONDITION=9]="FAILED_PRECONDITION",Q[Q.ABORTED=10]="ABORTED",Q[Q.OUT_OF_RANGE=11]="OUT_OF_RANGE",Q[Q.UNIMPLEMENTED=12]="UNIMPLEMENTED",Q[Q.INTERNAL=13]="INTERNAL",Q[Q.UNAVAILABLE=14]="UNAVAILABLE",Q[Q.DATA_LOSS=15]="DATA_LOSS";/**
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
 */function Uw(){return new TextEncoder}/**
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
 */const xw=new Vt([4294967295,4294967295],0);function xh(n){const e=Uw().encode(n),t=new Mf;return t.update(e),new Uint8Array(t.digest())}function Fh(n){const e=new DataView(n.buffer),t=e.getUint32(0,!0),r=e.getUint32(4,!0),i=e.getUint32(8,!0),s=e.getUint32(12,!0);return[new Vt([t,r],0),new Vt([i,s],0)]}class Ba{constructor(e,t,r){if(this.bitmap=e,this.padding=t,this.hashCount=r,t<0||t>=8)throw new gr(`Invalid padding: ${t}`);if(r<0)throw new gr(`Invalid hash count: ${r}`);if(e.length>0&&this.hashCount===0)throw new gr(`Invalid hash count: ${r}`);if(e.length===0&&t!==0)throw new gr(`Invalid padding when bitmap length is 0: ${t}`);this.ge=8*e.length-t,this.pe=Vt.fromNumber(this.ge)}ye(e,t,r){let i=e.add(t.multiply(Vt.fromNumber(r)));return i.compare(xw)===1&&(i=new Vt([i.getBits(0),i.getBits(1)],0)),i.modulo(this.pe).toNumber()}we(e){return!!(this.bitmap[Math.floor(e/8)]&1<<e%8)}mightContain(e){if(this.ge===0)return!1;const t=xh(e),[r,i]=Fh(t);for(let s=0;s<this.hashCount;s++){const a=this.ye(r,i,s);if(!this.we(a))return!1}return!0}static create(e,t,r){const i=e%8==0?0:8-e%8,s=new Uint8Array(Math.ceil(e/8)),a=new Ba(s,i,t);return r.forEach((c=>a.insert(c))),a}insert(e){if(this.ge===0)return;const t=xh(e),[r,i]=Fh(t);for(let s=0;s<this.hashCount;s++){const a=this.ye(r,i,s);this.Se(a)}}Se(e){const t=Math.floor(e/8),r=e%8;this.bitmap[t]|=1<<r}}class gr extends Error{constructor(){super(...arguments),this.name="BloomFilterError"}}/**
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
 */class Cs{constructor(e,t,r,i,s){this.snapshotVersion=e,this.targetChanges=t,this.targetMismatches=r,this.documentUpdates=i,this.resolvedLimboDocuments=s}static createSynthesizedRemoteEventForCurrentChange(e,t,r){const i=new Map;return i.set(e,Wr.createSynthesizedTargetChangeForCurrentChange(e,t,r)),new Cs(q.min(),i,new se(K),_t(),Y())}}class Wr{constructor(e,t,r,i,s){this.resumeToken=e,this.current=t,this.addedDocuments=r,this.modifiedDocuments=i,this.removedDocuments=s}static createSynthesizedTargetChangeForCurrentChange(e,t,r){return new Wr(r,t,Y(),Y(),Y())}}/**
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
 */class Ui{constructor(e,t,r,i){this.be=e,this.removedTargetIds=t,this.key=r,this.De=i}}class bp{constructor(e,t){this.targetId=e,this.Ce=t}}class vp{constructor(e,t,r=Ae.EMPTY_BYTE_STRING,i=null){this.state=e,this.targetIds=t,this.resumeToken=r,this.cause=i}}class Bh{constructor(){this.ve=0,this.Fe=jh(),this.Me=Ae.EMPTY_BYTE_STRING,this.xe=!1,this.Oe=!0}get current(){return this.xe}get resumeToken(){return this.Me}get Ne(){return this.ve!==0}get Be(){return this.Oe}Le(e){e.approximateByteSize()>0&&(this.Oe=!0,this.Me=e)}ke(){let e=Y(),t=Y(),r=Y();return this.Fe.forEach(((i,s)=>{switch(s){case 0:e=e.add(i);break;case 2:t=t.add(i);break;case 1:r=r.add(i);break;default:G(38017,{changeType:s})}})),new Wr(this.Me,this.xe,e,t,r)}qe(){this.Oe=!1,this.Fe=jh()}Qe(e,t){this.Oe=!0,this.Fe=this.Fe.insert(e,t)}$e(e){this.Oe=!0,this.Fe=this.Fe.remove(e)}Ue(){this.ve+=1}Ke(){this.ve-=1,X(this.ve>=0,3241,{ve:this.ve})}We(){this.Oe=!0,this.xe=!0}}class Fw{constructor(e){this.Ge=e,this.ze=new Map,this.je=_t(),this.Je=Ri(),this.He=Ri(),this.Ye=new se(K)}Ze(e){for(const t of e.be)e.De&&e.De.isFoundDocument()?this.Xe(t,e.De):this.et(t,e.key,e.De);for(const t of e.removedTargetIds)this.et(t,e.key,e.De)}tt(e){this.forEachTarget(e,(t=>{const r=this.nt(t);switch(e.state){case 0:this.rt(t)&&r.Le(e.resumeToken);break;case 1:r.Ke(),r.Ne||r.qe(),r.Le(e.resumeToken);break;case 2:r.Ke(),r.Ne||this.removeTarget(t);break;case 3:this.rt(t)&&(r.We(),r.Le(e.resumeToken));break;case 4:this.rt(t)&&(this.it(t),r.Le(e.resumeToken));break;default:G(56790,{state:e.state})}}))}forEachTarget(e,t){e.targetIds.length>0?e.targetIds.forEach(t):this.ze.forEach(((r,i)=>{this.rt(i)&&t(i)}))}st(e){const t=e.targetId,r=e.Ce.count,i=this.ot(t);if(i){const s=i.target;if(Ko(s))if(r===0){const a=new j(s.path);this.et(t,a,Ie.newNoDocument(a,q.min()))}else X(r===1,20013,{expectedCount:r});else{const a=this._t(t);if(a!==r){const c=this.ut(e),u=c?this.ct(c,e,a):1;if(u!==0){this.it(t);const h=u===2?"TargetPurposeExistenceFilterMismatchBloom":"TargetPurposeExistenceFilterMismatch";this.Ye=this.Ye.insert(t,h)}}}}}ut(e){const t=e.Ce.unchangedNames;if(!t||!t.bits)return null;const{bits:{bitmap:r="",padding:i=0},hashCount:s=0}=t;let a,c;try{a=Bt(r).toUint8Array()}catch(u){if(u instanceof Kf)return Mn("Decoding the base64 bloom filter in existence filter failed ("+u.message+"); ignoring the bloom filter and falling back to full re-query."),null;throw u}try{c=new Ba(a,i,s)}catch(u){return Mn(u instanceof gr?"BloomFilter error: ":"Applying bloom filter failed: ",u),null}return c.ge===0?null:c}ct(e,t,r){return t.Ce.count===r-this.Pt(e,t.targetId)?0:2}Pt(e,t){const r=this.Ge.getRemoteKeysForTarget(t);let i=0;return r.forEach((s=>{const a=this.Ge.ht(),c=`projects/${a.projectId}/databases/${a.database}/documents/${s.path.canonicalString()}`;e.mightContain(c)||(this.et(t,s,null),i++)})),i}Tt(e){const t=new Map;this.ze.forEach(((s,a)=>{const c=this.ot(a);if(c){if(s.current&&Ko(c.target)){const u=new j(c.target.path);this.It(u).has(a)||this.Et(a,u)||this.et(a,u,Ie.newNoDocument(u,e))}s.Be&&(t.set(a,s.ke()),s.qe())}}));let r=Y();this.He.forEach(((s,a)=>{let c=!0;a.forEachWhile((u=>{const h=this.ot(u);return!h||h.purpose==="TargetPurposeLimboResolution"||(c=!1,!1)})),c&&(r=r.add(s))})),this.je.forEach(((s,a)=>a.setReadTime(e)));const i=new Cs(e,t,this.Ye,this.je,r);return this.je=_t(),this.Je=Ri(),this.He=Ri(),this.Ye=new se(K),i}Xe(e,t){if(!this.rt(e))return;const r=this.Et(e,t.key)?2:0;this.nt(e).Qe(t.key,r),this.je=this.je.insert(t.key,t),this.Je=this.Je.insert(t.key,this.It(t.key).add(e)),this.He=this.He.insert(t.key,this.dt(t.key).add(e))}et(e,t,r){if(!this.rt(e))return;const i=this.nt(e);this.Et(e,t)?i.Qe(t,1):i.$e(t),this.He=this.He.insert(t,this.dt(t).delete(e)),this.He=this.He.insert(t,this.dt(t).add(e)),r&&(this.je=this.je.insert(t,r))}removeTarget(e){this.ze.delete(e)}_t(e){const t=this.nt(e).ke();return this.Ge.getRemoteKeysForTarget(e).size+t.addedDocuments.size-t.removedDocuments.size}Ue(e){this.nt(e).Ue()}nt(e){let t=this.ze.get(e);return t||(t=new Bh,this.ze.set(e,t)),t}dt(e){let t=this.He.get(e);return t||(t=new me(K),this.He=this.He.insert(e,t)),t}It(e){let t=this.Je.get(e);return t||(t=new me(K),this.Je=this.Je.insert(e,t)),t}rt(e){const t=this.ot(e)!==null;return t||x("WatchChangeAggregator","Detected inactive target",e),t}ot(e){const t=this.ze.get(e);return t&&t.Ne?null:this.Ge.At(e)}it(e){this.ze.set(e,new Bh),this.Ge.getRemoteKeysForTarget(e).forEach((t=>{this.et(e,t,null)}))}Et(e,t){return this.Ge.getRemoteKeysForTarget(e).has(t)}}function Ri(){return new se(j.comparator)}function jh(){return new se(j.comparator)}const Bw={asc:"ASCENDING",desc:"DESCENDING"},jw={"<":"LESS_THAN","<=":"LESS_THAN_OR_EQUAL",">":"GREATER_THAN",">=":"GREATER_THAN_OR_EQUAL","==":"EQUAL","!=":"NOT_EQUAL","array-contains":"ARRAY_CONTAINS",in:"IN","not-in":"NOT_IN","array-contains-any":"ARRAY_CONTAINS_ANY"},Gw={and:"AND",or:"OR"};class qw{constructor(e,t){this.databaseId=e,this.useProto3Json=t}}function Jo(n,e){return n.useProto3Json||$r(e)?e:{value:e}}function as(n,e){return n.useProto3Json?`${new Date(1e3*e.seconds).toISOString().replace(/\.\d*/,"").replace("Z","")}.${("000000000"+e.nanoseconds).slice(-9)}Z`:{seconds:""+e.seconds,nanos:e.nanoseconds}}function Sp(n,e){return n.useProto3Json?e.toBase64():e.toUint8Array()}function $w(n,e){return as(n,e.toTimestamp())}function Be(n){return X(!!n,49232),q.fromTimestamp((function(t){const r=Ft(t);return new ne(r.seconds,r.nanos)})(n))}function ja(n,e){return Xo(n,e).canonicalString()}function Xo(n,e){const t=(function(i){return new Z(["projects",i.projectId,"databases",i.database])})(n).child("documents");return e===void 0?t:t.child(e)}function Rp(n){const e=Z.fromString(n);return X(Dp(e),10190,{key:e.toString()}),e}function cs(n,e){return ja(n.databaseId,e.path)}function Sr(n,e){const t=Rp(e);if(t.get(1)!==n.databaseId.projectId)throw new U(D.INVALID_ARGUMENT,"Tried to deserialize key from different project: "+t.get(1)+" vs "+n.databaseId.projectId);if(t.get(3)!==n.databaseId.database)throw new U(D.INVALID_ARGUMENT,"Tried to deserialize key from different database: "+t.get(3)+" vs "+n.databaseId.database);return new j(Cp(t))}function Pp(n,e){return ja(n.databaseId,e)}function Hw(n){const e=Rp(n);return e.length===4?Z.emptyPath():Cp(e)}function Zo(n){return new Z(["projects",n.databaseId.projectId,"databases",n.databaseId.database]).canonicalString()}function Cp(n){return X(n.length>4&&n.get(4)==="documents",29091,{key:n.toString()}),n.popFirst(5)}function Gh(n,e,t){return{name:cs(n,e),fields:t.value.mapValue.fields}}function zw(n,e){return"found"in e?(function(r,i){X(!!i.found,43571),i.found.name,i.found.updateTime;const s=Sr(r,i.found.name),a=Be(i.found.updateTime),c=i.found.createTime?Be(i.found.createTime):q.min(),u=new Oe({mapValue:{fields:i.found.fields}});return Ie.newFoundDocument(s,a,c,u)})(n,e):"missing"in e?(function(r,i){X(!!i.missing,3894),X(!!i.readTime,22933);const s=Sr(r,i.missing),a=Be(i.readTime);return Ie.newNoDocument(s,a)})(n,e):G(7234,{result:e})}function Ww(n,e){let t;if("targetChange"in e){e.targetChange;const r=(function(h){return h==="NO_CHANGE"?0:h==="ADD"?1:h==="REMOVE"?2:h==="CURRENT"?3:h==="RESET"?4:G(39313,{state:h})})(e.targetChange.targetChangeType||"NO_CHANGE"),i=e.targetChange.targetIds||[],s=(function(h,f){return h.useProto3Json?(X(f===void 0||typeof f=="string",58123),Ae.fromBase64String(f||"")):(X(f===void 0||f instanceof Buffer||f instanceof Uint8Array,16193),Ae.fromUint8Array(f||new Uint8Array))})(n,e.targetChange.resumeToken),a=e.targetChange.cause,c=a&&(function(h){const f=h.code===void 0?D.UNKNOWN:Ap(h.code);return new U(f,h.message||"")})(a);t=new vp(r,i,s,c||null)}else if("documentChange"in e){e.documentChange;const r=e.documentChange;r.document,r.document.name,r.document.updateTime;const i=Sr(n,r.document.name),s=Be(r.document.updateTime),a=r.document.createTime?Be(r.document.createTime):q.min(),c=new Oe({mapValue:{fields:r.document.fields}}),u=Ie.newFoundDocument(i,s,a,c),h=r.targetIds||[],f=r.removedTargetIds||[];t=new Ui(h,f,u.key,u)}else if("documentDelete"in e){e.documentDelete;const r=e.documentDelete;r.document;const i=Sr(n,r.document),s=r.readTime?Be(r.readTime):q.min(),a=Ie.newNoDocument(i,s),c=r.removedTargetIds||[];t=new Ui([],c,a.key,a)}else if("documentRemove"in e){e.documentRemove;const r=e.documentRemove;r.document;const i=Sr(n,r.document),s=r.removedTargetIds||[];t=new Ui([],s,i,null)}else{if(!("filter"in e))return G(11601,{Rt:e});{e.filter;const r=e.filter;r.targetId;const{count:i=0,unchangedNames:s}=r,a=new Mw(i,s),c=r.targetId;t=new bp(c,a)}}return t}function kp(n,e){let t;if(e instanceof zr)t={update:Gh(n,e.key,e.value)};else if(e instanceof xa)t={delete:cs(n,e.key)};else if(e instanceof Ht)t={update:Gh(n,e.key,e.data),updateMask:nA(e.fieldMask)};else{if(!(e instanceof Tp))return G(16599,{Vt:e.type});t={verify:cs(n,e.key)}}return e.fieldTransforms.length>0&&(t.updateTransforms=e.fieldTransforms.map((r=>(function(s,a){const c=a.transform;if(c instanceof ss)return{fieldPath:a.field.canonicalString(),setToServerValue:"REQUEST_TIME"};if(c instanceof Vr)return{fieldPath:a.field.canonicalString(),appendMissingElements:{values:c.elements}};if(c instanceof Mr)return{fieldPath:a.field.canonicalString(),removeAllFromArray:{values:c.elements}};if(c instanceof os)return{fieldPath:a.field.canonicalString(),increment:c.Ae};throw G(20930,{transform:a.transform})})(0,r)))),e.precondition.isNone||(t.currentDocument=(function(i,s){return s.updateTime!==void 0?{updateTime:$w(i,s.updateTime)}:s.exists!==void 0?{exists:s.exists}:G(27497)})(n,e.precondition)),t}function Kw(n,e){return n&&n.length>0?(X(e!==void 0,14353),n.map((t=>(function(i,s){let a=i.updateTime?Be(i.updateTime):Be(s);return a.isEqual(q.min())&&(a=Be(s)),new Nw(a,i.transformResults||[])})(t,e)))):[]}function Yw(n,e){return{documents:[Pp(n,e.path)]}}function Qw(n,e){const t={structuredQuery:{}},r=e.path;let i;e.collectionGroup!==null?(i=r,t.structuredQuery.from=[{collectionId:e.collectionGroup,allDescendants:!0}]):(i=r.popLast(),t.structuredQuery.from=[{collectionId:r.lastSegment()}]),t.parent=Pp(n,i);const s=(function(h){if(h.length!==0)return Op(Ke.create(h,"and"))})(e.filters);s&&(t.structuredQuery.where=s);const a=(function(h){if(h.length!==0)return h.map((f=>(function(g){return{field:An(g.field),direction:Zw(g.dir)}})(f)))})(e.orderBy);a&&(t.structuredQuery.orderBy=a);const c=Jo(n,e.limit);return c!==null&&(t.structuredQuery.limit=c),e.startAt&&(t.structuredQuery.startAt=(function(h){return{before:h.inclusive,values:h.position}})(e.startAt)),e.endAt&&(t.structuredQuery.endAt=(function(h){return{before:!h.inclusive,values:h.position}})(e.endAt)),{ft:t,parent:i}}function Jw(n){let e=Hw(n.parent);const t=n.structuredQuery,r=t.from?t.from.length:0;let i=null;if(r>0){X(r===1,65062);const f=t.from[0];f.allDescendants?i=f.collectionId:e=e.child(f.collectionId)}let s=[];t.where&&(s=(function(p){const g=Np(p);return g instanceof Ke&&ip(g)?g.getFilters():[g]})(t.where));let a=[];t.orderBy&&(a=(function(p){return p.map((g=>(function(R){return new is(bn(R.field),(function(b){switch(b){case"ASCENDING":return"asc";case"DESCENDING":return"desc";default:return}})(R.direction))})(g)))})(t.orderBy));let c=null;t.limit&&(c=(function(p){let g;return g=typeof p=="object"?p.value:p,$r(g)?null:g})(t.limit));let u=null;t.startAt&&(u=(function(p){const g=!!p.before,y=p.values||[];return new rs(y,g)})(t.startAt));let h=null;return t.endAt&&(h=(function(p){const g=!p.before,y=p.values||[];return new rs(y,g)})(t.endAt)),yw(e,i,a,s,c,"F",u,h)}function Xw(n,e){const t=(function(i){switch(i){case"TargetPurposeListen":return null;case"TargetPurposeExistenceFilterMismatch":return"existence-filter-mismatch";case"TargetPurposeExistenceFilterMismatchBloom":return"existence-filter-mismatch-bloom";case"TargetPurposeLimboResolution":return"limbo-document";default:return G(28987,{purpose:i})}})(e.purpose);return t==null?null:{"goog-listen-tags":t}}function Np(n){return n.unaryFilter!==void 0?(function(t){switch(t.unaryFilter.op){case"IS_NAN":const r=bn(t.unaryFilter.field);return ue.create(r,"==",{doubleValue:NaN});case"IS_NULL":const i=bn(t.unaryFilter.field);return ue.create(i,"==",{nullValue:"NULL_VALUE"});case"IS_NOT_NAN":const s=bn(t.unaryFilter.field);return ue.create(s,"!=",{doubleValue:NaN});case"IS_NOT_NULL":const a=bn(t.unaryFilter.field);return ue.create(a,"!=",{nullValue:"NULL_VALUE"});case"OPERATOR_UNSPECIFIED":return G(61313);default:return G(60726)}})(n):n.fieldFilter!==void 0?(function(t){return ue.create(bn(t.fieldFilter.field),(function(i){switch(i){case"EQUAL":return"==";case"NOT_EQUAL":return"!=";case"GREATER_THAN":return">";case"GREATER_THAN_OR_EQUAL":return">=";case"LESS_THAN":return"<";case"LESS_THAN_OR_EQUAL":return"<=";case"ARRAY_CONTAINS":return"array-contains";case"IN":return"in";case"NOT_IN":return"not-in";case"ARRAY_CONTAINS_ANY":return"array-contains-any";case"OPERATOR_UNSPECIFIED":return G(58110);default:return G(50506)}})(t.fieldFilter.op),t.fieldFilter.value)})(n):n.compositeFilter!==void 0?(function(t){return Ke.create(t.compositeFilter.filters.map((r=>Np(r))),(function(i){switch(i){case"AND":return"and";case"OR":return"or";default:return G(1026)}})(t.compositeFilter.op))})(n):G(30097,{filter:n})}function Zw(n){return Bw[n]}function eA(n){return jw[n]}function tA(n){return Gw[n]}function An(n){return{fieldPath:n.canonicalString()}}function bn(n){return we.fromServerFormat(n.fieldPath)}function Op(n){return n instanceof ue?(function(t){if(t.op==="=="){if(Ch(t.value))return{unaryFilter:{field:An(t.field),op:"IS_NAN"}};if(Ph(t.value))return{unaryFilter:{field:An(t.field),op:"IS_NULL"}}}else if(t.op==="!="){if(Ch(t.value))return{unaryFilter:{field:An(t.field),op:"IS_NOT_NAN"}};if(Ph(t.value))return{unaryFilter:{field:An(t.field),op:"IS_NOT_NULL"}}}return{fieldFilter:{field:An(t.field),op:eA(t.op),value:t.value}}})(n):n instanceof Ke?(function(t){const r=t.getFilters().map((i=>Op(i)));return r.length===1?r[0]:{compositeFilter:{op:tA(t.op),filters:r}}})(n):G(54877,{filter:n})}function nA(n){const e=[];return n.fields.forEach((t=>e.push(t.canonicalString()))),{fieldPaths:e}}function Dp(n){return n.length>=4&&n.get(0)==="projects"&&n.get(2)==="databases"}/**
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
 */class Ct{constructor(e,t,r,i,s=q.min(),a=q.min(),c=Ae.EMPTY_BYTE_STRING,u=null){this.target=e,this.targetId=t,this.purpose=r,this.sequenceNumber=i,this.snapshotVersion=s,this.lastLimboFreeSnapshotVersion=a,this.resumeToken=c,this.expectedCount=u}withSequenceNumber(e){return new Ct(this.target,this.targetId,this.purpose,e,this.snapshotVersion,this.lastLimboFreeSnapshotVersion,this.resumeToken,this.expectedCount)}withResumeToken(e,t){return new Ct(this.target,this.targetId,this.purpose,this.sequenceNumber,t,this.lastLimboFreeSnapshotVersion,e,null)}withExpectedCount(e){return new Ct(this.target,this.targetId,this.purpose,this.sequenceNumber,this.snapshotVersion,this.lastLimboFreeSnapshotVersion,this.resumeToken,e)}withLastLimboFreeSnapshotVersion(e){return new Ct(this.target,this.targetId,this.purpose,this.sequenceNumber,this.snapshotVersion,e,this.resumeToken,this.expectedCount)}}/**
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
 */class rA{constructor(e){this.yt=e}}function iA(n){const e=Jw({parent:n.parent,structuredQuery:n.structuredQuery});return n.limitType==="LAST"?Qo(e,e.limit,"L"):e}/**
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
 */class sA{constructor(){this.Cn=new oA}addToCollectionParentIndex(e,t){return this.Cn.add(t),L.resolve()}getCollectionParents(e,t){return L.resolve(this.Cn.getEntries(t))}addFieldIndex(e,t){return L.resolve()}deleteFieldIndex(e,t){return L.resolve()}deleteAllFieldIndexes(e){return L.resolve()}createTargetIndexes(e,t){return L.resolve()}getDocumentsMatchingTarget(e,t){return L.resolve(null)}getIndexType(e,t){return L.resolve(0)}getFieldIndexes(e,t){return L.resolve([])}getNextCollectionGroupToUpdate(e){return L.resolve(null)}getMinOffset(e,t){return L.resolve(xt.min())}getMinOffsetFromCollectionGroup(e,t){return L.resolve(xt.min())}updateCollectionGroup(e,t,r){return L.resolve()}updateIndexEntries(e,t){return L.resolve()}}class oA{constructor(){this.index={}}add(e){const t=e.lastSegment(),r=e.popLast(),i=this.index[t]||new me(Z.comparator),s=!i.has(r);return this.index[t]=i.add(r),s}has(e){const t=e.lastSegment(),r=e.popLast(),i=this.index[t];return i&&i.has(r)}getEntries(e){return(this.index[e]||new me(Z.comparator)).toArray()}}/**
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
 */const qh={didRun:!1,sequenceNumbersCollected:0,targetsRemoved:0,documentsRemoved:0},Lp=41943040;class Ve{static withCacheSize(e){return new Ve(e,Ve.DEFAULT_COLLECTION_PERCENTILE,Ve.DEFAULT_MAX_SEQUENCE_NUMBERS_TO_COLLECT)}constructor(e,t,r){this.cacheSizeCollectionThreshold=e,this.percentileToCollect=t,this.maximumSequenceNumbersToCollect=r}}/**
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
 */Ve.DEFAULT_COLLECTION_PERCENTILE=10,Ve.DEFAULT_MAX_SEQUENCE_NUMBERS_TO_COLLECT=1e3,Ve.DEFAULT=new Ve(Lp,Ve.DEFAULT_COLLECTION_PERCENTILE,Ve.DEFAULT_MAX_SEQUENCE_NUMBERS_TO_COLLECT),Ve.DISABLED=new Ve(-1,0,0);/**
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
 */class Bn{constructor(e){this.ar=e}next(){return this.ar+=2,this.ar}static ur(){return new Bn(0)}static cr(){return new Bn(-1)}}/**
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
 */const $h="LruGarbageCollector",aA=1048576;function Hh([n,e],[t,r]){const i=K(n,t);return i===0?K(e,r):i}class cA{constructor(e){this.Ir=e,this.buffer=new me(Hh),this.Er=0}dr(){return++this.Er}Ar(e){const t=[e,this.dr()];if(this.buffer.size<this.Ir)this.buffer=this.buffer.add(t);else{const r=this.buffer.last();Hh(t,r)<0&&(this.buffer=this.buffer.delete(r).add(t))}}get maxValue(){return this.buffer.last()[0]}}class lA{constructor(e,t,r){this.garbageCollector=e,this.asyncQueue=t,this.localStore=r,this.Rr=null}start(){this.garbageCollector.params.cacheSizeCollectionThreshold!==-1&&this.Vr(6e4)}stop(){this.Rr&&(this.Rr.cancel(),this.Rr=null)}get started(){return this.Rr!==null}Vr(e){x($h,`Garbage collection scheduled in ${e}ms`),this.Rr=this.asyncQueue.enqueueAfterDelay("lru_garbage_collection",e,(async()=>{this.Rr=null;try{await this.localStore.collectGarbage(this.garbageCollector)}catch(t){Wn(t)?x($h,"Ignoring IndexedDB error during garbage collection: ",t):await zn(t)}await this.Vr(3e5)}))}}class uA{constructor(e,t){this.mr=e,this.params=t}calculateTargetCount(e,t){return this.mr.gr(e).next((r=>Math.floor(t/100*r)))}nthSequenceNumber(e,t){if(t===0)return L.resolve(ws.ce);const r=new cA(t);return this.mr.forEachTarget(e,(i=>r.Ar(i.sequenceNumber))).next((()=>this.mr.pr(e,(i=>r.Ar(i))))).next((()=>r.maxValue))}removeTargets(e,t,r){return this.mr.removeTargets(e,t,r)}removeOrphanedDocuments(e,t){return this.mr.removeOrphanedDocuments(e,t)}collect(e,t){return this.params.cacheSizeCollectionThreshold===-1?(x("LruGarbageCollector","Garbage collection skipped; disabled"),L.resolve(qh)):this.getCacheSize(e).next((r=>r<this.params.cacheSizeCollectionThreshold?(x("LruGarbageCollector",`Garbage collection skipped; Cache size ${r} is lower than threshold ${this.params.cacheSizeCollectionThreshold}`),qh):this.yr(e,t)))}getCacheSize(e){return this.mr.getCacheSize(e)}yr(e,t){let r,i,s,a,c,u,h;const f=Date.now();return this.calculateTargetCount(e,this.params.percentileToCollect).next((p=>(p>this.params.maximumSequenceNumbersToCollect?(x("LruGarbageCollector",`Capping sequence numbers to collect down to the maximum of ${this.params.maximumSequenceNumbersToCollect} from ${p}`),i=this.params.maximumSequenceNumbersToCollect):i=p,a=Date.now(),this.nthSequenceNumber(e,i)))).next((p=>(r=p,c=Date.now(),this.removeTargets(e,r,t)))).next((p=>(s=p,u=Date.now(),this.removeOrphanedDocuments(e,r)))).next((p=>(h=Date.now(),Tn()<=W.DEBUG&&x("LruGarbageCollector",`LRU Garbage Collection
	Counted targets in ${a-f}ms
	Determined least recently used ${i} in `+(c-a)+`ms
	Removed ${s} targets in `+(u-c)+`ms
	Removed ${p} documents in `+(h-u)+`ms
Total Duration: ${h-f}ms`),L.resolve({didRun:!0,sequenceNumbersCollected:i,targetsRemoved:s,documentsRemoved:p}))))}}function hA(n,e){return new uA(n,e)}/**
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
 */class dA{constructor(){this.changes=new dn((e=>e.toString()),((e,t)=>e.isEqual(t))),this.changesApplied=!1}addEntry(e){this.assertNotApplied(),this.changes.set(e.key,e)}removeEntry(e,t){this.assertNotApplied(),this.changes.set(e,Ie.newInvalidDocument(e).setReadTime(t))}getEntry(e,t){this.assertNotApplied();const r=this.changes.get(t);return r!==void 0?L.resolve(r):this.getFromCache(e,t)}getEntries(e,t){return this.getAllFromCache(e,t)}apply(e){return this.assertNotApplied(),this.changesApplied=!0,this.applyChanges(e)}assertNotApplied(){}}/**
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
 */class fA{constructor(e,t){this.overlayedDocument=e,this.mutatedFields=t}}/**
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
 */class pA{constructor(e,t,r,i){this.remoteDocumentCache=e,this.mutationQueue=t,this.documentOverlayCache=r,this.indexManager=i}getDocument(e,t){let r=null;return this.documentOverlayCache.getOverlay(e,t).next((i=>(r=i,this.remoteDocumentCache.getEntry(e,t)))).next((i=>(r!==null&&vr(r.mutation,i,xe.empty(),ne.now()),i)))}getDocuments(e,t){return this.remoteDocumentCache.getEntries(e,t).next((r=>this.getLocalViewOfDocuments(e,r,Y()).next((()=>r))))}getLocalViewOfDocuments(e,t,r=Y()){const i=nn();return this.populateOverlays(e,i,t).next((()=>this.computeViews(e,t,i,r).next((s=>{let a=mr();return s.forEach(((c,u)=>{a=a.insert(c,u.overlayedDocument)})),a}))))}getOverlayedDocuments(e,t){const r=nn();return this.populateOverlays(e,r,t).next((()=>this.computeViews(e,t,r,Y())))}populateOverlays(e,t,r){const i=[];return r.forEach((s=>{t.has(s)||i.push(s)})),this.documentOverlayCache.getOverlays(e,i).next((s=>{s.forEach(((a,c)=>{t.set(a,c)}))}))}computeViews(e,t,r,i){let s=_t();const a=br(),c=(function(){return br()})();return t.forEach(((u,h)=>{const f=r.get(h.key);i.has(h.key)&&(f===void 0||f.mutation instanceof Ht)?s=s.insert(h.key,h):f!==void 0?(a.set(h.key,f.mutation.getFieldMask()),vr(f.mutation,h,f.mutation.getFieldMask(),ne.now())):a.set(h.key,xe.empty())})),this.recalculateAndSaveOverlays(e,s).next((u=>(u.forEach(((h,f)=>a.set(h,f))),t.forEach(((h,f)=>c.set(h,new fA(f,a.get(h)??null)))),c)))}recalculateAndSaveOverlays(e,t){const r=br();let i=new se(((a,c)=>a-c)),s=Y();return this.mutationQueue.getAllMutationBatchesAffectingDocumentKeys(e,t).next((a=>{for(const c of a)c.keys().forEach((u=>{const h=t.get(u);if(h===null)return;let f=r.get(u)||xe.empty();f=c.applyToLocalView(h,f),r.set(u,f);const p=(i.get(c.batchId)||Y()).add(u);i=i.insert(c.batchId,p)}))})).next((()=>{const a=[],c=i.getReverseIterator();for(;c.hasNext();){const u=c.getNext(),h=u.key,f=u.value,p=fp();f.forEach((g=>{if(!s.has(g)){const y=Ep(t.get(g),r.get(g));y!==null&&p.set(g,y),s=s.add(g)}})),a.push(this.documentOverlayCache.saveOverlays(e,h,p))}return L.waitFor(a)})).next((()=>r))}recalculateAndSaveOverlaysForDocumentKeys(e,t){return this.remoteDocumentCache.getEntries(e,t).next((r=>this.recalculateAndSaveOverlays(e,r)))}getDocumentsMatchingQuery(e,t,r,i){return(function(a){return j.isDocumentKey(a.path)&&a.collectionGroup===null&&a.filters.length===0})(t)?this.getDocumentsMatchingDocumentQuery(e,t.path):cp(t)?this.getDocumentsMatchingCollectionGroupQuery(e,t,r,i):this.getDocumentsMatchingCollectionQuery(e,t,r,i)}getNextDocuments(e,t,r,i){return this.remoteDocumentCache.getAllFromCollectionGroup(e,t,r,i).next((s=>{const a=i-s.size>0?this.documentOverlayCache.getOverlaysForCollectionGroup(e,t,r.largestBatchId,i-s.size):L.resolve(nn());let c=Nr,u=s;return a.next((h=>L.forEach(h,((f,p)=>(c<p.largestBatchId&&(c=p.largestBatchId),s.get(f)?L.resolve():this.remoteDocumentCache.getEntry(e,f).next((g=>{u=u.insert(f,g)}))))).next((()=>this.populateOverlays(e,h,s))).next((()=>this.computeViews(e,u,h,Y()))).next((f=>({batchId:c,changes:dp(f)})))))}))}getDocumentsMatchingDocumentQuery(e,t){return this.getDocument(e,new j(t)).next((r=>{let i=mr();return r.isFoundDocument()&&(i=i.insert(r.key,r)),i}))}getDocumentsMatchingCollectionGroupQuery(e,t,r,i){const s=t.collectionGroup;let a=mr();return this.indexManager.getCollectionParents(e,s).next((c=>L.forEach(c,(u=>{const h=(function(p,g){return new Hr(g,null,p.explicitOrderBy.slice(),p.filters.slice(),p.limit,p.limitType,p.startAt,p.endAt)})(t,u.child(s));return this.getDocumentsMatchingCollectionQuery(e,h,r,i).next((f=>{f.forEach(((p,g)=>{a=a.insert(p,g)}))}))})).next((()=>a))))}getDocumentsMatchingCollectionQuery(e,t,r,i){let s;return this.documentOverlayCache.getOverlaysForCollection(e,t.path,r.largestBatchId).next((a=>(s=a,this.remoteDocumentCache.getDocumentsMatchingQuery(e,t,r,s,i)))).next((a=>{s.forEach(((u,h)=>{const f=h.getKey();a.get(f)===null&&(a=a.insert(f,Ie.newInvalidDocument(f)))}));let c=mr();return a.forEach(((u,h)=>{const f=s.get(u);f!==void 0&&vr(f.mutation,h,xe.empty(),ne.now()),Ss(t,h)&&(c=c.insert(u,h))})),c}))}}/**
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
 */class mA{constructor(e){this.serializer=e,this.Lr=new Map,this.kr=new Map}getBundleMetadata(e,t){return L.resolve(this.Lr.get(t))}saveBundleMetadata(e,t){return this.Lr.set(t.id,(function(i){return{id:i.id,version:i.version,createTime:Be(i.createTime)}})(t)),L.resolve()}getNamedQuery(e,t){return L.resolve(this.kr.get(t))}saveNamedQuery(e,t){return this.kr.set(t.name,(function(i){return{name:i.name,query:iA(i.bundledQuery),readTime:Be(i.readTime)}})(t)),L.resolve()}}/**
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
 */class gA{constructor(){this.overlays=new se(j.comparator),this.qr=new Map}getOverlay(e,t){return L.resolve(this.overlays.get(t))}getOverlays(e,t){const r=nn();return L.forEach(t,(i=>this.getOverlay(e,i).next((s=>{s!==null&&r.set(i,s)})))).next((()=>r))}saveOverlays(e,t,r){return r.forEach(((i,s)=>{this.St(e,t,s)})),L.resolve()}removeOverlaysForBatchId(e,t,r){const i=this.qr.get(r);return i!==void 0&&(i.forEach((s=>this.overlays=this.overlays.remove(s))),this.qr.delete(r)),L.resolve()}getOverlaysForCollection(e,t,r){const i=nn(),s=t.length+1,a=new j(t.child("")),c=this.overlays.getIteratorFrom(a);for(;c.hasNext();){const u=c.getNext().value,h=u.getKey();if(!t.isPrefixOf(h.path))break;h.path.length===s&&u.largestBatchId>r&&i.set(u.getKey(),u)}return L.resolve(i)}getOverlaysForCollectionGroup(e,t,r,i){let s=new se(((h,f)=>h-f));const a=this.overlays.getIterator();for(;a.hasNext();){const h=a.getNext().value;if(h.getKey().getCollectionGroup()===t&&h.largestBatchId>r){let f=s.get(h.largestBatchId);f===null&&(f=nn(),s=s.insert(h.largestBatchId,f)),f.set(h.getKey(),h)}}const c=nn(),u=s.getIterator();for(;u.hasNext()&&(u.getNext().value.forEach(((h,f)=>c.set(h,f))),!(c.size()>=i)););return L.resolve(c)}St(e,t,r){const i=this.overlays.get(r.key);if(i!==null){const a=this.qr.get(i.largestBatchId).delete(r.key);this.qr.set(i.largestBatchId,a)}this.overlays=this.overlays.insert(r.key,new Vw(t,r));let s=this.qr.get(t);s===void 0&&(s=Y(),this.qr.set(t,s)),this.qr.set(t,s.add(r.key))}}/**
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
 */class _A{constructor(){this.sessionToken=Ae.EMPTY_BYTE_STRING}getSessionToken(e){return L.resolve(this.sessionToken)}setSessionToken(e,t){return this.sessionToken=t,L.resolve()}}/**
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
 */class Ga{constructor(){this.Qr=new me(Ee.$r),this.Ur=new me(Ee.Kr)}isEmpty(){return this.Qr.isEmpty()}addReference(e,t){const r=new Ee(e,t);this.Qr=this.Qr.add(r),this.Ur=this.Ur.add(r)}Wr(e,t){e.forEach((r=>this.addReference(r,t)))}removeReference(e,t){this.Gr(new Ee(e,t))}zr(e,t){e.forEach((r=>this.removeReference(r,t)))}jr(e){const t=new j(new Z([])),r=new Ee(t,e),i=new Ee(t,e+1),s=[];return this.Ur.forEachInRange([r,i],(a=>{this.Gr(a),s.push(a.key)})),s}Jr(){this.Qr.forEach((e=>this.Gr(e)))}Gr(e){this.Qr=this.Qr.delete(e),this.Ur=this.Ur.delete(e)}Hr(e){const t=new j(new Z([])),r=new Ee(t,e),i=new Ee(t,e+1);let s=Y();return this.Ur.forEachInRange([r,i],(a=>{s=s.add(a.key)})),s}containsKey(e){const t=new Ee(e,0),r=this.Qr.firstAfterOrEqual(t);return r!==null&&e.isEqual(r.key)}}class Ee{constructor(e,t){this.key=e,this.Yr=t}static $r(e,t){return j.comparator(e.key,t.key)||K(e.Yr,t.Yr)}static Kr(e,t){return K(e.Yr,t.Yr)||j.comparator(e.key,t.key)}}/**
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
 */class yA{constructor(e,t){this.indexManager=e,this.referenceDelegate=t,this.mutationQueue=[],this.tr=1,this.Zr=new me(Ee.$r)}checkEmpty(e){return L.resolve(this.mutationQueue.length===0)}addMutationBatch(e,t,r,i){const s=this.tr;this.tr++,this.mutationQueue.length>0&&this.mutationQueue[this.mutationQueue.length-1];const a=new Lw(s,t,r,i);this.mutationQueue.push(a);for(const c of i)this.Zr=this.Zr.add(new Ee(c.key,s)),this.indexManager.addToCollectionParentIndex(e,c.key.path.popLast());return L.resolve(a)}lookupMutationBatch(e,t){return L.resolve(this.Xr(t))}getNextMutationBatchAfterBatchId(e,t){const r=t+1,i=this.ei(r),s=i<0?0:i;return L.resolve(this.mutationQueue.length>s?this.mutationQueue[s]:null)}getHighestUnacknowledgedBatchId(){return L.resolve(this.mutationQueue.length===0?Oa:this.tr-1)}getAllMutationBatches(e){return L.resolve(this.mutationQueue.slice())}getAllMutationBatchesAffectingDocumentKey(e,t){const r=new Ee(t,0),i=new Ee(t,Number.POSITIVE_INFINITY),s=[];return this.Zr.forEachInRange([r,i],(a=>{const c=this.Xr(a.Yr);s.push(c)})),L.resolve(s)}getAllMutationBatchesAffectingDocumentKeys(e,t){let r=new me(K);return t.forEach((i=>{const s=new Ee(i,0),a=new Ee(i,Number.POSITIVE_INFINITY);this.Zr.forEachInRange([s,a],(c=>{r=r.add(c.Yr)}))})),L.resolve(this.ti(r))}getAllMutationBatchesAffectingQuery(e,t){const r=t.path,i=r.length+1;let s=r;j.isDocumentKey(s)||(s=s.child(""));const a=new Ee(new j(s),0);let c=new me(K);return this.Zr.forEachWhile((u=>{const h=u.key.path;return!!r.isPrefixOf(h)&&(h.length===i&&(c=c.add(u.Yr)),!0)}),a),L.resolve(this.ti(c))}ti(e){const t=[];return e.forEach((r=>{const i=this.Xr(r);i!==null&&t.push(i)})),t}removeMutationBatch(e,t){X(this.ni(t.batchId,"removed")===0,55003),this.mutationQueue.shift();let r=this.Zr;return L.forEach(t.mutations,(i=>{const s=new Ee(i.key,t.batchId);return r=r.delete(s),this.referenceDelegate.markPotentiallyOrphaned(e,i.key)})).next((()=>{this.Zr=r}))}ir(e){}containsKey(e,t){const r=new Ee(t,0),i=this.Zr.firstAfterOrEqual(r);return L.resolve(t.isEqual(i&&i.key))}performConsistencyCheck(e){return this.mutationQueue.length,L.resolve()}ni(e,t){return this.ei(e)}ei(e){return this.mutationQueue.length===0?0:e-this.mutationQueue[0].batchId}Xr(e){const t=this.ei(e);return t<0||t>=this.mutationQueue.length?null:this.mutationQueue[t]}}/**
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
 */class EA{constructor(e){this.ri=e,this.docs=(function(){return new se(j.comparator)})(),this.size=0}setIndexManager(e){this.indexManager=e}addEntry(e,t){const r=t.key,i=this.docs.get(r),s=i?i.size:0,a=this.ri(t);return this.docs=this.docs.insert(r,{document:t.mutableCopy(),size:a}),this.size+=a-s,this.indexManager.addToCollectionParentIndex(e,r.path.popLast())}removeEntry(e){const t=this.docs.get(e);t&&(this.docs=this.docs.remove(e),this.size-=t.size)}getEntry(e,t){const r=this.docs.get(t);return L.resolve(r?r.document.mutableCopy():Ie.newInvalidDocument(t))}getEntries(e,t){let r=_t();return t.forEach((i=>{const s=this.docs.get(i);r=r.insert(i,s?s.document.mutableCopy():Ie.newInvalidDocument(i))})),L.resolve(r)}getDocumentsMatchingQuery(e,t,r,i){let s=_t();const a=t.path,c=new j(a.child("__id-9223372036854775808__")),u=this.docs.getIteratorFrom(c);for(;u.hasNext();){const{key:h,value:{document:f}}=u.getNext();if(!a.isPrefixOf(h.path))break;h.path.length>a.length+1||QT(YT(f),r)<=0||(i.has(f.key)||Ss(t,f))&&(s=s.insert(f.key,f.mutableCopy()))}return L.resolve(s)}getAllFromCollectionGroup(e,t,r,i){G(9500)}ii(e,t){return L.forEach(this.docs,(r=>t(r)))}newChangeBuffer(e){return new IA(this)}getSize(e){return L.resolve(this.size)}}class IA extends dA{constructor(e){super(),this.Nr=e}applyChanges(e){const t=[];return this.changes.forEach(((r,i)=>{i.isValidDocument()?t.push(this.Nr.addEntry(e,i)):this.Nr.removeEntry(r)})),L.waitFor(t)}getFromCache(e,t){return this.Nr.getEntry(e,t)}getAllFromCache(e,t){return this.Nr.getEntries(e,t)}}/**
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
 */class TA{constructor(e){this.persistence=e,this.si=new dn((t=>Va(t)),Ma),this.lastRemoteSnapshotVersion=q.min(),this.highestTargetId=0,this.oi=0,this._i=new Ga,this.targetCount=0,this.ai=Bn.ur()}forEachTarget(e,t){return this.si.forEach(((r,i)=>t(i))),L.resolve()}getLastRemoteSnapshotVersion(e){return L.resolve(this.lastRemoteSnapshotVersion)}getHighestSequenceNumber(e){return L.resolve(this.oi)}allocateTargetId(e){return this.highestTargetId=this.ai.next(),L.resolve(this.highestTargetId)}setTargetsMetadata(e,t,r){return r&&(this.lastRemoteSnapshotVersion=r),t>this.oi&&(this.oi=t),L.resolve()}Pr(e){this.si.set(e.target,e);const t=e.targetId;t>this.highestTargetId&&(this.ai=new Bn(t),this.highestTargetId=t),e.sequenceNumber>this.oi&&(this.oi=e.sequenceNumber)}addTargetData(e,t){return this.Pr(t),this.targetCount+=1,L.resolve()}updateTargetData(e,t){return this.Pr(t),L.resolve()}removeTargetData(e,t){return this.si.delete(t.target),this._i.jr(t.targetId),this.targetCount-=1,L.resolve()}removeTargets(e,t,r){let i=0;const s=[];return this.si.forEach(((a,c)=>{c.sequenceNumber<=t&&r.get(c.targetId)===null&&(this.si.delete(a),s.push(this.removeMatchingKeysForTargetId(e,c.targetId)),i++)})),L.waitFor(s).next((()=>i))}getTargetCount(e){return L.resolve(this.targetCount)}getTargetData(e,t){const r=this.si.get(t)||null;return L.resolve(r)}addMatchingKeys(e,t,r){return this._i.Wr(t,r),L.resolve()}removeMatchingKeys(e,t,r){this._i.zr(t,r);const i=this.persistence.referenceDelegate,s=[];return i&&t.forEach((a=>{s.push(i.markPotentiallyOrphaned(e,a))})),L.waitFor(s)}removeMatchingKeysForTargetId(e,t){return this._i.jr(t),L.resolve()}getMatchingKeysForTargetId(e,t){const r=this._i.Hr(t);return L.resolve(r)}containsKey(e,t){return L.resolve(this._i.containsKey(t))}}/**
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
 */class Vp{constructor(e,t){this.ui={},this.overlays={},this.ci=new ws(0),this.li=!1,this.li=!0,this.hi=new _A,this.referenceDelegate=e(this),this.Pi=new TA(this),this.indexManager=new sA,this.remoteDocumentCache=(function(i){return new EA(i)})((r=>this.referenceDelegate.Ti(r))),this.serializer=new rA(t),this.Ii=new mA(this.serializer)}start(){return Promise.resolve()}shutdown(){return this.li=!1,Promise.resolve()}get started(){return this.li}setDatabaseDeletedListener(){}setNetworkEnabled(){}getIndexManager(e){return this.indexManager}getDocumentOverlayCache(e){let t=this.overlays[e.toKey()];return t||(t=new gA,this.overlays[e.toKey()]=t),t}getMutationQueue(e,t){let r=this.ui[e.toKey()];return r||(r=new yA(t,this.referenceDelegate),this.ui[e.toKey()]=r),r}getGlobalsCache(){return this.hi}getTargetCache(){return this.Pi}getRemoteDocumentCache(){return this.remoteDocumentCache}getBundleCache(){return this.Ii}runTransaction(e,t,r){x("MemoryPersistence","Starting transaction:",e);const i=new wA(this.ci.next());return this.referenceDelegate.Ei(),r(i).next((s=>this.referenceDelegate.di(i).next((()=>s)))).toPromise().then((s=>(i.raiseOnCommittedEvent(),s)))}Ai(e,t){return L.or(Object.values(this.ui).map((r=>()=>r.containsKey(e,t))))}}class wA extends XT{constructor(e){super(),this.currentSequenceNumber=e}}class qa{constructor(e){this.persistence=e,this.Ri=new Ga,this.Vi=null}static mi(e){return new qa(e)}get fi(){if(this.Vi)return this.Vi;throw G(60996)}addReference(e,t,r){return this.Ri.addReference(r,t),this.fi.delete(r.toString()),L.resolve()}removeReference(e,t,r){return this.Ri.removeReference(r,t),this.fi.add(r.toString()),L.resolve()}markPotentiallyOrphaned(e,t){return this.fi.add(t.toString()),L.resolve()}removeTarget(e,t){this.Ri.jr(t.targetId).forEach((i=>this.fi.add(i.toString())));const r=this.persistence.getTargetCache();return r.getMatchingKeysForTargetId(e,t.targetId).next((i=>{i.forEach((s=>this.fi.add(s.toString())))})).next((()=>r.removeTargetData(e,t)))}Ei(){this.Vi=new Set}di(e){const t=this.persistence.getRemoteDocumentCache().newChangeBuffer();return L.forEach(this.fi,(r=>{const i=j.fromPath(r);return this.gi(e,i).next((s=>{s||t.removeEntry(i,q.min())}))})).next((()=>(this.Vi=null,t.apply(e))))}updateLimboDocument(e,t){return this.gi(e,t).next((r=>{r?this.fi.delete(t.toString()):this.fi.add(t.toString())}))}Ti(e){return 0}gi(e,t){return L.or([()=>L.resolve(this.Ri.containsKey(t)),()=>this.persistence.getTargetCache().containsKey(e,t),()=>this.persistence.Ai(e,t)])}}class ls{constructor(e,t){this.persistence=e,this.pi=new dn((r=>tw(r.path)),((r,i)=>r.isEqual(i))),this.garbageCollector=hA(this,t)}static mi(e,t){return new ls(e,t)}Ei(){}di(e){return L.resolve()}forEachTarget(e,t){return this.persistence.getTargetCache().forEachTarget(e,t)}gr(e){const t=this.wr(e);return this.persistence.getTargetCache().getTargetCount(e).next((r=>t.next((i=>r+i))))}wr(e){let t=0;return this.pr(e,(r=>{t++})).next((()=>t))}pr(e,t){return L.forEach(this.pi,((r,i)=>this.br(e,r,i).next((s=>s?L.resolve():t(i)))))}removeTargets(e,t,r){return this.persistence.getTargetCache().removeTargets(e,t,r)}removeOrphanedDocuments(e,t){let r=0;const i=this.persistence.getRemoteDocumentCache(),s=i.newChangeBuffer();return i.ii(e,(a=>this.br(e,a,t).next((c=>{c||(r++,s.removeEntry(a,q.min()))})))).next((()=>s.apply(e))).next((()=>r))}markPotentiallyOrphaned(e,t){return this.pi.set(t,e.currentSequenceNumber),L.resolve()}removeTarget(e,t){const r=t.withSequenceNumber(e.currentSequenceNumber);return this.persistence.getTargetCache().updateTargetData(e,r)}addReference(e,t,r){return this.pi.set(r,e.currentSequenceNumber),L.resolve()}removeReference(e,t,r){return this.pi.set(r,e.currentSequenceNumber),L.resolve()}updateLimboDocument(e,t){return this.pi.set(t,e.currentSequenceNumber),L.resolve()}Ti(e){let t=e.key.toString().length;return e.isFoundDocument()&&(t+=Li(e.data.value)),t}br(e,t,r){return L.or([()=>this.persistence.Ai(e,t),()=>this.persistence.getTargetCache().containsKey(e,t),()=>{const i=this.pi.get(t);return L.resolve(i!==void 0&&i>r)}])}getCacheSize(e){return this.persistence.getRemoteDocumentCache().getSize(e)}}/**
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
 */class $a{constructor(e,t,r,i){this.targetId=e,this.fromCache=t,this.Es=r,this.ds=i}static As(e,t){let r=Y(),i=Y();for(const s of t.docChanges)switch(s.type){case 0:r=r.add(s.doc.key);break;case 1:i=i.add(s.doc.key)}return new $a(e,t.fromCache,r,i)}}/**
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
 */class AA{constructor(){this._documentReadCount=0}get documentReadCount(){return this._documentReadCount}incrementDocumentReadCount(e){this._documentReadCount+=e}}/**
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
 */class bA{constructor(){this.Rs=!1,this.Vs=!1,this.fs=100,this.gs=(function(){return Iy()?8:ZT(Pe())>0?6:4})()}initialize(e,t){this.ps=e,this.indexManager=t,this.Rs=!0}getDocumentsMatchingQuery(e,t,r,i){const s={result:null};return this.ys(e,t).next((a=>{s.result=a})).next((()=>{if(!s.result)return this.ws(e,t,i,r).next((a=>{s.result=a}))})).next((()=>{if(s.result)return;const a=new AA;return this.Ss(e,t,a).next((c=>{if(s.result=c,this.Vs)return this.bs(e,t,a,c.size)}))})).next((()=>s.result))}bs(e,t,r,i){return r.documentReadCount<this.fs?(Tn()<=W.DEBUG&&x("QueryEngine","SDK will not create cache indexes for query:",wn(t),"since it only creates cache indexes for collection contains","more than or equal to",this.fs,"documents"),L.resolve()):(Tn()<=W.DEBUG&&x("QueryEngine","Query:",wn(t),"scans",r.documentReadCount,"local documents and returns",i,"documents as results."),r.documentReadCount>this.gs*i?(Tn()<=W.DEBUG&&x("QueryEngine","The SDK decides to create cache indexes for query:",wn(t),"as using cache indexes may help improve performance."),this.indexManager.createTargetIndexes(e,et(t))):L.resolve())}ys(e,t){if(Dh(t))return L.resolve(null);let r=et(t);return this.indexManager.getIndexType(e,r).next((i=>i===0?null:(t.limit!==null&&i===1&&(t=Qo(t,null,"F"),r=et(t)),this.indexManager.getDocumentsMatchingTarget(e,r).next((s=>{const a=Y(...s);return this.ps.getDocuments(e,a).next((c=>this.indexManager.getMinOffset(e,r).next((u=>{const h=this.Ds(t,c);return this.Cs(t,h,a,u.readTime)?this.ys(e,Qo(t,null,"F")):this.vs(e,h,t,u)}))))})))))}ws(e,t,r,i){return Dh(t)||i.isEqual(q.min())?L.resolve(null):this.ps.getDocuments(e,r).next((s=>{const a=this.Ds(t,s);return this.Cs(t,a,r,i)?L.resolve(null):(Tn()<=W.DEBUG&&x("QueryEngine","Re-using previous result from %s to execute query: %s",i.toString(),wn(t)),this.vs(e,a,t,KT(i,Nr)).next((c=>c)))}))}Ds(e,t){let r=new me(up(e));return t.forEach(((i,s)=>{Ss(e,s)&&(r=r.add(s))})),r}Cs(e,t,r,i){if(e.limit===null)return!1;if(r.size!==t.size)return!0;const s=e.limitType==="F"?t.last():t.first();return!!s&&(s.hasPendingWrites||s.version.compareTo(i)>0)}Ss(e,t,r){return Tn()<=W.DEBUG&&x("QueryEngine","Using full collection scan to execute query:",wn(t)),this.ps.getDocumentsMatchingQuery(e,t,xt.min(),r)}vs(e,t,r,i){return this.ps.getDocumentsMatchingQuery(e,r,i).next((s=>(t.forEach((a=>{s=s.insert(a.key,a)})),s)))}}/**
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
 */const Ha="LocalStore",vA=3e8;class SA{constructor(e,t,r,i){this.persistence=e,this.Fs=t,this.serializer=i,this.Ms=new se(K),this.xs=new dn((s=>Va(s)),Ma),this.Os=new Map,this.Ns=e.getRemoteDocumentCache(),this.Pi=e.getTargetCache(),this.Ii=e.getBundleCache(),this.Bs(r)}Bs(e){this.documentOverlayCache=this.persistence.getDocumentOverlayCache(e),this.indexManager=this.persistence.getIndexManager(e),this.mutationQueue=this.persistence.getMutationQueue(e,this.indexManager),this.localDocuments=new pA(this.Ns,this.mutationQueue,this.documentOverlayCache,this.indexManager),this.Ns.setIndexManager(this.indexManager),this.Fs.initialize(this.localDocuments,this.indexManager)}collectGarbage(e){return this.persistence.runTransaction("Collect garbage","readwrite-primary",(t=>e.collect(t,this.Ms)))}}function RA(n,e,t,r){return new SA(n,e,t,r)}async function Mp(n,e){const t=H(n);return await t.persistence.runTransaction("Handle user change","readonly",(r=>{let i;return t.mutationQueue.getAllMutationBatches(r).next((s=>(i=s,t.Bs(e),t.mutationQueue.getAllMutationBatches(r)))).next((s=>{const a=[],c=[];let u=Y();for(const h of i){a.push(h.batchId);for(const f of h.mutations)u=u.add(f.key)}for(const h of s){c.push(h.batchId);for(const f of h.mutations)u=u.add(f.key)}return t.localDocuments.getDocuments(r,u).next((h=>({Ls:h,removedBatchIds:a,addedBatchIds:c})))}))}))}function PA(n,e){const t=H(n);return t.persistence.runTransaction("Acknowledge batch","readwrite-primary",(r=>{const i=e.batch.keys(),s=t.Ns.newChangeBuffer({trackRemovals:!0});return(function(c,u,h,f){const p=h.batch,g=p.keys();let y=L.resolve();return g.forEach((R=>{y=y.next((()=>f.getEntry(u,R))).next((P=>{const b=h.docVersions.get(R);X(b!==null,48541),P.version.compareTo(b)<0&&(p.applyToRemoteDocument(P,h),P.isValidDocument()&&(P.setReadTime(h.commitVersion),f.addEntry(P)))}))})),y.next((()=>c.mutationQueue.removeMutationBatch(u,p)))})(t,r,e,s).next((()=>s.apply(r))).next((()=>t.mutationQueue.performConsistencyCheck(r))).next((()=>t.documentOverlayCache.removeOverlaysForBatchId(r,i,e.batch.batchId))).next((()=>t.localDocuments.recalculateAndSaveOverlaysForDocumentKeys(r,(function(c){let u=Y();for(let h=0;h<c.mutationResults.length;++h)c.mutationResults[h].transformResults.length>0&&(u=u.add(c.batch.mutations[h].key));return u})(e)))).next((()=>t.localDocuments.getDocuments(r,i)))}))}function Up(n){const e=H(n);return e.persistence.runTransaction("Get last remote snapshot version","readonly",(t=>e.Pi.getLastRemoteSnapshotVersion(t)))}function CA(n,e){const t=H(n),r=e.snapshotVersion;let i=t.Ms;return t.persistence.runTransaction("Apply remote event","readwrite-primary",(s=>{const a=t.Ns.newChangeBuffer({trackRemovals:!0});i=t.Ms;const c=[];e.targetChanges.forEach(((f,p)=>{const g=i.get(p);if(!g)return;c.push(t.Pi.removeMatchingKeys(s,f.removedDocuments,p).next((()=>t.Pi.addMatchingKeys(s,f.addedDocuments,p))));let y=g.withSequenceNumber(s.currentSequenceNumber);e.targetMismatches.get(p)!==null?y=y.withResumeToken(Ae.EMPTY_BYTE_STRING,q.min()).withLastLimboFreeSnapshotVersion(q.min()):f.resumeToken.approximateByteSize()>0&&(y=y.withResumeToken(f.resumeToken,r)),i=i.insert(p,y),(function(P,b,O){return P.resumeToken.approximateByteSize()===0||b.snapshotVersion.toMicroseconds()-P.snapshotVersion.toMicroseconds()>=vA?!0:O.addedDocuments.size+O.modifiedDocuments.size+O.removedDocuments.size>0})(g,y,f)&&c.push(t.Pi.updateTargetData(s,y))}));let u=_t(),h=Y();if(e.documentUpdates.forEach((f=>{e.resolvedLimboDocuments.has(f)&&c.push(t.persistence.referenceDelegate.updateLimboDocument(s,f))})),c.push(kA(s,a,e.documentUpdates).next((f=>{u=f.ks,h=f.qs}))),!r.isEqual(q.min())){const f=t.Pi.getLastRemoteSnapshotVersion(s).next((p=>t.Pi.setTargetsMetadata(s,s.currentSequenceNumber,r)));c.push(f)}return L.waitFor(c).next((()=>a.apply(s))).next((()=>t.localDocuments.getLocalViewOfDocuments(s,u,h))).next((()=>u))})).then((s=>(t.Ms=i,s)))}function kA(n,e,t){let r=Y(),i=Y();return t.forEach((s=>r=r.add(s))),e.getEntries(n,r).next((s=>{let a=_t();return t.forEach(((c,u)=>{const h=s.get(c);u.isFoundDocument()!==h.isFoundDocument()&&(i=i.add(c)),u.isNoDocument()&&u.version.isEqual(q.min())?(e.removeEntry(c,u.readTime),a=a.insert(c,u)):!h.isValidDocument()||u.version.compareTo(h.version)>0||u.version.compareTo(h.version)===0&&h.hasPendingWrites?(e.addEntry(u),a=a.insert(c,u)):x(Ha,"Ignoring outdated watch update for ",c,". Current version:",h.version," Watch version:",u.version)})),{ks:a,qs:i}}))}function NA(n,e){const t=H(n);return t.persistence.runTransaction("Get next mutation batch","readonly",(r=>(e===void 0&&(e=Oa),t.mutationQueue.getNextMutationBatchAfterBatchId(r,e))))}function OA(n,e){const t=H(n);return t.persistence.runTransaction("Allocate target","readwrite",(r=>{let i;return t.Pi.getTargetData(r,e).next((s=>s?(i=s,L.resolve(i)):t.Pi.allocateTargetId(r).next((a=>(i=new Ct(e,a,"TargetPurposeListen",r.currentSequenceNumber),t.Pi.addTargetData(r,i).next((()=>i)))))))})).then((r=>{const i=t.Ms.get(r.targetId);return(i===null||r.snapshotVersion.compareTo(i.snapshotVersion)>0)&&(t.Ms=t.Ms.insert(r.targetId,r),t.xs.set(e,r.targetId)),r}))}async function ea(n,e,t){const r=H(n),i=r.Ms.get(e),s=t?"readwrite":"readwrite-primary";try{t||await r.persistence.runTransaction("Release target",s,(a=>r.persistence.referenceDelegate.removeTarget(a,i)))}catch(a){if(!Wn(a))throw a;x(Ha,`Failed to update sequence numbers for target ${e}: ${a}`)}r.Ms=r.Ms.remove(e),r.xs.delete(i.target)}function zh(n,e,t){const r=H(n);let i=q.min(),s=Y();return r.persistence.runTransaction("Execute query","readwrite",(a=>(function(u,h,f){const p=H(u),g=p.xs.get(f);return g!==void 0?L.resolve(p.Ms.get(g)):p.Pi.getTargetData(h,f)})(r,a,et(e)).next((c=>{if(c)return i=c.lastLimboFreeSnapshotVersion,r.Pi.getMatchingKeysForTargetId(a,c.targetId).next((u=>{s=u}))})).next((()=>r.Fs.getDocumentsMatchingQuery(a,e,t?i:q.min(),t?s:Y()))).next((c=>(DA(r,Iw(e),c),{documents:c,Qs:s})))))}function DA(n,e,t){let r=n.Os.get(e)||q.min();t.forEach(((i,s)=>{s.readTime.compareTo(r)>0&&(r=s.readTime)})),n.Os.set(e,r)}class Wh{constructor(){this.activeTargetIds=Sw()}zs(e){this.activeTargetIds=this.activeTargetIds.add(e)}js(e){this.activeTargetIds=this.activeTargetIds.delete(e)}Gs(){const e={activeTargetIds:this.activeTargetIds.toArray(),updateTimeMs:Date.now()};return JSON.stringify(e)}}class LA{constructor(){this.Mo=new Wh,this.xo={},this.onlineStateHandler=null,this.sequenceNumberHandler=null}addPendingMutation(e){}updateMutationState(e,t,r){}addLocalQueryTarget(e,t=!0){return t&&this.Mo.zs(e),this.xo[e]||"not-current"}updateQueryState(e,t,r){this.xo[e]=t}removeLocalQueryTarget(e){this.Mo.js(e)}isLocalQueryTarget(e){return this.Mo.activeTargetIds.has(e)}clearQueryState(e){delete this.xo[e]}getAllActiveQueryTargets(){return this.Mo.activeTargetIds}isActiveQueryTarget(e){return this.Mo.activeTargetIds.has(e)}start(){return this.Mo=new Wh,Promise.resolve()}handleUserChange(e,t,r){}setOnlineState(e){}shutdown(){}writeSequenceNumber(e){}notifyBundleLoaded(e){}}/**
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
 */class VA{Oo(e){}shutdown(){}}/**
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
 */const Kh="ConnectivityMonitor";class Yh{constructor(){this.No=()=>this.Bo(),this.Lo=()=>this.ko(),this.qo=[],this.Qo()}Oo(e){this.qo.push(e)}shutdown(){window.removeEventListener("online",this.No),window.removeEventListener("offline",this.Lo)}Qo(){window.addEventListener("online",this.No),window.addEventListener("offline",this.Lo)}Bo(){x(Kh,"Network connectivity changed: AVAILABLE");for(const e of this.qo)e(0)}ko(){x(Kh,"Network connectivity changed: UNAVAILABLE");for(const e of this.qo)e(1)}static v(){return typeof window<"u"&&window.addEventListener!==void 0&&window.removeEventListener!==void 0}}/**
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
 */let Pi=null;function ta(){return Pi===null?Pi=(function(){return 268435456+Math.round(2147483648*Math.random())})():Pi++,"0x"+Pi.toString(16)}/**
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
 */const Io="RestConnection",MA={BatchGetDocuments:"batchGet",Commit:"commit",RunQuery:"runQuery",RunAggregationQuery:"runAggregationQuery"};class UA{get $o(){return!1}constructor(e){this.databaseInfo=e,this.databaseId=e.databaseId;const t=e.ssl?"https":"http",r=encodeURIComponent(this.databaseId.projectId),i=encodeURIComponent(this.databaseId.database);this.Uo=t+"://"+e.host,this.Ko=`projects/${r}/databases/${i}`,this.Wo=this.databaseId.database===ts?`project_id=${r}`:`project_id=${r}&database_id=${i}`}Go(e,t,r,i,s){const a=ta(),c=this.zo(e,t.toUriEncodedString());x(Io,`Sending RPC '${e}' ${a}:`,c,r);const u={"google-cloud-resource-prefix":this.Ko,"x-goog-request-params":this.Wo};this.jo(u,i,s);const{host:h}=new URL(c),f=Gn(h);return this.Jo(e,c,u,r,f).then((p=>(x(Io,`Received RPC '${e}' ${a}: `,p),p)),(p=>{throw Mn(Io,`RPC '${e}' ${a} failed with error: `,p,"url: ",c,"request:",r),p}))}Ho(e,t,r,i,s,a){return this.Go(e,t,r,i,s)}jo(e,t,r){e["X-Goog-Api-Client"]=(function(){return"gl-js/ fire/"+Hn})(),e["Content-Type"]="text/plain",this.databaseInfo.appId&&(e["X-Firebase-GMPID"]=this.databaseInfo.appId),t&&t.headers.forEach(((i,s)=>e[s]=i)),r&&r.headers.forEach(((i,s)=>e[s]=i))}zo(e,t){const r=MA[e];return`${this.Uo}/v1/${t}:${r}`}terminate(){}}/**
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
 */class xA{constructor(e){this.Yo=e.Yo,this.Zo=e.Zo}Xo(e){this.e_=e}t_(e){this.n_=e}r_(e){this.i_=e}onMessage(e){this.s_=e}close(){this.Zo()}send(e){this.Yo(e)}o_(){this.e_()}__(){this.n_()}a_(e){this.i_(e)}u_(e){this.s_(e)}}/**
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
 */const Se="WebChannelConnection";class FA extends UA{constructor(e){super(e),this.c_=[],this.forceLongPolling=e.forceLongPolling,this.autoDetectLongPolling=e.autoDetectLongPolling,this.useFetchStreams=e.useFetchStreams,this.longPollingOptions=e.longPollingOptions}Jo(e,t,r,i,s){const a=ta();return new Promise(((c,u)=>{const h=new Uf;h.setWithCredentials(!0),h.listenOnce(xf.COMPLETE,(()=>{try{switch(h.getLastErrorCode()){case Di.NO_ERROR:const p=h.getResponseJson();x(Se,`XHR for RPC '${e}' ${a} received:`,JSON.stringify(p)),c(p);break;case Di.TIMEOUT:x(Se,`RPC '${e}' ${a} timed out`),u(new U(D.DEADLINE_EXCEEDED,"Request time out"));break;case Di.HTTP_ERROR:const g=h.getStatus();if(x(Se,`RPC '${e}' ${a} failed with status:`,g,"response text:",h.getResponseText()),g>0){let y=h.getResponseJson();Array.isArray(y)&&(y=y[0]);const R=y==null?void 0:y.error;if(R&&R.status&&R.message){const P=(function(O){const C=O.toLowerCase().replace(/_/g,"-");return Object.values(D).indexOf(C)>=0?C:D.UNKNOWN})(R.status);u(new U(P,R.message))}else u(new U(D.UNKNOWN,"Server responded with status "+h.getStatus()))}else u(new U(D.UNAVAILABLE,"Connection failed."));break;default:G(9055,{l_:e,streamId:a,h_:h.getLastErrorCode(),P_:h.getLastError()})}}finally{x(Se,`RPC '${e}' ${a} completed.`)}}));const f=JSON.stringify(i);x(Se,`RPC '${e}' ${a} sending request:`,i),h.send(t,"POST",f,r,15)}))}T_(e,t,r){const i=ta(),s=[this.Uo,"/","google.firestore.v1.Firestore","/",e,"/channel"],a=jf(),c=Bf(),u={httpSessionIdParam:"gsessionid",initMessageHeaders:{},messageUrlParams:{database:`projects/${this.databaseId.projectId}/databases/${this.databaseId.database}`},sendRawJson:!0,supportsCrossDomainXhr:!0,internalChannelParams:{forwardChannelRequestTimeoutMs:6e5},forceLongPolling:this.forceLongPolling,detectBufferingProxy:this.autoDetectLongPolling},h=this.longPollingOptions.timeoutSeconds;h!==void 0&&(u.longPollingTimeout=Math.round(1e3*h)),this.useFetchStreams&&(u.useFetchStreams=!0),this.jo(u.initMessageHeaders,t,r),u.encodeInitMessageHeaders=!0;const f=s.join("");x(Se,`Creating RPC '${e}' stream ${i}: ${f}`,u);const p=a.createWebChannel(f,u);this.I_(p);let g=!1,y=!1;const R=new xA({Yo:b=>{y?x(Se,`Not sending because RPC '${e}' stream ${i} is closed:`,b):(g||(x(Se,`Opening RPC '${e}' stream ${i} transport.`),p.open(),g=!0),x(Se,`RPC '${e}' stream ${i} sending:`,b),p.send(b))},Zo:()=>p.close()}),P=(b,O,C)=>{b.listen(O,(N=>{try{C(N)}catch(V){setTimeout((()=>{throw V}),0)}}))};return P(p,pr.EventType.OPEN,(()=>{y||(x(Se,`RPC '${e}' stream ${i} transport opened.`),R.o_())})),P(p,pr.EventType.CLOSE,(()=>{y||(y=!0,x(Se,`RPC '${e}' stream ${i} transport closed`),R.a_(),this.E_(p))})),P(p,pr.EventType.ERROR,(b=>{y||(y=!0,Mn(Se,`RPC '${e}' stream ${i} transport errored. Name:`,b.name,"Message:",b.message),R.a_(new U(D.UNAVAILABLE,"The operation could not be completed")))})),P(p,pr.EventType.MESSAGE,(b=>{var O;if(!y){const C=b.data[0];X(!!C,16349);const N=C,V=(N==null?void 0:N.error)||((O=N[0])==null?void 0:O.error);if(V){x(Se,`RPC '${e}' stream ${i} received error:`,V);const B=V.status;let F=(function(E){const A=le[E];if(A!==void 0)return Ap(A)})(B),T=V.message;F===void 0&&(F=D.INTERNAL,T="Unknown error status: "+B+" with message "+V.message),y=!0,R.a_(new U(F,T)),p.close()}else x(Se,`RPC '${e}' stream ${i} received:`,C),R.u_(C)}})),P(c,Ff.STAT_EVENT,(b=>{b.stat===qo.PROXY?x(Se,`RPC '${e}' stream ${i} detected buffering proxy`):b.stat===qo.NOPROXY&&x(Se,`RPC '${e}' stream ${i} detected no buffering proxy`)})),setTimeout((()=>{R.__()}),0),R}terminate(){this.c_.forEach((e=>e.close())),this.c_=[]}I_(e){this.c_.push(e)}E_(e){this.c_=this.c_.filter((t=>t===e))}}function To(){return typeof document<"u"?document:null}/**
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
 */function ks(n){return new qw(n,!0)}/**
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
 */class za{constructor(e,t,r=1e3,i=1.5,s=6e4){this.Mi=e,this.timerId=t,this.d_=r,this.A_=i,this.R_=s,this.V_=0,this.m_=null,this.f_=Date.now(),this.reset()}reset(){this.V_=0}g_(){this.V_=this.R_}p_(e){this.cancel();const t=Math.floor(this.V_+this.y_()),r=Math.max(0,Date.now()-this.f_),i=Math.max(0,t-r);i>0&&x("ExponentialBackoff",`Backing off for ${i} ms (base delay: ${this.V_} ms, delay with jitter: ${t} ms, last attempt: ${r} ms ago)`),this.m_=this.Mi.enqueueAfterDelay(this.timerId,i,(()=>(this.f_=Date.now(),e()))),this.V_*=this.A_,this.V_<this.d_&&(this.V_=this.d_),this.V_>this.R_&&(this.V_=this.R_)}w_(){this.m_!==null&&(this.m_.skipDelay(),this.m_=null)}cancel(){this.m_!==null&&(this.m_.cancel(),this.m_=null)}y_(){return(Math.random()-.5)*this.V_}}/**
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
 */const Qh="PersistentStream";class xp{constructor(e,t,r,i,s,a,c,u){this.Mi=e,this.S_=r,this.b_=i,this.connection=s,this.authCredentialsProvider=a,this.appCheckCredentialsProvider=c,this.listener=u,this.state=0,this.D_=0,this.C_=null,this.v_=null,this.stream=null,this.F_=0,this.M_=new za(e,t)}x_(){return this.state===1||this.state===5||this.O_()}O_(){return this.state===2||this.state===3}start(){this.F_=0,this.state!==4?this.auth():this.N_()}async stop(){this.x_()&&await this.close(0)}B_(){this.state=0,this.M_.reset()}L_(){this.O_()&&this.C_===null&&(this.C_=this.Mi.enqueueAfterDelay(this.S_,6e4,(()=>this.k_())))}q_(e){this.Q_(),this.stream.send(e)}async k_(){if(this.O_())return this.close(0)}Q_(){this.C_&&(this.C_.cancel(),this.C_=null)}U_(){this.v_&&(this.v_.cancel(),this.v_=null)}async close(e,t){this.Q_(),this.U_(),this.M_.cancel(),this.D_++,e!==4?this.M_.reset():t&&t.code===D.RESOURCE_EXHAUSTED?(gt(t.toString()),gt("Using maximum backoff delay to prevent overloading the backend."),this.M_.g_()):t&&t.code===D.UNAUTHENTICATED&&this.state!==3&&(this.authCredentialsProvider.invalidateToken(),this.appCheckCredentialsProvider.invalidateToken()),this.stream!==null&&(this.K_(),this.stream.close(),this.stream=null),this.state=e,await this.listener.r_(t)}K_(){}auth(){this.state=1;const e=this.W_(this.D_),t=this.D_;Promise.all([this.authCredentialsProvider.getToken(),this.appCheckCredentialsProvider.getToken()]).then((([r,i])=>{this.D_===t&&this.G_(r,i)}),(r=>{e((()=>{const i=new U(D.UNKNOWN,"Fetching auth token failed: "+r.message);return this.z_(i)}))}))}G_(e,t){const r=this.W_(this.D_);this.stream=this.j_(e,t),this.stream.Xo((()=>{r((()=>this.listener.Xo()))})),this.stream.t_((()=>{r((()=>(this.state=2,this.v_=this.Mi.enqueueAfterDelay(this.b_,1e4,(()=>(this.O_()&&(this.state=3),Promise.resolve()))),this.listener.t_())))})),this.stream.r_((i=>{r((()=>this.z_(i)))})),this.stream.onMessage((i=>{r((()=>++this.F_==1?this.J_(i):this.onNext(i)))}))}N_(){this.state=5,this.M_.p_((async()=>{this.state=0,this.start()}))}z_(e){return x(Qh,`close with error: ${e}`),this.stream=null,this.close(4,e)}W_(e){return t=>{this.Mi.enqueueAndForget((()=>this.D_===e?t():(x(Qh,"stream callback skipped by getCloseGuardedDispatcher."),Promise.resolve())))}}}class BA extends xp{constructor(e,t,r,i,s,a){super(e,"listen_stream_connection_backoff","listen_stream_idle","health_check_timeout",t,r,i,a),this.serializer=s}j_(e,t){return this.connection.T_("Listen",e,t)}J_(e){return this.onNext(e)}onNext(e){this.M_.reset();const t=Ww(this.serializer,e),r=(function(s){if(!("targetChange"in s))return q.min();const a=s.targetChange;return a.targetIds&&a.targetIds.length?q.min():a.readTime?Be(a.readTime):q.min()})(e);return this.listener.H_(t,r)}Y_(e){const t={};t.database=Zo(this.serializer),t.addTarget=(function(s,a){let c;const u=a.target;if(c=Ko(u)?{documents:Yw(s,u)}:{query:Qw(s,u).ft},c.targetId=a.targetId,a.resumeToken.approximateByteSize()>0){c.resumeToken=Sp(s,a.resumeToken);const h=Jo(s,a.expectedCount);h!==null&&(c.expectedCount=h)}else if(a.snapshotVersion.compareTo(q.min())>0){c.readTime=as(s,a.snapshotVersion.toTimestamp());const h=Jo(s,a.expectedCount);h!==null&&(c.expectedCount=h)}return c})(this.serializer,e);const r=Xw(this.serializer,e);r&&(t.labels=r),this.q_(t)}Z_(e){const t={};t.database=Zo(this.serializer),t.removeTarget=e,this.q_(t)}}class jA extends xp{constructor(e,t,r,i,s,a){super(e,"write_stream_connection_backoff","write_stream_idle","health_check_timeout",t,r,i,a),this.serializer=s}get X_(){return this.F_>0}start(){this.lastStreamToken=void 0,super.start()}K_(){this.X_&&this.ea([])}j_(e,t){return this.connection.T_("Write",e,t)}J_(e){return X(!!e.streamToken,31322),this.lastStreamToken=e.streamToken,X(!e.writeResults||e.writeResults.length===0,55816),this.listener.ta()}onNext(e){X(!!e.streamToken,12678),this.lastStreamToken=e.streamToken,this.M_.reset();const t=Kw(e.writeResults,e.commitTime),r=Be(e.commitTime);return this.listener.na(r,t)}ra(){const e={};e.database=Zo(this.serializer),this.q_(e)}ea(e){const t={streamToken:this.lastStreamToken,writes:e.map((r=>kp(this.serializer,r)))};this.q_(t)}}/**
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
 */class GA{}class qA extends GA{constructor(e,t,r,i){super(),this.authCredentials=e,this.appCheckCredentials=t,this.connection=r,this.serializer=i,this.ia=!1}sa(){if(this.ia)throw new U(D.FAILED_PRECONDITION,"The client has already been terminated.")}Go(e,t,r,i){return this.sa(),Promise.all([this.authCredentials.getToken(),this.appCheckCredentials.getToken()]).then((([s,a])=>this.connection.Go(e,Xo(t,r),i,s,a))).catch((s=>{throw s.name==="FirebaseError"?(s.code===D.UNAUTHENTICATED&&(this.authCredentials.invalidateToken(),this.appCheckCredentials.invalidateToken()),s):new U(D.UNKNOWN,s.toString())}))}Ho(e,t,r,i,s){return this.sa(),Promise.all([this.authCredentials.getToken(),this.appCheckCredentials.getToken()]).then((([a,c])=>this.connection.Ho(e,Xo(t,r),i,a,c,s))).catch((a=>{throw a.name==="FirebaseError"?(a.code===D.UNAUTHENTICATED&&(this.authCredentials.invalidateToken(),this.appCheckCredentials.invalidateToken()),a):new U(D.UNKNOWN,a.toString())}))}terminate(){this.ia=!0,this.connection.terminate()}}class $A{constructor(e,t){this.asyncQueue=e,this.onlineStateHandler=t,this.state="Unknown",this.oa=0,this._a=null,this.aa=!0}ua(){this.oa===0&&(this.ca("Unknown"),this._a=this.asyncQueue.enqueueAfterDelay("online_state_timeout",1e4,(()=>(this._a=null,this.la("Backend didn't respond within 10 seconds."),this.ca("Offline"),Promise.resolve()))))}ha(e){this.state==="Online"?this.ca("Unknown"):(this.oa++,this.oa>=1&&(this.Pa(),this.la(`Connection failed 1 times. Most recent error: ${e.toString()}`),this.ca("Offline")))}set(e){this.Pa(),this.oa=0,e==="Online"&&(this.aa=!1),this.ca(e)}ca(e){e!==this.state&&(this.state=e,this.onlineStateHandler(e))}la(e){const t=`Could not reach Cloud Firestore backend. ${e}
This typically indicates that your device does not have a healthy Internet connection at the moment. The client will operate in offline mode until it is able to successfully connect to the backend.`;this.aa?(gt(t),this.aa=!1):x("OnlineStateTracker",t)}Pa(){this._a!==null&&(this._a.cancel(),this._a=null)}}/**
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
 */const un="RemoteStore";class HA{constructor(e,t,r,i,s){this.localStore=e,this.datastore=t,this.asyncQueue=r,this.remoteSyncer={},this.Ta=[],this.Ia=new Map,this.Ea=new Set,this.da=[],this.Aa=s,this.Aa.Oo((a=>{r.enqueueAndForget((async()=>{fn(this)&&(x(un,"Restarting streams for network reachability change."),await(async function(u){const h=H(u);h.Ea.add(4),await Kr(h),h.Ra.set("Unknown"),h.Ea.delete(4),await Ns(h)})(this))}))})),this.Ra=new $A(r,i)}}async function Ns(n){if(fn(n))for(const e of n.da)await e(!0)}async function Kr(n){for(const e of n.da)await e(!1)}function Fp(n,e){const t=H(n);t.Ia.has(e.targetId)||(t.Ia.set(e.targetId,e),Qa(t)?Ya(t):Kn(t).O_()&&Ka(t,e))}function Wa(n,e){const t=H(n),r=Kn(t);t.Ia.delete(e),r.O_()&&Bp(t,e),t.Ia.size===0&&(r.O_()?r.L_():fn(t)&&t.Ra.set("Unknown"))}function Ka(n,e){if(n.Va.Ue(e.targetId),e.resumeToken.approximateByteSize()>0||e.snapshotVersion.compareTo(q.min())>0){const t=n.remoteSyncer.getRemoteKeysForTarget(e.targetId).size;e=e.withExpectedCount(t)}Kn(n).Y_(e)}function Bp(n,e){n.Va.Ue(e),Kn(n).Z_(e)}function Ya(n){n.Va=new Fw({getRemoteKeysForTarget:e=>n.remoteSyncer.getRemoteKeysForTarget(e),At:e=>n.Ia.get(e)||null,ht:()=>n.datastore.serializer.databaseId}),Kn(n).start(),n.Ra.ua()}function Qa(n){return fn(n)&&!Kn(n).x_()&&n.Ia.size>0}function fn(n){return H(n).Ea.size===0}function jp(n){n.Va=void 0}async function zA(n){n.Ra.set("Online")}async function WA(n){n.Ia.forEach(((e,t)=>{Ka(n,e)}))}async function KA(n,e){jp(n),Qa(n)?(n.Ra.ha(e),Ya(n)):n.Ra.set("Unknown")}async function YA(n,e,t){if(n.Ra.set("Online"),e instanceof vp&&e.state===2&&e.cause)try{await(async function(i,s){const a=s.cause;for(const c of s.targetIds)i.Ia.has(c)&&(await i.remoteSyncer.rejectListen(c,a),i.Ia.delete(c),i.Va.removeTarget(c))})(n,e)}catch(r){x(un,"Failed to remove targets %s: %s ",e.targetIds.join(","),r),await us(n,r)}else if(e instanceof Ui?n.Va.Ze(e):e instanceof bp?n.Va.st(e):n.Va.tt(e),!t.isEqual(q.min()))try{const r=await Up(n.localStore);t.compareTo(r)>=0&&await(function(s,a){const c=s.Va.Tt(a);return c.targetChanges.forEach(((u,h)=>{if(u.resumeToken.approximateByteSize()>0){const f=s.Ia.get(h);f&&s.Ia.set(h,f.withResumeToken(u.resumeToken,a))}})),c.targetMismatches.forEach(((u,h)=>{const f=s.Ia.get(u);if(!f)return;s.Ia.set(u,f.withResumeToken(Ae.EMPTY_BYTE_STRING,f.snapshotVersion)),Bp(s,u);const p=new Ct(f.target,u,h,f.sequenceNumber);Ka(s,p)})),s.remoteSyncer.applyRemoteEvent(c)})(n,t)}catch(r){x(un,"Failed to raise snapshot:",r),await us(n,r)}}async function us(n,e,t){if(!Wn(e))throw e;n.Ea.add(1),await Kr(n),n.Ra.set("Offline"),t||(t=()=>Up(n.localStore)),n.asyncQueue.enqueueRetryable((async()=>{x(un,"Retrying IndexedDB access"),await t(),n.Ea.delete(1),await Ns(n)}))}function Gp(n,e){return e().catch((t=>us(n,t,e)))}async function Os(n){const e=H(n),t=Gt(e);let r=e.Ta.length>0?e.Ta[e.Ta.length-1].batchId:Oa;for(;QA(e);)try{const i=await NA(e.localStore,r);if(i===null){e.Ta.length===0&&t.L_();break}r=i.batchId,JA(e,i)}catch(i){await us(e,i)}qp(e)&&$p(e)}function QA(n){return fn(n)&&n.Ta.length<10}function JA(n,e){n.Ta.push(e);const t=Gt(n);t.O_()&&t.X_&&t.ea(e.mutations)}function qp(n){return fn(n)&&!Gt(n).x_()&&n.Ta.length>0}function $p(n){Gt(n).start()}async function XA(n){Gt(n).ra()}async function ZA(n){const e=Gt(n);for(const t of n.Ta)e.ea(t.mutations)}async function eb(n,e,t){const r=n.Ta.shift(),i=Fa.from(r,e,t);await Gp(n,(()=>n.remoteSyncer.applySuccessfulWrite(i))),await Os(n)}async function tb(n,e){e&&Gt(n).X_&&await(async function(r,i){if((function(a){return wp(a)&&a!==D.ABORTED})(i.code)){const s=r.Ta.shift();Gt(r).B_(),await Gp(r,(()=>r.remoteSyncer.rejectFailedWrite(s.batchId,i))),await Os(r)}})(n,e),qp(n)&&$p(n)}async function Jh(n,e){const t=H(n);t.asyncQueue.verifyOperationInProgress(),x(un,"RemoteStore received new credentials");const r=fn(t);t.Ea.add(3),await Kr(t),r&&t.Ra.set("Unknown"),await t.remoteSyncer.handleCredentialChange(e),t.Ea.delete(3),await Ns(t)}async function nb(n,e){const t=H(n);e?(t.Ea.delete(2),await Ns(t)):e||(t.Ea.add(2),await Kr(t),t.Ra.set("Unknown"))}function Kn(n){return n.ma||(n.ma=(function(t,r,i){const s=H(t);return s.sa(),new BA(r,s.connection,s.authCredentials,s.appCheckCredentials,s.serializer,i)})(n.datastore,n.asyncQueue,{Xo:zA.bind(null,n),t_:WA.bind(null,n),r_:KA.bind(null,n),H_:YA.bind(null,n)}),n.da.push((async e=>{e?(n.ma.B_(),Qa(n)?Ya(n):n.Ra.set("Unknown")):(await n.ma.stop(),jp(n))}))),n.ma}function Gt(n){return n.fa||(n.fa=(function(t,r,i){const s=H(t);return s.sa(),new jA(r,s.connection,s.authCredentials,s.appCheckCredentials,s.serializer,i)})(n.datastore,n.asyncQueue,{Xo:()=>Promise.resolve(),t_:XA.bind(null,n),r_:tb.bind(null,n),ta:ZA.bind(null,n),na:eb.bind(null,n)}),n.da.push((async e=>{e?(n.fa.B_(),await Os(n)):(await n.fa.stop(),n.Ta.length>0&&(x(un,`Stopping write stream with ${n.Ta.length} pending writes`),n.Ta=[]))}))),n.fa}/**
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
 */class Ja{constructor(e,t,r,i,s){this.asyncQueue=e,this.timerId=t,this.targetTimeMs=r,this.op=i,this.removalCallback=s,this.deferred=new ft,this.then=this.deferred.promise.then.bind(this.deferred.promise),this.deferred.promise.catch((a=>{}))}get promise(){return this.deferred.promise}static createAndSchedule(e,t,r,i,s){const a=Date.now()+r,c=new Ja(e,t,a,i,s);return c.start(r),c}start(e){this.timerHandle=setTimeout((()=>this.handleDelayElapsed()),e)}skipDelay(){return this.handleDelayElapsed()}cancel(e){this.timerHandle!==null&&(this.clearTimeout(),this.deferred.reject(new U(D.CANCELLED,"Operation cancelled"+(e?": "+e:""))))}handleDelayElapsed(){this.asyncQueue.enqueueAndForget((()=>this.timerHandle!==null?(this.clearTimeout(),this.op().then((e=>this.deferred.resolve(e)))):Promise.resolve()))}clearTimeout(){this.timerHandle!==null&&(this.removalCallback(this),clearTimeout(this.timerHandle),this.timerHandle=null)}}function Xa(n,e){if(gt("AsyncQueue",`${e}: ${n}`),Wn(n))return new U(D.UNAVAILABLE,`${e}: ${n}`);throw n}/**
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
 */class Nn{static emptySet(e){return new Nn(e.comparator)}constructor(e){this.comparator=e?(t,r)=>e(t,r)||j.comparator(t.key,r.key):(t,r)=>j.comparator(t.key,r.key),this.keyedMap=mr(),this.sortedSet=new se(this.comparator)}has(e){return this.keyedMap.get(e)!=null}get(e){return this.keyedMap.get(e)}first(){return this.sortedSet.minKey()}last(){return this.sortedSet.maxKey()}isEmpty(){return this.sortedSet.isEmpty()}indexOf(e){const t=this.keyedMap.get(e);return t?this.sortedSet.indexOf(t):-1}get size(){return this.sortedSet.size}forEach(e){this.sortedSet.inorderTraversal(((t,r)=>(e(t),!1)))}add(e){const t=this.delete(e.key);return t.copy(t.keyedMap.insert(e.key,e),t.sortedSet.insert(e,null))}delete(e){const t=this.get(e);return t?this.copy(this.keyedMap.remove(e),this.sortedSet.remove(t)):this}isEqual(e){if(!(e instanceof Nn)||this.size!==e.size)return!1;const t=this.sortedSet.getIterator(),r=e.sortedSet.getIterator();for(;t.hasNext();){const i=t.getNext().key,s=r.getNext().key;if(!i.isEqual(s))return!1}return!0}toString(){const e=[];return this.forEach((t=>{e.push(t.toString())})),e.length===0?"DocumentSet ()":`DocumentSet (
  `+e.join(`  
`)+`
)`}copy(e,t){const r=new Nn;return r.comparator=this.comparator,r.keyedMap=e,r.sortedSet=t,r}}/**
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
 */class Xh{constructor(){this.ga=new se(j.comparator)}track(e){const t=e.doc.key,r=this.ga.get(t);r?e.type!==0&&r.type===3?this.ga=this.ga.insert(t,e):e.type===3&&r.type!==1?this.ga=this.ga.insert(t,{type:r.type,doc:e.doc}):e.type===2&&r.type===2?this.ga=this.ga.insert(t,{type:2,doc:e.doc}):e.type===2&&r.type===0?this.ga=this.ga.insert(t,{type:0,doc:e.doc}):e.type===1&&r.type===0?this.ga=this.ga.remove(t):e.type===1&&r.type===2?this.ga=this.ga.insert(t,{type:1,doc:r.doc}):e.type===0&&r.type===1?this.ga=this.ga.insert(t,{type:2,doc:e.doc}):G(63341,{Rt:e,pa:r}):this.ga=this.ga.insert(t,e)}ya(){const e=[];return this.ga.inorderTraversal(((t,r)=>{e.push(r)})),e}}class jn{constructor(e,t,r,i,s,a,c,u,h){this.query=e,this.docs=t,this.oldDocs=r,this.docChanges=i,this.mutatedKeys=s,this.fromCache=a,this.syncStateChanged=c,this.excludesMetadataChanges=u,this.hasCachedResults=h}static fromInitialDocuments(e,t,r,i,s){const a=[];return t.forEach((c=>{a.push({type:0,doc:c})})),new jn(e,t,Nn.emptySet(t),a,r,i,!0,!1,s)}get hasPendingWrites(){return!this.mutatedKeys.isEmpty()}isEqual(e){if(!(this.fromCache===e.fromCache&&this.hasCachedResults===e.hasCachedResults&&this.syncStateChanged===e.syncStateChanged&&this.mutatedKeys.isEqual(e.mutatedKeys)&&vs(this.query,e.query)&&this.docs.isEqual(e.docs)&&this.oldDocs.isEqual(e.oldDocs)))return!1;const t=this.docChanges,r=e.docChanges;if(t.length!==r.length)return!1;for(let i=0;i<t.length;i++)if(t[i].type!==r[i].type||!t[i].doc.isEqual(r[i].doc))return!1;return!0}}/**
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
 */class rb{constructor(){this.wa=void 0,this.Sa=[]}ba(){return this.Sa.some((e=>e.Da()))}}class ib{constructor(){this.queries=Zh(),this.onlineState="Unknown",this.Ca=new Set}terminate(){(function(t,r){const i=H(t),s=i.queries;i.queries=Zh(),s.forEach(((a,c)=>{for(const u of c.Sa)u.onError(r)}))})(this,new U(D.ABORTED,"Firestore shutting down"))}}function Zh(){return new dn((n=>lp(n)),vs)}async function Hp(n,e){const t=H(n);let r=3;const i=e.query;let s=t.queries.get(i);s?!s.ba()&&e.Da()&&(r=2):(s=new rb,r=e.Da()?0:1);try{switch(r){case 0:s.wa=await t.onListen(i,!0);break;case 1:s.wa=await t.onListen(i,!1);break;case 2:await t.onFirstRemoteStoreListen(i)}}catch(a){const c=Xa(a,`Initialization of query '${wn(e.query)}' failed`);return void e.onError(c)}t.queries.set(i,s),s.Sa.push(e),e.va(t.onlineState),s.wa&&e.Fa(s.wa)&&Za(t)}async function zp(n,e){const t=H(n),r=e.query;let i=3;const s=t.queries.get(r);if(s){const a=s.Sa.indexOf(e);a>=0&&(s.Sa.splice(a,1),s.Sa.length===0?i=e.Da()?0:1:!s.ba()&&e.Da()&&(i=2))}switch(i){case 0:return t.queries.delete(r),t.onUnlisten(r,!0);case 1:return t.queries.delete(r),t.onUnlisten(r,!1);case 2:return t.onLastRemoteStoreUnlisten(r);default:return}}function sb(n,e){const t=H(n);let r=!1;for(const i of e){const s=i.query,a=t.queries.get(s);if(a){for(const c of a.Sa)c.Fa(i)&&(r=!0);a.wa=i}}r&&Za(t)}function ob(n,e,t){const r=H(n),i=r.queries.get(e);if(i)for(const s of i.Sa)s.onError(t);r.queries.delete(e)}function Za(n){n.Ca.forEach((e=>{e.next()}))}var na,ed;(ed=na||(na={})).Ma="default",ed.Cache="cache";class Wp{constructor(e,t,r){this.query=e,this.xa=t,this.Oa=!1,this.Na=null,this.onlineState="Unknown",this.options=r||{}}Fa(e){if(!this.options.includeMetadataChanges){const r=[];for(const i of e.docChanges)i.type!==3&&r.push(i);e=new jn(e.query,e.docs,e.oldDocs,r,e.mutatedKeys,e.fromCache,e.syncStateChanged,!0,e.hasCachedResults)}let t=!1;return this.Oa?this.Ba(e)&&(this.xa.next(e),t=!0):this.La(e,this.onlineState)&&(this.ka(e),t=!0),this.Na=e,t}onError(e){this.xa.error(e)}va(e){this.onlineState=e;let t=!1;return this.Na&&!this.Oa&&this.La(this.Na,e)&&(this.ka(this.Na),t=!0),t}La(e,t){if(!e.fromCache||!this.Da())return!0;const r=t!=="Offline";return(!this.options.qa||!r)&&(!e.docs.isEmpty()||e.hasCachedResults||t==="Offline")}Ba(e){if(e.docChanges.length>0)return!0;const t=this.Na&&this.Na.hasPendingWrites!==e.hasPendingWrites;return!(!e.syncStateChanged&&!t)&&this.options.includeMetadataChanges===!0}ka(e){e=jn.fromInitialDocuments(e.query,e.docs,e.mutatedKeys,e.fromCache,e.hasCachedResults),this.Oa=!0,this.xa.next(e)}Da(){return this.options.source!==na.Cache}}/**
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
 */class Kp{constructor(e){this.key=e}}class Yp{constructor(e){this.key=e}}class ab{constructor(e,t){this.query=e,this.Ya=t,this.Za=null,this.hasCachedResults=!1,this.current=!1,this.Xa=Y(),this.mutatedKeys=Y(),this.eu=up(e),this.tu=new Nn(this.eu)}get nu(){return this.Ya}ru(e,t){const r=t?t.iu:new Xh,i=t?t.tu:this.tu;let s=t?t.mutatedKeys:this.mutatedKeys,a=i,c=!1;const u=this.query.limitType==="F"&&i.size===this.query.limit?i.last():null,h=this.query.limitType==="L"&&i.size===this.query.limit?i.first():null;if(e.inorderTraversal(((f,p)=>{const g=i.get(f),y=Ss(this.query,p)?p:null,R=!!g&&this.mutatedKeys.has(g.key),P=!!y&&(y.hasLocalMutations||this.mutatedKeys.has(y.key)&&y.hasCommittedMutations);let b=!1;g&&y?g.data.isEqual(y.data)?R!==P&&(r.track({type:3,doc:y}),b=!0):this.su(g,y)||(r.track({type:2,doc:y}),b=!0,(u&&this.eu(y,u)>0||h&&this.eu(y,h)<0)&&(c=!0)):!g&&y?(r.track({type:0,doc:y}),b=!0):g&&!y&&(r.track({type:1,doc:g}),b=!0,(u||h)&&(c=!0)),b&&(y?(a=a.add(y),s=P?s.add(f):s.delete(f)):(a=a.delete(f),s=s.delete(f)))})),this.query.limit!==null)for(;a.size>this.query.limit;){const f=this.query.limitType==="F"?a.last():a.first();a=a.delete(f.key),s=s.delete(f.key),r.track({type:1,doc:f})}return{tu:a,iu:r,Cs:c,mutatedKeys:s}}su(e,t){return e.hasLocalMutations&&t.hasCommittedMutations&&!t.hasLocalMutations}applyChanges(e,t,r,i){const s=this.tu;this.tu=e.tu,this.mutatedKeys=e.mutatedKeys;const a=e.iu.ya();a.sort(((f,p)=>(function(y,R){const P=b=>{switch(b){case 0:return 1;case 2:case 3:return 2;case 1:return 0;default:return G(20277,{Rt:b})}};return P(y)-P(R)})(f.type,p.type)||this.eu(f.doc,p.doc))),this.ou(r),i=i??!1;const c=t&&!i?this._u():[],u=this.Xa.size===0&&this.current&&!i?1:0,h=u!==this.Za;return this.Za=u,a.length!==0||h?{snapshot:new jn(this.query,e.tu,s,a,e.mutatedKeys,u===0,h,!1,!!r&&r.resumeToken.approximateByteSize()>0),au:c}:{au:c}}va(e){return this.current&&e==="Offline"?(this.current=!1,this.applyChanges({tu:this.tu,iu:new Xh,mutatedKeys:this.mutatedKeys,Cs:!1},!1)):{au:[]}}uu(e){return!this.Ya.has(e)&&!!this.tu.has(e)&&!this.tu.get(e).hasLocalMutations}ou(e){e&&(e.addedDocuments.forEach((t=>this.Ya=this.Ya.add(t))),e.modifiedDocuments.forEach((t=>{})),e.removedDocuments.forEach((t=>this.Ya=this.Ya.delete(t))),this.current=e.current)}_u(){if(!this.current)return[];const e=this.Xa;this.Xa=Y(),this.tu.forEach((r=>{this.uu(r.key)&&(this.Xa=this.Xa.add(r.key))}));const t=[];return e.forEach((r=>{this.Xa.has(r)||t.push(new Yp(r))})),this.Xa.forEach((r=>{e.has(r)||t.push(new Kp(r))})),t}cu(e){this.Ya=e.Qs,this.Xa=Y();const t=this.ru(e.documents);return this.applyChanges(t,!0)}lu(){return jn.fromInitialDocuments(this.query,this.tu,this.mutatedKeys,this.Za===0,this.hasCachedResults)}}const ec="SyncEngine";class cb{constructor(e,t,r){this.query=e,this.targetId=t,this.view=r}}class lb{constructor(e){this.key=e,this.hu=!1}}class ub{constructor(e,t,r,i,s,a){this.localStore=e,this.remoteStore=t,this.eventManager=r,this.sharedClientState=i,this.currentUser=s,this.maxConcurrentLimboResolutions=a,this.Pu={},this.Tu=new dn((c=>lp(c)),vs),this.Iu=new Map,this.Eu=new Set,this.du=new se(j.comparator),this.Au=new Map,this.Ru=new Ga,this.Vu={},this.mu=new Map,this.fu=Bn.cr(),this.onlineState="Unknown",this.gu=void 0}get isPrimaryClient(){return this.gu===!0}}async function hb(n,e,t=!0){const r=tm(n);let i;const s=r.Tu.get(e);return s?(r.sharedClientState.addLocalQueryTarget(s.targetId),i=s.view.lu()):i=await Qp(r,e,t,!0),i}async function db(n,e){const t=tm(n);await Qp(t,e,!0,!1)}async function Qp(n,e,t,r){const i=await OA(n.localStore,et(e)),s=i.targetId,a=n.sharedClientState.addLocalQueryTarget(s,t);let c;return r&&(c=await fb(n,e,s,a==="current",i.resumeToken)),n.isPrimaryClient&&t&&Fp(n.remoteStore,i),c}async function fb(n,e,t,r,i){n.pu=(p,g,y)=>(async function(P,b,O,C){let N=b.view.ru(O);N.Cs&&(N=await zh(P.localStore,b.query,!1).then((({documents:T})=>b.view.ru(T,N))));const V=C&&C.targetChanges.get(b.targetId),B=C&&C.targetMismatches.get(b.targetId)!=null,F=b.view.applyChanges(N,P.isPrimaryClient,V,B);return nd(P,b.targetId,F.au),F.snapshot})(n,p,g,y);const s=await zh(n.localStore,e,!0),a=new ab(e,s.Qs),c=a.ru(s.documents),u=Wr.createSynthesizedTargetChangeForCurrentChange(t,r&&n.onlineState!=="Offline",i),h=a.applyChanges(c,n.isPrimaryClient,u);nd(n,t,h.au);const f=new cb(e,t,a);return n.Tu.set(e,f),n.Iu.has(t)?n.Iu.get(t).push(e):n.Iu.set(t,[e]),h.snapshot}async function pb(n,e,t){const r=H(n),i=r.Tu.get(e),s=r.Iu.get(i.targetId);if(s.length>1)return r.Iu.set(i.targetId,s.filter((a=>!vs(a,e)))),void r.Tu.delete(e);r.isPrimaryClient?(r.sharedClientState.removeLocalQueryTarget(i.targetId),r.sharedClientState.isActiveQueryTarget(i.targetId)||await ea(r.localStore,i.targetId,!1).then((()=>{r.sharedClientState.clearQueryState(i.targetId),t&&Wa(r.remoteStore,i.targetId),ra(r,i.targetId)})).catch(zn)):(ra(r,i.targetId),await ea(r.localStore,i.targetId,!0))}async function mb(n,e){const t=H(n),r=t.Tu.get(e),i=t.Iu.get(r.targetId);t.isPrimaryClient&&i.length===1&&(t.sharedClientState.removeLocalQueryTarget(r.targetId),Wa(t.remoteStore,r.targetId))}async function gb(n,e,t){const r=Ab(n);try{const i=await(function(a,c){const u=H(a),h=ne.now(),f=c.reduce(((y,R)=>y.add(R.key)),Y());let p,g;return u.persistence.runTransaction("Locally write mutations","readwrite",(y=>{let R=_t(),P=Y();return u.Ns.getEntries(y,f).next((b=>{R=b,R.forEach(((O,C)=>{C.isValidDocument()||(P=P.add(O))}))})).next((()=>u.localDocuments.getOverlayedDocuments(y,R))).next((b=>{p=b;const O=[];for(const C of c){const N=Dw(C,p.get(C.key).overlayedDocument);N!=null&&O.push(new Ht(C.key,N,tp(N.value.mapValue),De.exists(!0)))}return u.mutationQueue.addMutationBatch(y,h,O,c)})).next((b=>{g=b;const O=b.applyToLocalDocumentSet(p,P);return u.documentOverlayCache.saveOverlays(y,b.batchId,O)}))})).then((()=>({batchId:g.batchId,changes:dp(p)})))})(r.localStore,e);r.sharedClientState.addPendingMutation(i.batchId),(function(a,c,u){let h=a.Vu[a.currentUser.toKey()];h||(h=new se(K)),h=h.insert(c,u),a.Vu[a.currentUser.toKey()]=h})(r,i.batchId,t),await Yr(r,i.changes),await Os(r.remoteStore)}catch(i){const s=Xa(i,"Failed to persist write");t.reject(s)}}async function Jp(n,e){const t=H(n);try{const r=await CA(t.localStore,e);e.targetChanges.forEach(((i,s)=>{const a=t.Au.get(s);a&&(X(i.addedDocuments.size+i.modifiedDocuments.size+i.removedDocuments.size<=1,22616),i.addedDocuments.size>0?a.hu=!0:i.modifiedDocuments.size>0?X(a.hu,14607):i.removedDocuments.size>0&&(X(a.hu,42227),a.hu=!1))})),await Yr(t,r,e)}catch(r){await zn(r)}}function td(n,e,t){const r=H(n);if(r.isPrimaryClient&&t===0||!r.isPrimaryClient&&t===1){const i=[];r.Tu.forEach(((s,a)=>{const c=a.view.va(e);c.snapshot&&i.push(c.snapshot)})),(function(a,c){const u=H(a);u.onlineState=c;let h=!1;u.queries.forEach(((f,p)=>{for(const g of p.Sa)g.va(c)&&(h=!0)})),h&&Za(u)})(r.eventManager,e),i.length&&r.Pu.H_(i),r.onlineState=e,r.isPrimaryClient&&r.sharedClientState.setOnlineState(e)}}async function _b(n,e,t){const r=H(n);r.sharedClientState.updateQueryState(e,"rejected",t);const i=r.Au.get(e),s=i&&i.key;if(s){let a=new se(j.comparator);a=a.insert(s,Ie.newNoDocument(s,q.min()));const c=Y().add(s),u=new Cs(q.min(),new Map,new se(K),a,c);await Jp(r,u),r.du=r.du.remove(s),r.Au.delete(e),tc(r)}else await ea(r.localStore,e,!1).then((()=>ra(r,e,t))).catch(zn)}async function yb(n,e){const t=H(n),r=e.batch.batchId;try{const i=await PA(t.localStore,e);Zp(t,r,null),Xp(t,r),t.sharedClientState.updateMutationState(r,"acknowledged"),await Yr(t,i)}catch(i){await zn(i)}}async function Eb(n,e,t){const r=H(n);try{const i=await(function(a,c){const u=H(a);return u.persistence.runTransaction("Reject batch","readwrite-primary",(h=>{let f;return u.mutationQueue.lookupMutationBatch(h,c).next((p=>(X(p!==null,37113),f=p.keys(),u.mutationQueue.removeMutationBatch(h,p)))).next((()=>u.mutationQueue.performConsistencyCheck(h))).next((()=>u.documentOverlayCache.removeOverlaysForBatchId(h,f,c))).next((()=>u.localDocuments.recalculateAndSaveOverlaysForDocumentKeys(h,f))).next((()=>u.localDocuments.getDocuments(h,f)))}))})(r.localStore,e);Zp(r,e,t),Xp(r,e),r.sharedClientState.updateMutationState(e,"rejected",t),await Yr(r,i)}catch(i){await zn(i)}}function Xp(n,e){(n.mu.get(e)||[]).forEach((t=>{t.resolve()})),n.mu.delete(e)}function Zp(n,e,t){const r=H(n);let i=r.Vu[r.currentUser.toKey()];if(i){const s=i.get(e);s&&(t?s.reject(t):s.resolve(),i=i.remove(e)),r.Vu[r.currentUser.toKey()]=i}}function ra(n,e,t=null){n.sharedClientState.removeLocalQueryTarget(e);for(const r of n.Iu.get(e))n.Tu.delete(r),t&&n.Pu.yu(r,t);n.Iu.delete(e),n.isPrimaryClient&&n.Ru.jr(e).forEach((r=>{n.Ru.containsKey(r)||em(n,r)}))}function em(n,e){n.Eu.delete(e.path.canonicalString());const t=n.du.get(e);t!==null&&(Wa(n.remoteStore,t),n.du=n.du.remove(e),n.Au.delete(t),tc(n))}function nd(n,e,t){for(const r of t)r instanceof Kp?(n.Ru.addReference(r.key,e),Ib(n,r)):r instanceof Yp?(x(ec,"Document no longer in limbo: "+r.key),n.Ru.removeReference(r.key,e),n.Ru.containsKey(r.key)||em(n,r.key)):G(19791,{wu:r})}function Ib(n,e){const t=e.key,r=t.path.canonicalString();n.du.get(t)||n.Eu.has(r)||(x(ec,"New document in limbo: "+t),n.Eu.add(r),tc(n))}function tc(n){for(;n.Eu.size>0&&n.du.size<n.maxConcurrentLimboResolutions;){const e=n.Eu.values().next().value;n.Eu.delete(e);const t=new j(Z.fromString(e)),r=n.fu.next();n.Au.set(r,new lb(t)),n.du=n.du.insert(t,r),Fp(n.remoteStore,new Ct(et(bs(t.path)),r,"TargetPurposeLimboResolution",ws.ce))}}async function Yr(n,e,t){const r=H(n),i=[],s=[],a=[];r.Tu.isEmpty()||(r.Tu.forEach(((c,u)=>{a.push(r.pu(u,e,t).then((h=>{var f;if((h||t)&&r.isPrimaryClient){const p=h?!h.fromCache:(f=t==null?void 0:t.targetChanges.get(u.targetId))==null?void 0:f.current;r.sharedClientState.updateQueryState(u.targetId,p?"current":"not-current")}if(h){i.push(h);const p=$a.As(u.targetId,h);s.push(p)}})))})),await Promise.all(a),r.Pu.H_(i),await(async function(u,h){const f=H(u);try{await f.persistence.runTransaction("notifyLocalViewChanges","readwrite",(p=>L.forEach(h,(g=>L.forEach(g.Es,(y=>f.persistence.referenceDelegate.addReference(p,g.targetId,y))).next((()=>L.forEach(g.ds,(y=>f.persistence.referenceDelegate.removeReference(p,g.targetId,y)))))))))}catch(p){if(!Wn(p))throw p;x(Ha,"Failed to update sequence numbers: "+p)}for(const p of h){const g=p.targetId;if(!p.fromCache){const y=f.Ms.get(g),R=y.snapshotVersion,P=y.withLastLimboFreeSnapshotVersion(R);f.Ms=f.Ms.insert(g,P)}}})(r.localStore,s))}async function Tb(n,e){const t=H(n);if(!t.currentUser.isEqual(e)){x(ec,"User change. New user:",e.toKey());const r=await Mp(t.localStore,e);t.currentUser=e,(function(s,a){s.mu.forEach((c=>{c.forEach((u=>{u.reject(new U(D.CANCELLED,a))}))})),s.mu.clear()})(t,"'waitForPendingWrites' promise is rejected due to a user change."),t.sharedClientState.handleUserChange(e,r.removedBatchIds,r.addedBatchIds),await Yr(t,r.Ls)}}function wb(n,e){const t=H(n),r=t.Au.get(e);if(r&&r.hu)return Y().add(r.key);{let i=Y();const s=t.Iu.get(e);if(!s)return i;for(const a of s){const c=t.Tu.get(a);i=i.unionWith(c.view.nu)}return i}}function tm(n){const e=H(n);return e.remoteStore.remoteSyncer.applyRemoteEvent=Jp.bind(null,e),e.remoteStore.remoteSyncer.getRemoteKeysForTarget=wb.bind(null,e),e.remoteStore.remoteSyncer.rejectListen=_b.bind(null,e),e.Pu.H_=sb.bind(null,e.eventManager),e.Pu.yu=ob.bind(null,e.eventManager),e}function Ab(n){const e=H(n);return e.remoteStore.remoteSyncer.applySuccessfulWrite=yb.bind(null,e),e.remoteStore.remoteSyncer.rejectFailedWrite=Eb.bind(null,e),e}class hs{constructor(){this.kind="memory",this.synchronizeTabs=!1}async initialize(e){this.serializer=ks(e.databaseInfo.databaseId),this.sharedClientState=this.Du(e),this.persistence=this.Cu(e),await this.persistence.start(),this.localStore=this.vu(e),this.gcScheduler=this.Fu(e,this.localStore),this.indexBackfillerScheduler=this.Mu(e,this.localStore)}Fu(e,t){return null}Mu(e,t){return null}vu(e){return RA(this.persistence,new bA,e.initialUser,this.serializer)}Cu(e){return new Vp(qa.mi,this.serializer)}Du(e){return new LA}async terminate(){var e,t;(e=this.gcScheduler)==null||e.stop(),(t=this.indexBackfillerScheduler)==null||t.stop(),this.sharedClientState.shutdown(),await this.persistence.shutdown()}}hs.provider={build:()=>new hs};class bb extends hs{constructor(e){super(),this.cacheSizeBytes=e}Fu(e,t){X(this.persistence.referenceDelegate instanceof ls,46915);const r=this.persistence.referenceDelegate.garbageCollector;return new lA(r,e.asyncQueue,t)}Cu(e){const t=this.cacheSizeBytes!==void 0?Ve.withCacheSize(this.cacheSizeBytes):Ve.DEFAULT;return new Vp((r=>ls.mi(r,t)),this.serializer)}}class ia{async initialize(e,t){this.localStore||(this.localStore=e.localStore,this.sharedClientState=e.sharedClientState,this.datastore=this.createDatastore(t),this.remoteStore=this.createRemoteStore(t),this.eventManager=this.createEventManager(t),this.syncEngine=this.createSyncEngine(t,!e.synchronizeTabs),this.sharedClientState.onlineStateHandler=r=>td(this.syncEngine,r,1),this.remoteStore.remoteSyncer.handleCredentialChange=Tb.bind(null,this.syncEngine),await nb(this.remoteStore,this.syncEngine.isPrimaryClient))}createEventManager(e){return(function(){return new ib})()}createDatastore(e){const t=ks(e.databaseInfo.databaseId),r=(function(s){return new FA(s)})(e.databaseInfo);return(function(s,a,c,u){return new qA(s,a,c,u)})(e.authCredentials,e.appCheckCredentials,r,t)}createRemoteStore(e){return(function(r,i,s,a,c){return new HA(r,i,s,a,c)})(this.localStore,this.datastore,e.asyncQueue,(t=>td(this.syncEngine,t,0)),(function(){return Yh.v()?new Yh:new VA})())}createSyncEngine(e,t){return(function(i,s,a,c,u,h,f){const p=new ub(i,s,a,c,u,h);return f&&(p.gu=!0),p})(this.localStore,this.remoteStore,this.eventManager,this.sharedClientState,e.initialUser,e.maxConcurrentLimboResolutions,t)}async terminate(){var e,t;await(async function(i){const s=H(i);x(un,"RemoteStore shutting down."),s.Ea.add(5),await Kr(s),s.Aa.shutdown(),s.Ra.set("Unknown")})(this.remoteStore),(e=this.datastore)==null||e.terminate(),(t=this.eventManager)==null||t.terminate()}}ia.provider={build:()=>new ia};/**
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
 */class nm{constructor(e){this.observer=e,this.muted=!1}next(e){this.muted||this.observer.next&&this.Ou(this.observer.next,e)}error(e){this.muted||(this.observer.error?this.Ou(this.observer.error,e):gt("Uncaught Error in snapshot listener:",e.toString()))}Nu(){this.muted=!0}Ou(e,t){setTimeout((()=>{this.muted||e(t)}),0)}}/**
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
 */class vb{constructor(e){this.datastore=e,this.readVersions=new Map,this.mutations=[],this.committed=!1,this.lastTransactionError=null,this.writtenDocs=new Set}async lookup(e){if(this.ensureCommitNotCalled(),this.mutations.length>0)throw this.lastTransactionError=new U(D.INVALID_ARGUMENT,"Firestore transactions require all reads to be executed before all writes."),this.lastTransactionError;const t=await(async function(i,s){const a=H(i),c={documents:s.map((p=>cs(a.serializer,p)))},u=await a.Ho("BatchGetDocuments",a.serializer.databaseId,Z.emptyPath(),c,s.length),h=new Map;u.forEach((p=>{const g=zw(a.serializer,p);h.set(g.key.toString(),g)}));const f=[];return s.forEach((p=>{const g=h.get(p.toString());X(!!g,55234,{key:p}),f.push(g)})),f})(this.datastore,e);return t.forEach((r=>this.recordVersion(r))),t}set(e,t){this.write(t.toMutation(e,this.precondition(e))),this.writtenDocs.add(e.toString())}update(e,t){try{this.write(t.toMutation(e,this.preconditionForUpdate(e)))}catch(r){this.lastTransactionError=r}this.writtenDocs.add(e.toString())}delete(e){this.write(new xa(e,this.precondition(e))),this.writtenDocs.add(e.toString())}async commit(){if(this.ensureCommitNotCalled(),this.lastTransactionError)throw this.lastTransactionError;const e=this.readVersions;this.mutations.forEach((t=>{e.delete(t.key.toString())})),e.forEach(((t,r)=>{const i=j.fromPath(r);this.mutations.push(new Tp(i,this.precondition(i)))})),await(async function(r,i){const s=H(r),a={writes:i.map((c=>kp(s.serializer,c)))};await s.Go("Commit",s.serializer.databaseId,Z.emptyPath(),a)})(this.datastore,this.mutations),this.committed=!0}recordVersion(e){let t;if(e.isFoundDocument())t=e.version;else{if(!e.isNoDocument())throw G(50498,{Gu:e.constructor.name});t=q.min()}const r=this.readVersions.get(e.key.toString());if(r){if(!t.isEqual(r))throw new U(D.ABORTED,"Document version changed between two reads.")}else this.readVersions.set(e.key.toString(),t)}precondition(e){const t=this.readVersions.get(e.toString());return!this.writtenDocs.has(e.toString())&&t?t.isEqual(q.min())?De.exists(!1):De.updateTime(t):De.none()}preconditionForUpdate(e){const t=this.readVersions.get(e.toString());if(!this.writtenDocs.has(e.toString())&&t){if(t.isEqual(q.min()))throw new U(D.INVALID_ARGUMENT,"Can't update a document that doesn't exist.");return De.updateTime(t)}return De.exists(!0)}write(e){this.ensureCommitNotCalled(),this.mutations.push(e)}ensureCommitNotCalled(){}}/**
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
 */class Sb{constructor(e,t,r,i,s){this.asyncQueue=e,this.datastore=t,this.options=r,this.updateFunction=i,this.deferred=s,this.zu=r.maxAttempts,this.M_=new za(this.asyncQueue,"transaction_retry")}ju(){this.zu-=1,this.Ju()}Ju(){this.M_.p_((async()=>{const e=new vb(this.datastore),t=this.Hu(e);t&&t.then((r=>{this.asyncQueue.enqueueAndForget((()=>e.commit().then((()=>{this.deferred.resolve(r)})).catch((i=>{this.Yu(i)}))))})).catch((r=>{this.Yu(r)}))}))}Hu(e){try{const t=this.updateFunction(e);return!$r(t)&&t.catch&&t.then?t:(this.deferred.reject(Error("Transaction callback must return a Promise")),null)}catch(t){return this.deferred.reject(t),null}}Yu(e){this.zu>0&&this.Zu(e)?(this.zu-=1,this.asyncQueue.enqueueAndForget((()=>(this.Ju(),Promise.resolve())))):this.deferred.reject(e)}Zu(e){if((e==null?void 0:e.name)==="FirebaseError"){const t=e.code;return t==="aborted"||t==="failed-precondition"||t==="already-exists"||!wp(t)}return!1}}/**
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
 */const qt="FirestoreClient";class Rb{constructor(e,t,r,i,s){this.authCredentials=e,this.appCheckCredentials=t,this.asyncQueue=r,this.databaseInfo=i,this.user=Re.UNAUTHENTICATED,this.clientId=Na.newId(),this.authCredentialListener=()=>Promise.resolve(),this.appCheckCredentialListener=()=>Promise.resolve(),this._uninitializedComponentsProvider=s,this.authCredentials.start(r,(async a=>{x(qt,"Received user=",a.uid),await this.authCredentialListener(a),this.user=a})),this.appCheckCredentials.start(r,(a=>(x(qt,"Received new app check token=",a),this.appCheckCredentialListener(a,this.user))))}get configuration(){return{asyncQueue:this.asyncQueue,databaseInfo:this.databaseInfo,clientId:this.clientId,authCredentials:this.authCredentials,appCheckCredentials:this.appCheckCredentials,initialUser:this.user,maxConcurrentLimboResolutions:100}}setCredentialChangeListener(e){this.authCredentialListener=e}setAppCheckTokenChangeListener(e){this.appCheckCredentialListener=e}terminate(){this.asyncQueue.enterRestrictedMode();const e=new ft;return this.asyncQueue.enqueueAndForgetEvenWhileRestricted((async()=>{try{this._onlineComponents&&await this._onlineComponents.terminate(),this._offlineComponents&&await this._offlineComponents.terminate(),this.authCredentials.shutdown(),this.appCheckCredentials.shutdown(),e.resolve()}catch(t){const r=Xa(t,"Failed to shutdown persistence");e.reject(r)}})),e.promise}}async function wo(n,e){n.asyncQueue.verifyOperationInProgress(),x(qt,"Initializing OfflineComponentProvider");const t=n.configuration;await e.initialize(t);let r=t.initialUser;n.setCredentialChangeListener((async i=>{r.isEqual(i)||(await Mp(e.localStore,i),r=i)})),e.persistence.setDatabaseDeletedListener((()=>n.terminate())),n._offlineComponents=e}async function rd(n,e){n.asyncQueue.verifyOperationInProgress();const t=await Pb(n);x(qt,"Initializing OnlineComponentProvider"),await e.initialize(t,n.configuration),n.setCredentialChangeListener((r=>Jh(e.remoteStore,r))),n.setAppCheckTokenChangeListener(((r,i)=>Jh(e.remoteStore,i))),n._onlineComponents=e}async function Pb(n){if(!n._offlineComponents)if(n._uninitializedComponentsProvider){x(qt,"Using user provided OfflineComponentProvider");try{await wo(n,n._uninitializedComponentsProvider._offline)}catch(e){const t=e;if(!(function(i){return i.name==="FirebaseError"?i.code===D.FAILED_PRECONDITION||i.code===D.UNIMPLEMENTED:!(typeof DOMException<"u"&&i instanceof DOMException)||i.code===22||i.code===20||i.code===11})(t))throw t;Mn("Error using user provided cache. Falling back to memory cache: "+t),await wo(n,new hs)}}else x(qt,"Using default OfflineComponentProvider"),await wo(n,new bb(void 0));return n._offlineComponents}async function nc(n){return n._onlineComponents||(n._uninitializedComponentsProvider?(x(qt,"Using user provided OnlineComponentProvider"),await rd(n,n._uninitializedComponentsProvider._online)):(x(qt,"Using default OnlineComponentProvider"),await rd(n,new ia))),n._onlineComponents}function Cb(n){return nc(n).then((e=>e.syncEngine))}function kb(n){return nc(n).then((e=>e.datastore))}async function sa(n){const e=await nc(n),t=e.eventManager;return t.onListen=hb.bind(null,e.syncEngine),t.onUnlisten=pb.bind(null,e.syncEngine),t.onFirstRemoteStoreListen=db.bind(null,e.syncEngine),t.onLastRemoteStoreUnlisten=mb.bind(null,e.syncEngine),t}function Nb(n,e,t={}){const r=new ft;return n.asyncQueue.enqueueAndForget((async()=>(function(s,a,c,u,h){const f=new nm({next:g=>{f.Nu(),a.enqueueAndForget((()=>zp(s,p)));const y=g.docs.has(c);!y&&g.fromCache?h.reject(new U(D.UNAVAILABLE,"Failed to get document because the client is offline.")):y&&g.fromCache&&u&&u.source==="server"?h.reject(new U(D.UNAVAILABLE,'Failed to get document from server. (However, this document does exist in the local cache. Run again without setting source to "server" to retrieve the cached document.)')):h.resolve(g)},error:g=>h.reject(g)}),p=new Wp(bs(c.path),f,{includeMetadataChanges:!0,qa:!0});return Hp(s,p)})(await sa(n),n.asyncQueue,e,t,r))),r.promise}/**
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
 */function rm(n){const e={};return n.timeoutSeconds!==void 0&&(e.timeoutSeconds=n.timeoutSeconds),e}/**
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
 */const id=new Map;/**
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
 */const im="firestore.googleapis.com",sd=!0;class od{constructor(e){if(e.host===void 0){if(e.ssl!==void 0)throw new U(D.INVALID_ARGUMENT,"Can't provide ssl option if host option is not set");this.host=im,this.ssl=sd}else this.host=e.host,this.ssl=e.ssl??sd;if(this.isUsingEmulator=e.emulatorOptions!==void 0,this.credentials=e.credentials,this.ignoreUndefinedProperties=!!e.ignoreUndefinedProperties,this.localCache=e.localCache,e.cacheSizeBytes===void 0)this.cacheSizeBytes=Lp;else{if(e.cacheSizeBytes!==-1&&e.cacheSizeBytes<aA)throw new U(D.INVALID_ARGUMENT,"cacheSizeBytes must be at least 1048576");this.cacheSizeBytes=e.cacheSizeBytes}WT("experimentalForceLongPolling",e.experimentalForceLongPolling,"experimentalAutoDetectLongPolling",e.experimentalAutoDetectLongPolling),this.experimentalForceLongPolling=!!e.experimentalForceLongPolling,this.experimentalForceLongPolling?this.experimentalAutoDetectLongPolling=!1:e.experimentalAutoDetectLongPolling===void 0?this.experimentalAutoDetectLongPolling=!0:this.experimentalAutoDetectLongPolling=!!e.experimentalAutoDetectLongPolling,this.experimentalLongPollingOptions=rm(e.experimentalLongPollingOptions??{}),(function(r){if(r.timeoutSeconds!==void 0){if(isNaN(r.timeoutSeconds))throw new U(D.INVALID_ARGUMENT,`invalid long polling timeout: ${r.timeoutSeconds} (must not be NaN)`);if(r.timeoutSeconds<5)throw new U(D.INVALID_ARGUMENT,`invalid long polling timeout: ${r.timeoutSeconds} (minimum allowed value is 5)`);if(r.timeoutSeconds>30)throw new U(D.INVALID_ARGUMENT,`invalid long polling timeout: ${r.timeoutSeconds} (maximum allowed value is 30)`)}})(this.experimentalLongPollingOptions),this.useFetchStreams=!!e.useFetchStreams}isEqual(e){return this.host===e.host&&this.ssl===e.ssl&&this.credentials===e.credentials&&this.cacheSizeBytes===e.cacheSizeBytes&&this.experimentalForceLongPolling===e.experimentalForceLongPolling&&this.experimentalAutoDetectLongPolling===e.experimentalAutoDetectLongPolling&&(function(r,i){return r.timeoutSeconds===i.timeoutSeconds})(this.experimentalLongPollingOptions,e.experimentalLongPollingOptions)&&this.ignoreUndefinedProperties===e.ignoreUndefinedProperties&&this.useFetchStreams===e.useFetchStreams}}class Ds{constructor(e,t,r,i){this._authCredentials=e,this._appCheckCredentials=t,this._databaseId=r,this._app=i,this.type="firestore-lite",this._persistenceKey="(lite)",this._settings=new od({}),this._settingsFrozen=!1,this._emulatorOptions={},this._terminateTask="notTerminated"}get app(){if(!this._app)throw new U(D.FAILED_PRECONDITION,"Firestore was not initialized using the Firebase SDK. 'app' is not available");return this._app}get _initialized(){return this._settingsFrozen}get _terminated(){return this._terminateTask!=="notTerminated"}_setSettings(e){if(this._settingsFrozen)throw new U(D.FAILED_PRECONDITION,"Firestore has already been started and its settings can no longer be changed. You can only modify settings before calling any other methods on a Firestore object.");this._settings=new od(e),this._emulatorOptions=e.emulatorOptions||{},e.credentials!==void 0&&(this._authCredentials=(function(r){if(!r)return new UT;switch(r.type){case"firstParty":return new jT(r.sessionIndex||"0",r.iamToken||null,r.authTokenFactory||null);case"provider":return r.client;default:throw new U(D.INVALID_ARGUMENT,"makeAuthCredentialsProvider failed due to invalid credential type")}})(e.credentials))}_getSettings(){return this._settings}_getEmulatorOptions(){return this._emulatorOptions}_freezeSettings(){return this._settingsFrozen=!0,this._settings}_delete(){return this._terminateTask==="notTerminated"&&(this._terminateTask=this._terminate()),this._terminateTask}async _restart(){this._terminateTask==="notTerminated"?await this._terminate():this._terminateTask="notTerminated"}toJSON(){return{app:this._app,databaseId:this._databaseId,settings:this._settings}}_terminate(){return(function(t){const r=id.get(t);r&&(x("ComponentProvider","Removing Datastore"),id.delete(t),r.terminate())})(this),Promise.resolve()}}function Ob(n,e,t,r={}){var h;n=We(n,Ds);const i=Gn(e),s=n._getSettings(),a={...s,emulatorOptions:n._getEmulatorOptions()},c=`${e}:${t}`;i&&(Yd(`https://${c}`),Qd("Firestore",!0)),s.host!==im&&s.host!==c&&Mn("Host has been set in both settings() and connectFirestoreEmulator(), emulator host will be used.");const u={...s,host:c,ssl:i,emulatorOptions:r};if(!sn(u,a)&&(n._setSettings(u),r.mockUserToken)){let f,p;if(typeof r.mockUserToken=="string")f=r.mockUserToken,p=Re.MOCK_USER;else{f=hy(r.mockUserToken,(h=n._app)==null?void 0:h.options.projectId);const g=r.mockUserToken.sub||r.mockUserToken.user_id;if(!g)throw new U(D.INVALID_ARGUMENT,"mockUserToken must contain 'sub' or 'user_id' field!");p=new Re(g)}n._authCredentials=new xT(new qf(f,p))}}/**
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
 */class Yn{constructor(e,t,r){this.converter=t,this._query=r,this.type="query",this.firestore=e}withConverter(e){return new Yn(this.firestore,e,this._query)}}class ie{constructor(e,t,r){this.converter=t,this._key=r,this.type="document",this.firestore=e}get _path(){return this._key.path}get id(){return this._key.path.lastSegment()}get path(){return this._key.path.canonicalString()}get parent(){return new Mt(this.firestore,this.converter,this._key.path.popLast())}withConverter(e){return new ie(this.firestore,e,this._key)}toJSON(){return{type:ie._jsonSchemaVersion,referencePath:this._key.toString()}}static fromJSON(e,t,r){if(qr(t,ie._jsonSchema))return new ie(e,r||null,new j(Z.fromString(t.referencePath)))}}ie._jsonSchemaVersion="firestore/documentReference/1.0",ie._jsonSchema={type:he("string",ie._jsonSchemaVersion),referencePath:he("string")};class Mt extends Yn{constructor(e,t,r){super(e,t,bs(r)),this._path=r,this.type="collection"}get id(){return this._query.path.lastSegment()}get path(){return this._query.path.canonicalString()}get parent(){const e=this._path.popLast();return e.isEmpty()?null:new ie(this.firestore,null,new j(e))}withConverter(e){return new Mt(this.firestore,e,this._path)}}function Db(n,e,...t){if(n=de(n),$f("collection","path",e),n instanceof Ds){const r=Z.fromString(e,...t);return Eh(r),new Mt(n,null,r)}{if(!(n instanceof ie||n instanceof Mt))throw new U(D.INVALID_ARGUMENT,"Expected first argument to collection() to be a CollectionReference, a DocumentReference or FirebaseFirestore");const r=n._path.child(Z.fromString(e,...t));return Eh(r),new Mt(n.firestore,null,r)}}function ye(n,e,...t){if(n=de(n),arguments.length===1&&(e=Na.newId()),$f("doc","path",e),n instanceof Ds){const r=Z.fromString(e,...t);return yh(r),new ie(n,null,new j(r))}{if(!(n instanceof ie||n instanceof Mt))throw new U(D.INVALID_ARGUMENT,"Expected first argument to doc() to be a CollectionReference, a DocumentReference or FirebaseFirestore");const r=n._path.child(Z.fromString(e,...t));return yh(r),new ie(n.firestore,n instanceof Mt?n.converter:null,new j(r))}}/**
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
 */const ad="AsyncQueue";class cd{constructor(e=Promise.resolve()){this.Xu=[],this.ec=!1,this.tc=[],this.nc=null,this.rc=!1,this.sc=!1,this.oc=[],this.M_=new za(this,"async_queue_retry"),this._c=()=>{const r=To();r&&x(ad,"Visibility state changed to "+r.visibilityState),this.M_.w_()},this.ac=e;const t=To();t&&typeof t.addEventListener=="function"&&t.addEventListener("visibilitychange",this._c)}get isShuttingDown(){return this.ec}enqueueAndForget(e){this.enqueue(e)}enqueueAndForgetEvenWhileRestricted(e){this.uc(),this.cc(e)}enterRestrictedMode(e){if(!this.ec){this.ec=!0,this.sc=e||!1;const t=To();t&&typeof t.removeEventListener=="function"&&t.removeEventListener("visibilitychange",this._c)}}enqueue(e){if(this.uc(),this.ec)return new Promise((()=>{}));const t=new ft;return this.cc((()=>this.ec&&this.sc?Promise.resolve():(e().then(t.resolve,t.reject),t.promise))).then((()=>t.promise))}enqueueRetryable(e){this.enqueueAndForget((()=>(this.Xu.push(e),this.lc())))}async lc(){if(this.Xu.length!==0){try{await this.Xu[0](),this.Xu.shift(),this.M_.reset()}catch(e){if(!Wn(e))throw e;x(ad,"Operation failed with retryable error: "+e)}this.Xu.length>0&&this.M_.p_((()=>this.lc()))}}cc(e){const t=this.ac.then((()=>(this.rc=!0,e().catch((r=>{throw this.nc=r,this.rc=!1,gt("INTERNAL UNHANDLED ERROR: ",ld(r)),r})).then((r=>(this.rc=!1,r))))));return this.ac=t,t}enqueueAfterDelay(e,t,r){this.uc(),this.oc.indexOf(e)>-1&&(t=0);const i=Ja.createAndSchedule(this,e,t,r,(s=>this.hc(s)));return this.tc.push(i),i}uc(){this.nc&&G(47125,{Pc:ld(this.nc)})}verifyOperationInProgress(){}async Tc(){let e;do e=this.ac,await e;while(e!==this.ac)}Ic(e){for(const t of this.tc)if(t.timerId===e)return!0;return!1}Ec(e){return this.Tc().then((()=>{this.tc.sort(((t,r)=>t.targetTimeMs-r.targetTimeMs));for(const t of this.tc)if(t.skipDelay(),e!=="all"&&t.timerId===e)break;return this.Tc()}))}dc(e){this.oc.push(e)}hc(e){const t=this.tc.indexOf(e);this.tc.splice(t,1)}}function ld(n){let e=n.message||"";return n.stack&&(e=n.stack.includes(n.message)?n.stack:n.message+`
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
 */function ud(n){return(function(t,r){if(typeof t!="object"||t===null)return!1;const i=t;for(const s of r)if(s in i&&typeof i[s]=="function")return!0;return!1})(n,["next","error","complete"])}class hn extends Ds{constructor(e,t,r,i){super(e,t,r,i),this.type="firestore",this._queue=new cd,this._persistenceKey=(i==null?void 0:i.name)||"[DEFAULT]"}async _terminate(){if(this._firestoreClient){const e=this._firestoreClient.terminate();this._queue=new cd(e),this._firestoreClient=void 0,await e}}}function sm(n,e){const t=typeof n=="object"?n:Zd(),r=typeof n=="string"?n:ts,i=Ea(t,"firestore").getImmediate({identifier:r});if(!i._initialized){const s=ly("firestore");s&&Ob(i,...s)}return i}function Ls(n){if(n._terminated)throw new U(D.FAILED_PRECONDITION,"The client has already been terminated.");return n._firestoreClient||Lb(n),n._firestoreClient}function Lb(n){var r,i,s;const e=n._freezeSettings(),t=(function(c,u,h,f){return new iw(c,u,h,f.host,f.ssl,f.experimentalForceLongPolling,f.experimentalAutoDetectLongPolling,rm(f.experimentalLongPollingOptions),f.useFetchStreams,f.isUsingEmulator)})(n._databaseId,((r=n._app)==null?void 0:r.options.appId)||"",n._persistenceKey,e);n._componentsProvider||(i=e.localCache)!=null&&i._offlineComponentProvider&&((s=e.localCache)!=null&&s._onlineComponentProvider)&&(n._componentsProvider={_offline:e.localCache._offlineComponentProvider,_online:e.localCache._onlineComponentProvider}),n._firestoreClient=new Rb(n._authCredentials,n._appCheckCredentials,n._queue,t,n._componentsProvider&&(function(c){const u=c==null?void 0:c._online.build();return{_offline:c==null?void 0:c._offline.build(u),_online:u}})(n._componentsProvider))}/**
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
 */class Ue{constructor(e){this._byteString=e}static fromBase64String(e){try{return new Ue(Ae.fromBase64String(e))}catch(t){throw new U(D.INVALID_ARGUMENT,"Failed to construct data from Base64 string: "+t)}}static fromUint8Array(e){return new Ue(Ae.fromUint8Array(e))}toBase64(){return this._byteString.toBase64()}toUint8Array(){return this._byteString.toUint8Array()}toString(){return"Bytes(base64: "+this.toBase64()+")"}isEqual(e){return this._byteString.isEqual(e._byteString)}toJSON(){return{type:Ue._jsonSchemaVersion,bytes:this.toBase64()}}static fromJSON(e){if(qr(e,Ue._jsonSchema))return Ue.fromBase64String(e.bytes)}}Ue._jsonSchemaVersion="firestore/bytes/1.0",Ue._jsonSchema={type:he("string",Ue._jsonSchemaVersion),bytes:he("string")};/**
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
 */class tt{constructor(...e){for(let t=0;t<e.length;++t)if(e[t].length===0)throw new U(D.INVALID_ARGUMENT,"Invalid field name at argument $(i + 1). Field names must not be empty.");this._internalPath=new we(e)}isEqual(e){return this._internalPath.isEqual(e._internalPath)}}/**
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
 */class rc{constructor(e){this._methodName=e}}/**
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
 */class nt{constructor(e,t){if(!isFinite(e)||e<-90||e>90)throw new U(D.INVALID_ARGUMENT,"Latitude must be a number between -90 and 90, but was: "+e);if(!isFinite(t)||t<-180||t>180)throw new U(D.INVALID_ARGUMENT,"Longitude must be a number between -180 and 180, but was: "+t);this._lat=e,this._long=t}get latitude(){return this._lat}get longitude(){return this._long}isEqual(e){return this._lat===e._lat&&this._long===e._long}_compareTo(e){return K(this._lat,e._lat)||K(this._long,e._long)}toJSON(){return{latitude:this._lat,longitude:this._long,type:nt._jsonSchemaVersion}}static fromJSON(e){if(qr(e,nt._jsonSchema))return new nt(e.latitude,e.longitude)}}nt._jsonSchemaVersion="firestore/geoPoint/1.0",nt._jsonSchema={type:he("string",nt._jsonSchemaVersion),latitude:he("number"),longitude:he("number")};/**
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
 */class rt{constructor(e){this._values=(e||[]).map((t=>t))}toArray(){return this._values.map((e=>e))}isEqual(e){return(function(r,i){if(r.length!==i.length)return!1;for(let s=0;s<r.length;++s)if(r[s]!==i[s])return!1;return!0})(this._values,e._values)}toJSON(){return{type:rt._jsonSchemaVersion,vectorValues:this._values}}static fromJSON(e){if(qr(e,rt._jsonSchema)){if(Array.isArray(e.vectorValues)&&e.vectorValues.every((t=>typeof t=="number")))return new rt(e.vectorValues);throw new U(D.INVALID_ARGUMENT,"Expected 'vectorValues' field to be a number array")}}}rt._jsonSchemaVersion="firestore/vectorValue/1.0",rt._jsonSchema={type:he("string",rt._jsonSchemaVersion),vectorValues:he("object")};/**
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
 */const Vb=/^__.*__$/;class Mb{constructor(e,t,r){this.data=e,this.fieldMask=t,this.fieldTransforms=r}toMutation(e,t){return this.fieldMask!==null?new Ht(e,this.data,this.fieldMask,t,this.fieldTransforms):new zr(e,this.data,t,this.fieldTransforms)}}class om{constructor(e,t,r){this.data=e,this.fieldMask=t,this.fieldTransforms=r}toMutation(e,t){return new Ht(e,this.data,this.fieldMask,t,this.fieldTransforms)}}function am(n){switch(n){case 0:case 2:case 1:return!0;case 3:case 4:return!1;default:throw G(40011,{Ac:n})}}class ic{constructor(e,t,r,i,s,a){this.settings=e,this.databaseId=t,this.serializer=r,this.ignoreUndefinedProperties=i,s===void 0&&this.Rc(),this.fieldTransforms=s||[],this.fieldMask=a||[]}get path(){return this.settings.path}get Ac(){return this.settings.Ac}Vc(e){return new ic({...this.settings,...e},this.databaseId,this.serializer,this.ignoreUndefinedProperties,this.fieldTransforms,this.fieldMask)}mc(e){var i;const t=(i=this.path)==null?void 0:i.child(e),r=this.Vc({path:t,fc:!1});return r.gc(e),r}yc(e){var i;const t=(i=this.path)==null?void 0:i.child(e),r=this.Vc({path:t,fc:!1});return r.Rc(),r}wc(e){return this.Vc({path:void 0,fc:!0})}Sc(e){return ds(e,this.settings.methodName,this.settings.bc||!1,this.path,this.settings.Dc)}contains(e){return this.fieldMask.find((t=>e.isPrefixOf(t)))!==void 0||this.fieldTransforms.find((t=>e.isPrefixOf(t.field)))!==void 0}Rc(){if(this.path)for(let e=0;e<this.path.length;e++)this.gc(this.path.get(e))}gc(e){if(e.length===0)throw this.Sc("Document fields must not be empty");if(am(this.Ac)&&Vb.test(e))throw this.Sc('Document fields cannot begin and end with "__"')}}class Ub{constructor(e,t,r){this.databaseId=e,this.ignoreUndefinedProperties=t,this.serializer=r||ks(e)}Cc(e,t,r,i=!1){return new ic({Ac:e,methodName:t,Dc:r,path:we.emptyPath(),fc:!1,bc:i},this.databaseId,this.serializer,this.ignoreUndefinedProperties)}}function Vs(n){const e=n._freezeSettings(),t=ks(n._databaseId);return new Ub(n._databaseId,!!e.ignoreUndefinedProperties,t)}function cm(n,e,t,r,i,s={}){const a=n.Cc(s.merge||s.mergeFields?2:0,e,t,i);sc("Data must be an object, but it was:",a,r);const c=hm(r,a);let u,h;if(s.merge)u=new xe(a.fieldMask),h=a.fieldTransforms;else if(s.mergeFields){const f=[];for(const p of s.mergeFields){const g=oa(e,p,t);if(!a.contains(g))throw new U(D.INVALID_ARGUMENT,`Field '${g}' is specified in your field mask but missing from your input data.`);fm(f,g)||f.push(g)}u=new xe(f),h=a.fieldTransforms.filter((p=>u.covers(p.field)))}else u=null,h=a.fieldTransforms;return new Mb(new Oe(c),u,h)}class Qr extends rc{_toFieldTransform(e){if(e.Ac!==2)throw e.Ac===1?e.Sc(`${this._methodName}() can only appear at the top level of your update data`):e.Sc(`${this._methodName}() cannot be used with set() unless you pass {merge:true}`);return e.fieldMask.push(e.path),null}isEqual(e){return e instanceof Qr}}function lm(n,e,t,r){const i=n.Cc(1,e,t);sc("Data must be an object, but it was:",i,r);const s=[],a=Oe.empty();$t(r,((u,h)=>{const f=oc(e,u,t);h=de(h);const p=i.yc(f);if(h instanceof Qr)s.push(f);else{const g=Jr(h,p);g!=null&&(s.push(f),a.set(f,g))}}));const c=new xe(s);return new om(a,c,i.fieldTransforms)}function um(n,e,t,r,i,s){const a=n.Cc(1,e,t),c=[oa(e,r,t)],u=[i];if(s.length%2!=0)throw new U(D.INVALID_ARGUMENT,`Function ${e}() needs to be called with an even number of arguments that alternate between field names and values.`);for(let g=0;g<s.length;g+=2)c.push(oa(e,s[g])),u.push(s[g+1]);const h=[],f=Oe.empty();for(let g=c.length-1;g>=0;--g)if(!fm(h,c[g])){const y=c[g];let R=u[g];R=de(R);const P=a.yc(y);if(R instanceof Qr)h.push(y);else{const b=Jr(R,P);b!=null&&(h.push(y),f.set(y,b))}}const p=new xe(h);return new om(f,p,a.fieldTransforms)}function xb(n,e,t,r=!1){return Jr(t,n.Cc(r?4:3,e))}function Jr(n,e){if(dm(n=de(n)))return sc("Unsupported field value:",e,n),hm(n,e);if(n instanceof rc)return(function(r,i){if(!am(i.Ac))throw i.Sc(`${r._methodName}() can only be used with update() and set()`);if(!i.path)throw i.Sc(`${r._methodName}() is not currently supported inside arrays`);const s=r._toFieldTransform(i);s&&i.fieldTransforms.push(s)})(n,e),null;if(n===void 0&&e.ignoreUndefinedProperties)return null;if(e.path&&e.fieldMask.push(e.path),n instanceof Array){if(e.settings.fc&&e.Ac!==4)throw e.Sc("Nested arrays are not supported");return(function(r,i){const s=[];let a=0;for(const c of r){let u=Jr(c,i.wc(a));u==null&&(u={nullValue:"NULL_VALUE"}),s.push(u),a++}return{arrayValue:{values:s}}})(n,e)}return(function(r,i){if((r=de(r))===null)return{nullValue:"NULL_VALUE"};if(typeof r=="number")return Rw(i.serializer,r);if(typeof r=="boolean")return{booleanValue:r};if(typeof r=="string")return{stringValue:r};if(r instanceof Date){const s=ne.fromDate(r);return{timestampValue:as(i.serializer,s)}}if(r instanceof ne){const s=new ne(r.seconds,1e3*Math.floor(r.nanoseconds/1e3));return{timestampValue:as(i.serializer,s)}}if(r instanceof nt)return{geoPointValue:{latitude:r.latitude,longitude:r.longitude}};if(r instanceof Ue)return{bytesValue:Sp(i.serializer,r._byteString)};if(r instanceof ie){const s=i.databaseId,a=r.firestore._databaseId;if(!a.isEqual(s))throw i.Sc(`Document reference is for database ${a.projectId}/${a.database} but should be for database ${s.projectId}/${s.database}`);return{referenceValue:ja(r.firestore._databaseId||i.databaseId,r._key.path)}}if(r instanceof rt)return(function(a,c){return{mapValue:{fields:{[Zf]:{stringValue:ep},[ns]:{arrayValue:{values:a.toArray().map((h=>{if(typeof h!="number")throw c.Sc("VectorValues must only contain numeric values.");return Ua(c.serializer,h)}))}}}}}})(r,i);throw i.Sc(`Unsupported field value: ${Ts(r)}`)})(n,e)}function hm(n,e){const t={};return Wf(n)?e.path&&e.path.length>0&&e.fieldMask.push(e.path):$t(n,((r,i)=>{const s=Jr(i,e.mc(r));s!=null&&(t[r]=s)})),{mapValue:{fields:t}}}function dm(n){return!(typeof n!="object"||n===null||n instanceof Array||n instanceof Date||n instanceof ne||n instanceof nt||n instanceof Ue||n instanceof ie||n instanceof rc||n instanceof rt)}function sc(n,e,t){if(!dm(t)||!Hf(t)){const r=Ts(t);throw r==="an object"?e.Sc(n+" a custom object"):e.Sc(n+" "+r)}}function oa(n,e,t){if((e=de(e))instanceof tt)return e._internalPath;if(typeof e=="string")return oc(n,e);throw ds("Field path arguments must be of type string or ",n,!1,void 0,t)}const Fb=new RegExp("[~\\*/\\[\\]]");function oc(n,e,t){if(e.search(Fb)>=0)throw ds(`Invalid field path (${e}). Paths must not contain '~', '*', '/', '[', or ']'`,n,!1,void 0,t);try{return new tt(...e.split("."))._internalPath}catch{throw ds(`Invalid field path (${e}). Paths must not be empty, begin with '.', end with '.', or contain '..'`,n,!1,void 0,t)}}function ds(n,e,t,r,i){const s=r&&!r.isEmpty(),a=i!==void 0;let c=`Function ${e}() called with invalid data`;t&&(c+=" (via `toFirestore()`)"),c+=". ";let u="";return(s||a)&&(u+=" (found",s&&(u+=` in field ${r}`),a&&(u+=` in document ${i}`),u+=")"),new U(D.INVALID_ARGUMENT,c+n+u)}function fm(n,e){return n.some((t=>t.isEqual(e)))}/**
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
 */class fs{constructor(e,t,r,i,s){this._firestore=e,this._userDataWriter=t,this._key=r,this._document=i,this._converter=s}get id(){return this._key.path.lastSegment()}get ref(){return new ie(this._firestore,this._converter,this._key)}exists(){return this._document!==null}data(){if(this._document){if(this._converter){const e=new Bb(this._firestore,this._userDataWriter,this._key,this._document,null);return this._converter.fromFirestore(e)}return this._userDataWriter.convertValue(this._document.data.value)}}get(e){if(this._document){const t=this._document.data.field(ac("DocumentSnapshot.get",e));if(t!==null)return this._userDataWriter.convertValue(t)}}}class Bb extends fs{data(){return super.data()}}function ac(n,e){return typeof e=="string"?oc(n,e):e instanceof tt?e._internalPath:e._delegate._internalPath}/**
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
 */function jb(n){if(n.limitType==="L"&&n.explicitOrderBy.length===0)throw new U(D.UNIMPLEMENTED,"limitToLast() queries require specifying at least one orderBy() clause")}class cc{}class Gb extends cc{}function qb(n,e,...t){let r=[];e instanceof cc&&r.push(e),r=r.concat(t),(function(s){const a=s.filter((u=>u instanceof lc)).length,c=s.filter((u=>u instanceof Ms)).length;if(a>1||a>0&&c>0)throw new U(D.INVALID_ARGUMENT,"InvalidQuery. When using composite filters, you cannot use more than one filter at the top level. Consider nesting the multiple filters within an `and(...)` statement. For example: change `query(query, where(...), or(...))` to `query(query, and(where(...), or(...)))`.")})(r);for(const i of r)n=i._apply(n);return n}class Ms extends Gb{constructor(e,t,r){super(),this._field=e,this._op=t,this._value=r,this.type="where"}static _create(e,t,r){return new Ms(e,t,r)}_apply(e){const t=this._parse(e);return pm(e._query,t),new Yn(e.firestore,e.converter,Yo(e._query,t))}_parse(e){const t=Vs(e.firestore);return(function(s,a,c,u,h,f,p){let g;if(h.isKeyField()){if(f==="array-contains"||f==="array-contains-any")throw new U(D.INVALID_ARGUMENT,`Invalid Query. You can't perform '${f}' queries on documentId().`);if(f==="in"||f==="not-in"){dd(p,f);const R=[];for(const P of p)R.push(hd(u,s,P));g={arrayValue:{values:R}}}else g=hd(u,s,p)}else f!=="in"&&f!=="not-in"&&f!=="array-contains-any"||dd(p,f),g=xb(c,a,p,f==="in"||f==="not-in");return ue.create(h,f,g)})(e._query,"where",t,e.firestore._databaseId,this._field,this._op,this._value)}}function $b(n,e,t){const r=e,i=ac("where",n);return Ms._create(i,r,t)}class lc extends cc{constructor(e,t){super(),this.type=e,this._queryConstraints=t}static _create(e,t){return new lc(e,t)}_parse(e){const t=this._queryConstraints.map((r=>r._parse(e))).filter((r=>r.getFilters().length>0));return t.length===1?t[0]:Ke.create(t,this._getOperator())}_apply(e){const t=this._parse(e);return t.getFilters().length===0?e:((function(i,s){let a=i;const c=s.getFlattenedFilters();for(const u of c)pm(a,u),a=Yo(a,u)})(e._query,t),new Yn(e.firestore,e.converter,Yo(e._query,t)))}_getQueryConstraints(){return this._queryConstraints}_getOperator(){return this.type==="and"?"and":"or"}}function hd(n,e,t){if(typeof(t=de(t))=="string"){if(t==="")throw new U(D.INVALID_ARGUMENT,"Invalid query. When querying with documentId(), you must provide a valid document ID, but it was an empty string.");if(!cp(e)&&t.indexOf("/")!==-1)throw new U(D.INVALID_ARGUMENT,`Invalid query. When querying a collection by documentId(), you must provide a plain document ID, but '${t}' contains a '/' character.`);const r=e.path.child(Z.fromString(t));if(!j.isDocumentKey(r))throw new U(D.INVALID_ARGUMENT,`Invalid query. When querying a collection group by documentId(), the value provided must result in a valid document path, but '${r}' is not because it has an odd number of segments (${r.length}).`);return Rh(n,new j(r))}if(t instanceof ie)return Rh(n,t._key);throw new U(D.INVALID_ARGUMENT,`Invalid query. When querying with documentId(), you must provide a valid string or a DocumentReference, but it was: ${Ts(t)}.`)}function dd(n,e){if(!Array.isArray(n)||n.length===0)throw new U(D.INVALID_ARGUMENT,`Invalid Query. A non-empty array is required for '${e.toString()}' filters.`)}function pm(n,e){const t=(function(i,s){for(const a of i)for(const c of a.getFlattenedFilters())if(s.indexOf(c.op)>=0)return c.op;return null})(n.filters,(function(i){switch(i){case"!=":return["!=","not-in"];case"array-contains-any":case"in":return["not-in"];case"not-in":return["array-contains-any","in","not-in","!="];default:return[]}})(e.op));if(t!==null)throw t===e.op?new U(D.INVALID_ARGUMENT,`Invalid query. You cannot use more than one '${e.op.toString()}' filter.`):new U(D.INVALID_ARGUMENT,`Invalid query. You cannot use '${e.op.toString()}' filters with '${t.toString()}' filters.`)}class mm{convertValue(e,t="none"){switch(jt(e)){case 0:return null;case 1:return e.booleanValue;case 2:return ce(e.integerValue||e.doubleValue);case 3:return this.convertTimestamp(e.timestampValue);case 4:return this.convertServerTimestamp(e,t);case 5:return e.stringValue;case 6:return this.convertBytes(Bt(e.bytesValue));case 7:return this.convertReference(e.referenceValue);case 8:return this.convertGeoPoint(e.geoPointValue);case 9:return this.convertArray(e.arrayValue,t);case 11:return this.convertObject(e.mapValue,t);case 10:return this.convertVectorValue(e.mapValue);default:throw G(62114,{value:e})}}convertObject(e,t){return this.convertObjectMap(e.fields,t)}convertObjectMap(e,t="none"){const r={};return $t(e,((i,s)=>{r[i]=this.convertValue(s,t)})),r}convertVectorValue(e){var r,i,s;const t=(s=(i=(r=e.fields)==null?void 0:r[ns].arrayValue)==null?void 0:i.values)==null?void 0:s.map((a=>ce(a.doubleValue)));return new rt(t)}convertGeoPoint(e){return new nt(ce(e.latitude),ce(e.longitude))}convertArray(e,t){return(e.values||[]).map((r=>this.convertValue(r,t)))}convertServerTimestamp(e,t){switch(t){case"previous":const r=As(e);return r==null?null:this.convertValue(r,t);case"estimate":return this.convertTimestamp(Or(e));default:return null}}convertTimestamp(e){const t=Ft(e);return new ne(t.seconds,t.nanos)}convertDocumentKey(e,t){const r=Z.fromString(e);X(Dp(r),9688,{name:e});const i=new Dr(r.get(1),r.get(3)),s=new j(r.popFirst(5));return i.isEqual(t)||gt(`Document ${s} contains a document reference within a different database (${i.projectId}/${i.database}) which is not supported. It will be treated as a reference in the current database (${t.projectId}/${t.database}) instead.`),s}}/**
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
 */function gm(n,e,t){let r;return r=n?t&&(t.merge||t.mergeFields)?n.toFirestore(e,t):n.toFirestore(e):e,r}class Hb extends mm{constructor(e){super(),this.firestore=e}convertBytes(e){return new Ue(e)}convertReference(e){const t=this.convertDocumentKey(e,this.firestore._databaseId);return new ie(this.firestore,null,t)}}class Sn{constructor(e,t){this.hasPendingWrites=e,this.fromCache=t}isEqual(e){return this.hasPendingWrites===e.hasPendingWrites&&this.fromCache===e.fromCache}}class Ut extends fs{constructor(e,t,r,i,s,a){super(e,t,r,i,a),this._firestore=e,this._firestoreImpl=e,this.metadata=s}exists(){return super.exists()}data(e={}){if(this._document){if(this._converter){const t=new xi(this._firestore,this._userDataWriter,this._key,this._document,this.metadata,null);return this._converter.fromFirestore(t,e)}return this._userDataWriter.convertValue(this._document.data.value,e.serverTimestamps)}}get(e,t={}){if(this._document){const r=this._document.data.field(ac("DocumentSnapshot.get",e));if(r!==null)return this._userDataWriter.convertValue(r,t.serverTimestamps)}}toJSON(){if(this.metadata.hasPendingWrites)throw new U(D.FAILED_PRECONDITION,"DocumentSnapshot.toJSON() attempted to serialize a document with pending writes. Await waitForPendingWrites() before invoking toJSON().");const e=this._document,t={};return t.type=Ut._jsonSchemaVersion,t.bundle="",t.bundleSource="DocumentSnapshot",t.bundleName=this._key.toString(),!e||!e.isValidDocument()||!e.isFoundDocument()?t:(this._userDataWriter.convertObjectMap(e.data.value.mapValue.fields,"previous"),t.bundle=(this._firestore,this.ref.path,"NOT SUPPORTED"),t)}}Ut._jsonSchemaVersion="firestore/documentSnapshot/1.0",Ut._jsonSchema={type:he("string",Ut._jsonSchemaVersion),bundleSource:he("string","DocumentSnapshot"),bundleName:he("string"),bundle:he("string")};class xi extends Ut{data(e={}){return super.data(e)}}class On{constructor(e,t,r,i){this._firestore=e,this._userDataWriter=t,this._snapshot=i,this.metadata=new Sn(i.hasPendingWrites,i.fromCache),this.query=r}get docs(){const e=[];return this.forEach((t=>e.push(t))),e}get size(){return this._snapshot.docs.size}get empty(){return this.size===0}forEach(e,t){this._snapshot.docs.forEach((r=>{e.call(t,new xi(this._firestore,this._userDataWriter,r.key,r,new Sn(this._snapshot.mutatedKeys.has(r.key),this._snapshot.fromCache),this.query.converter))}))}docChanges(e={}){const t=!!e.includeMetadataChanges;if(t&&this._snapshot.excludesMetadataChanges)throw new U(D.INVALID_ARGUMENT,"To include metadata changes with your document changes, you must also pass { includeMetadataChanges:true } to onSnapshot().");return this._cachedChanges&&this._cachedChangesIncludeMetadataChanges===t||(this._cachedChanges=(function(i,s){if(i._snapshot.oldDocs.isEmpty()){let a=0;return i._snapshot.docChanges.map((c=>{const u=new xi(i._firestore,i._userDataWriter,c.doc.key,c.doc,new Sn(i._snapshot.mutatedKeys.has(c.doc.key),i._snapshot.fromCache),i.query.converter);return c.doc,{type:"added",doc:u,oldIndex:-1,newIndex:a++}}))}{let a=i._snapshot.oldDocs;return i._snapshot.docChanges.filter((c=>s||c.type!==3)).map((c=>{const u=new xi(i._firestore,i._userDataWriter,c.doc.key,c.doc,new Sn(i._snapshot.mutatedKeys.has(c.doc.key),i._snapshot.fromCache),i.query.converter);let h=-1,f=-1;return c.type!==0&&(h=a.indexOf(c.doc.key),a=a.delete(c.doc.key)),c.type!==1&&(a=a.add(c.doc),f=a.indexOf(c.doc.key)),{type:zb(c.type),doc:u,oldIndex:h,newIndex:f}}))}})(this,t),this._cachedChangesIncludeMetadataChanges=t),this._cachedChanges}toJSON(){if(this.metadata.hasPendingWrites)throw new U(D.FAILED_PRECONDITION,"QuerySnapshot.toJSON() attempted to serialize a document with pending writes. Await waitForPendingWrites() before invoking toJSON().");const e={};e.type=On._jsonSchemaVersion,e.bundleSource="QuerySnapshot",e.bundleName=Na.newId(),this._firestore._databaseId.database,this._firestore._databaseId.projectId;const t=[],r=[],i=[];return this.docs.forEach((s=>{s._document!==null&&(t.push(s._document),r.push(this._userDataWriter.convertObjectMap(s._document.data.value.mapValue.fields,"previous")),i.push(s.ref.path))})),e.bundle=(this._firestore,this.query._query,e.bundleName,"NOT SUPPORTED"),e}}function zb(n){switch(n){case 0:return"added";case 2:case 3:return"modified";case 1:return"removed";default:return G(61501,{type:n})}}/**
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
 */function ot(n){n=We(n,ie);const e=We(n.firestore,hn);return Nb(Ls(e),n._key).then((t=>ym(e,n,t)))}On._jsonSchemaVersion="firestore/querySnapshot/1.0",On._jsonSchema={type:he("string",On._jsonSchemaVersion),bundleSource:he("string","QuerySnapshot"),bundleName:he("string"),bundle:he("string")};class uc extends mm{constructor(e){super(),this.firestore=e}convertBytes(e){return new Ue(e)}convertReference(e){const t=this.convertDocumentKey(e,this.firestore._databaseId);return new ie(this.firestore,null,t)}}function _n(n,e,t){n=We(n,ie);const r=We(n.firestore,hn),i=gm(n.converter,e,t);return _m(r,[cm(Vs(r),"setDoc",n._key,i,n.converter!==null,t).toMutation(n._key,De.none())])}function yn(n,e,t,...r){n=We(n,ie);const i=We(n.firestore,hn),s=Vs(i);let a;return a=typeof(e=de(e))=="string"||e instanceof tt?um(s,"updateDoc",n._key,e,t,r):lm(s,"updateDoc",n._key,e),_m(i,[a.toMutation(n._key,De.exists(!0))])}function Jt(n,...e){var u,h,f;n=de(n);let t={includeMetadataChanges:!1,source:"default"},r=0;typeof e[r]!="object"||ud(e[r])||(t=e[r++]);const i={includeMetadataChanges:t.includeMetadataChanges,source:t.source};if(ud(e[r])){const p=e[r];e[r]=(u=p.next)==null?void 0:u.bind(p),e[r+1]=(h=p.error)==null?void 0:h.bind(p),e[r+2]=(f=p.complete)==null?void 0:f.bind(p)}let s,a,c;if(n instanceof ie)a=We(n.firestore,hn),c=bs(n._key.path),s={next:p=>{e[r]&&e[r](ym(a,n,p))},error:e[r+1],complete:e[r+2]};else{const p=We(n,Yn);a=We(p.firestore,hn),c=p._query;const g=new uc(a);s={next:y=>{e[r]&&e[r](new On(a,g,p,y))},error:e[r+1],complete:e[r+2]},jb(n._query)}return(function(g,y,R,P){const b=new nm(P),O=new Wp(y,b,R);return g.asyncQueue.enqueueAndForget((async()=>Hp(await sa(g),O))),()=>{b.Nu(),g.asyncQueue.enqueueAndForget((async()=>zp(await sa(g),O)))}})(Ls(a),c,i,s)}function _m(n,e){return(function(r,i){const s=new ft;return r.asyncQueue.enqueueAndForget((async()=>gb(await Cb(r),i,s))),s.promise})(Ls(n),e)}function ym(n,e,t){const r=t.docs.get(e._key),i=new uc(n);return new Ut(n,i,e._key,r,new Sn(t.hasPendingWrites,t.fromCache),e.converter)}/**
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
 */const Wb={maxAttempts:5};function _r(n,e){if((n=de(n)).firestore!==e)throw new U(D.INVALID_ARGUMENT,"Provided document reference is from a different Firestore instance.");return n}/**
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
 */class Kb{constructor(e,t){this._firestore=e,this._transaction=t,this._dataReader=Vs(e)}get(e){const t=_r(e,this._firestore),r=new Hb(this._firestore);return this._transaction.lookup([t._key]).then((i=>{if(!i||i.length!==1)return G(24041);const s=i[0];if(s.isFoundDocument())return new fs(this._firestore,r,s.key,s,t.converter);if(s.isNoDocument())return new fs(this._firestore,r,t._key,null,t.converter);throw G(18433,{doc:s})}))}set(e,t,r){const i=_r(e,this._firestore),s=gm(i.converter,t,r),a=cm(this._dataReader,"Transaction.set",i._key,s,i.converter!==null,r);return this._transaction.set(i._key,a),this}update(e,t,r,...i){const s=_r(e,this._firestore);let a;return a=typeof(t=de(t))=="string"||t instanceof tt?um(this._dataReader,"Transaction.update",s._key,t,r,i):lm(this._dataReader,"Transaction.update",s._key,t),this._transaction.update(s._key,a),this}delete(e){const t=_r(e,this._firestore);return this._transaction.delete(t._key),this}}/**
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
 */class Yb extends Kb{constructor(e,t){super(e,t),this._firestore=e}get(e){const t=_r(e,this._firestore),r=new uc(this._firestore);return super.get(e).then((i=>new Ut(this._firestore,r,t._key,i._document,new Sn(!1,!1),t.converter)))}}function Qb(n,e,t){n=We(n,hn);const r={...Wb,...t};return(function(s){if(s.maxAttempts<1)throw new U(D.INVALID_ARGUMENT,"Max attempts must be at least 1")})(r),(function(s,a,c){const u=new ft;return s.asyncQueue.enqueueAndForget((async()=>{const h=await kb(s);new Sb(s.asyncQueue,h,c,a,u).ju()})),u.promise})(Ls(n),(i=>e(new Yb(n,i))),r)}/**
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
 */function aa(){return new Qr("deleteField")}(function(e,t=!0){(function(i){Hn=i})(qn),Vn(new on("firestore",((r,{instanceIdentifier:i,options:s})=>{const a=r.getProvider("app").getImmediate(),c=new hn(new FT(r.getProvider("auth-internal")),new GT(a,r.getProvider("app-check-internal")),(function(h,f){if(!Object.prototype.hasOwnProperty.apply(h.options,["projectId"]))throw new U(D.INVALID_ARGUMENT,'"projectId" not provided in firebase.initializeApp.');return new Dr(h.options.projectId,f)})(a,i),a);return s={useFetchStreams:t,...s},c._setSettings(s),c}),"PUBLIC").setMultipleInstances(!0)),Dt(ph,mh,e),Dt(ph,mh,"esm2020")})();const Vv=[{id:"loved",label:"Loved it"},{id:"ok",label:"Okay"},{id:"disliked",label:"Didn’t like it"}],Jb={disliked:2,ok:4,loved:5};function Xb(n){return n==="loved"||n==="ok"||n==="disliked"}function Em(n){return Array.isArray(n)?n.filter(e=>!!e&&typeof e=="object"&&typeof e.userId=="string"):[]}function Zb(n){return Xb(n.outcome)?n.outcome:typeof n.rating!="number"?null:n.rating>=5?"loved":n.rating>=3?"ok":"disliked"}function Im(n,e){return Date.parse(e.updatedAt??e.createdAt)-Date.parse(n.updatedAt??n.createdAt)}function ev(n,e){return[...n].filter(t=>t.userId===e).sort(Im)[0]??null}function Mv(n){const e=new Map;for(const t of Em(n).sort(Im)){if(e.has(t.userId))continue;const r=Zb(t);r&&e.set(t.userId,{userId:t.userId,userName:t.userName,verdict:r})}return[...e.values()]}function tv(n,e){const t=ev(n,e.userId);if(e.verdict===null)return!t||t.comment||t.photoUrl?[...n]:n.filter(i=>i!==t);const r={outcome:e.verdict,rating:Jb[e.verdict]};return t?n.map(i=>i===t?{...i,...r,updatedAt:e.now}:i):[...n,{id:`${e.userId}-${Date.parse(e.now)}`,recipeId:e.recipeId,userId:e.userId,userName:e.userName,...r,source:"detail",createdAt:e.now}]}const qe="test-family",ht={id:"test-user",email:"test@emilioharrison.com",displayName:"Emilio Test",photoURL:"",familyId:qe,role:"admin",joinedAt:"2026-01-01T00:00:00.000Z"},hc={id:"test-partner",email:"partner@emilioharrison.com",displayName:"Lieffort Test",photoURL:"",familyId:qe,role:"user",joinedAt:"2026-01-02T00:00:00.000Z"};function nv(){return{id:qe,name:"Lieffort Harrison",members:[ht.id,hc.id],createdBy:ht.id,createdAt:"2026-01-01T00:00:00.000Z",lastUpdated:"2026-12-22T00:00:00.000Z",dietaryExclusions:[],aisleOrder:[...kg],pantryStaples:[...Lg]}}function rv(){const n=(a,c,u)=>{const[h]=Cg([{name:c,amount:a,...u?{prep:u}:{}}]);return{...h,aisle:Dg(c)}},e=(a,c)=>({leadIn:a,segments:In(c)}),t=[n("5 tbsp","unsalted butter","divided"),n("1","yellow onion","diced"),n("3","carrots","peeled and sliced"),n("2 stalks","celery","sliced"),n("3 cloves","garlic","minced"),n("1 tbsp","fresh thyme","leaves only"),n("1/3 cup","all-purpose flour"),n("2 cups","chicken broth"),n("1/2 cup","heavy cream"),n("1 tsp","kosher salt"),n("1/2 tsp","black pepper"),n("3 cups","cooked chicken","shredded"),n("1 cup","frozen peas")],r=[n("1 sheet","puff pastry","thawed"),n("1","egg","beaten")],i=["Preheat the oven to 400°F and put a rack in the middle.","Melt 4 tbsp of the butter in a Dutch oven over medium heat. Add the onion, carrots, celery and salt and cook until soft but not browned, about 8 minutes.","Stir in the garlic and thyme until fragrant, about 1 minute.","Sprinkle in the flour and stir until it smells a little nutty, about 2 minutes.","Pour in the broth a little at a time, stirring. Add the cream and pepper and simmer until it coats the back of a spoon, about 5 minutes.","Take the pot off the heat. Fold in the chicken, the peas and the remaining butter.","Lay the puff pastry over the pot, tuck in the edges and cut three slits in the top.","Brush with the egg and bake until deep golden, 30 to 35 minutes.","Rest for 10 minutes before serving."],s=a=>`- ${a.amount} ${a.name}${a.prep?`, ${a.prep}`:""}`;return{id:"recipe-potpie",familyId:qe,createdBy:ht.id,title:"Sunday Chicken Pot Pie",subtitle:"Puff pastry lid, thyme cream sauce",protein:"Chicken",servings:6,prepTime:35,cookTime:45,equipment:["Dutch Oven"],tags:["Comfort Food"],ingredients:[...t,...r],steps:i,sourceText:["Sunday Chicken Pot Pie","Serves 6 | Prep 35 min | Cook 45 min","Ingredients:",...[...t,...r].map(s),"Directions:",...i.map((a,c)=>`${c+1}. ${a}`)].join(`
`),normalizationStatus:"complete",createdAt:"2026-12-09T12:00:00.000Z",updatedAt:"2026-12-19T12:00:00.000Z",cookingLayout:{activeMinutes:35,totalMinutes:80,servings:6,equipment:["Dutch Oven"],tags:["Comfort Food"],allergens:["Dairy","Gluten","Eggs"],ingredientGroups:[{label:"Filling",items:t},{label:"Pastry top",items:r}],stepPhases:[{title:"Make the filling",steps:[e("Preheat the oven","Preheat the oven to 400°F and put a rack in the middle."),e("Melt the butter","Melt {{4 tbsp}} unsalted butter in a Dutch oven over medium heat. Add the yellow onion, carrots, celery and kosher salt and cook until *soft but not browned*, about 8 minutes."),e("Stir in the garlic","Stir in the garlic and fresh thyme until *fragrant*, about 1 minute."),e("Sprinkle in the flour","Sprinkle in the all-purpose flour and stir until it *smells a little nutty*, about 2 minutes."),e("Pour in the broth","Pour in the chicken broth a little at a time, stirring. Add the heavy cream and black pepper and simmer until it *coats the back of a spoon*, about 5 minutes."),e("Take the pot off the heat","Take the pot off the heat. Fold in the cooked chicken, frozen peas and the remaining butter.")]},{title:"Top and bake",steps:[e("Lay the puff pastry","Lay the puff pastry over the pot, tuck in the edges and cut three slits in the top."),e("Brush with the egg","Brush with the egg and bake until *deep golden*, 30 to 35 minutes."),e("Rest for 10 minutes","Rest for 10 minutes before serving.")]}]}}}function iv(){return[{id:"recipe-chicken",familyId:qe,createdBy:ht.id,title:"Skillet Lemon Herb Chicken Thighs",subtitle:"Crisp weeknight chicken with softened sweet onion",description:"Dredged chicken thighs seared golden in a cast-iron skillet with sliced yellow onion.",protein:"Chicken",images:["/protected/meals/api/uploads/fixture-chicken-1.png","/protected/meals/api/uploads/fixture-chicken-2.png"],thumbUrl:"/protected/meals/api/uploads/fixture-chicken-1.png",servings:4,prepTime:20,cookTime:20,equipment:["Skillet","Mixing Bowl"],tags:["Weeknight","Kid-Friendly"],ingredients:[{id:"c1",name:"boneless chicken thighs",amount:"1 lb",quantity:1,unit:"lb",aisle:"Meat & Seafood",original:"1 lb boneless chicken thighs"},{id:"c2",name:"all-purpose flour",amount:"1 cup",quantity:1,unit:"cup",aisle:"Pantry",original:"1 cup all-purpose flour"},{id:"c3",name:"yellow onion",amount:"1",quantity:1,unit:"piece",prep:"thinly sliced",aisle:"Produce",original:"1 yellow onion, thinly sliced"},{id:"c4",name:"olive oil",amount:"2 tbsp",quantity:2,unit:"tbsp",aisle:"Pantry",original:"2 tbsp olive oil"},{id:"c5",name:"kosher salt",amount:"1/2 tsp",quantity:.5,unit:"tsp",aisle:"Pantry",original:"1/2 tsp kosher salt"}],steps:["Pat 1 lb boneless chicken thighs dry and toss with 1 cup all-purpose flour and 1/2 tsp kosher salt.","Warm 2 tbsp olive oil over medium-high heat and sear the chicken until deep golden brown, about 5 minutes per side.","Add 1 sliced yellow onion and cook until fragrant and translucent, about 4 minutes."],sourceText:["Skillet Lemon Herb Chicken Thighs","Serves 4 | Prep 20 min | Cook 20 min","Ingredients:","- 1 lb boneless chicken thighs","- 1 cup all-purpose flour","- 1 yellow onion, thinly sliced","- 2 tbsp olive oil","- 1/2 tsp kosher salt","Directions:","1. Pat chicken thighs dry and dredge in flour and kosher salt.","2. Sear in olive oil until deep golden brown, about 5 minutes per side.","3. Cook sliced yellow onion until fragrant and translucent."].join(`
`),normalizationStatus:"complete",normalizedAt:"2026-12-20T12:00:00.000Z",createdAt:"2026-12-10T12:00:00.000Z",updatedAt:"2026-12-20T12:00:00.000Z",cookingLayout:{activeMinutes:20,totalMinutes:40,servings:4,equipment:["Skillet","Mixing Bowl"],tags:["Weeknight","Kid-Friendly"],allergens:["gluten"],ingredientGroups:[{label:"For the Chicken",items:[{name:"boneless chicken thighs",amount:"1 lb",quantity:1,unit:"lb",aisle:"Meat & Seafood"},{name:"all-purpose flour",amount:"1 cup",quantity:1,unit:"cup",aisle:"Pantry"},{name:"yellow onion",amount:"1",quantity:1,unit:"piece",prep:"thinly sliced",aisle:"Produce"},{name:"olive oil",amount:"2 tbsp",quantity:2,unit:"tbsp",aisle:"Pantry"},{name:"kosher salt",amount:"1/2 tsp",quantity:.5,unit:"tsp",aisle:"Pantry"}]}],stepPhases:[{title:"Prepare & Dredge",steps:[{leadIn:"Coat the chicken",segments:In("Pat {{1 lb}} boneless chicken thighs dry and toss with {{1 cup}} all-purpose flour and {{1/2 tsp}} kosher salt."),techniqueNote:"Drying the thighs first keeps the crust crisp instead of steaming."}]},{title:"Sear & Finish",steps:[{leadIn:"Sear until golden",segments:In("Warm {{2 tbsp}} olive oil over medium-high heat and sear the chicken until *deep golden brown*, about 5 minutes per side."),techniqueNote:"Avoid crowding the skillet so the exterior browns evenly."},{leadIn:"Soften the onion",segments:In("Add {{1}} yellow onion and cook until *fragrant and translucent*, about 4 minutes.")}]}]}},{id:"recipe-pasta",familyId:qe,createdBy:hc.id,title:"Garlicky Chicken & Cilantro Pasta",subtitle:"Bright weeknight skillet pasta with fresh herbs",description:"Quick pasta tossed with browned chicken thighs, diced onion, olive oil, and cilantro.",protein:"Chicken",servings:4,prepTime:25,cookTime:10,equipment:["Dutch Oven","Skillet"],tags:["Weeknight"],ingredients:[{id:"p1",name:"boneless chicken thighs",amount:"1 lb",quantity:1,unit:"lb",aisle:"Meat & Seafood",original:"1 lb boneless chicken thighs"},{id:"p2",name:"yellow onion",amount:"1/2",quantity:.5,unit:"piece",prep:"diced",aisle:"Produce",original:"1/2 yellow onion, diced"},{id:"p3",name:"olive oil",amount:"1/4 cup",quantity:.25,unit:"cup",aisle:"Pantry",original:"1/4 cup olive oil"},{id:"p4",name:"fresh cilantro",amount:"1 bunch",quantity:1,unit:"bunch",aisle:"Produce",original:"1 bunch fresh cilantro"},{id:"p5",name:"dried pasta",amount:"8 oz",quantity:8,unit:"oz",aisle:"Pantry",original:"8 oz dried pasta"}],steps:["Boil 8 oz dried pasta in salted water until al dente, reserving half a cup of pasta water.","Warm 1/4 cup olive oil in a skillet, cook 1 lb chicken thighs with 1/2 yellow onion until browned, then fold in pasta and 1 bunch fresh cilantro."],sourceText:["Garlicky Chicken & Cilantro Pasta","Serves 4 | Prep 25 min | Cook 10 min","Ingredients:","- 1 lb boneless chicken thighs","- 1/2 yellow onion, diced","- 1/4 cup olive oil","- 1 bunch fresh cilantro","- 8 oz dried pasta","Directions:","1. Boil dried pasta until al dente.","2. Cook chicken and onion in olive oil, then toss with pasta and fresh cilantro."].join(`
`),normalizationStatus:"complete",normalizedAt:"2026-12-21T12:00:00.000Z",createdAt:"2026-12-12T12:00:00.000Z",updatedAt:"2026-12-21T12:00:00.000Z",cookingLayout:{activeMinutes:25,totalMinutes:35,servings:4,equipment:["Dutch Oven","Skillet"],tags:["Weeknight"],allergens:["gluten"],ingredientGroups:[{label:"Pasta & Skillet",items:[{name:"boneless chicken thighs",amount:"1 lb",quantity:1,unit:"lb",aisle:"Meat & Seafood"},{name:"yellow onion",amount:"1/2",quantity:.5,unit:"piece",prep:"diced",aisle:"Produce"},{name:"olive oil",amount:"1/4 cup",quantity:.25,unit:"cup",aisle:"Pantry"},{name:"fresh cilantro",amount:"1 bunch",quantity:1,unit:"bunch",aisle:"Produce"},{name:"dried pasta",amount:"8 oz",quantity:8,unit:"oz",aisle:"Pantry"}]}],stepPhases:[{title:"Boil & Toss",steps:[{leadIn:"Cook the pasta",segments:In("Boil {{8 oz}} dried pasta in salted water until *al dente*, reserving half a cup of pasta water.")},{leadIn:"Brown chicken & aromatics",segments:In("Warm {{1/4 cup}} olive oil in a skillet, cook {{1 lb}} boneless chicken thighs with {{1/2}} yellow onion until cooked through, then fold in pasta and {{1 bunch}} fresh cilantro.")}]}]}},rv(),{id:"recipe-legacy",familyId:qe,createdBy:ht.id,title:"Sheet Pan Roasted Sausage & Peppers",description:"An un-normalized legacy recipe ready to read, plan, and shop immediately.",protein:"Pork",servings:4,prepTime:15,cookTime:30,equipment:["Sheet Pan"],tags:["Leftovers"],ingredients:[{id:"l1",name:"italian sausage",amount:"1 lb",quantity:1,unit:"lb",aisle:"Meat & Seafood",original:"1 lb italian sausage"},{id:"l2",name:"bell pepper",amount:"2",quantity:2,unit:"piece",prep:"sliced",aisle:"Produce",original:"2 bell peppers, sliced"},{id:"l3",name:"olive oil",amount:"2 tbsp",quantity:2,unit:"tbsp",aisle:"Pantry",original:"2 tbsp olive oil"}],structuredIngredients:[{original:"1 lb italian sausage",name:"italian sausage",amount:1,unit:"lb",category:"Meat & Seafood"},{original:"2 bell peppers, sliced",name:"bell pepper",amount:2,unit:"piece",category:"Produce"},{original:"2 tbsp olive oil",name:"olive oil",amount:2,unit:"tbsp",category:"Pantry"}],steps:["Preheat the oven to 425°F and line a sheet pan.","Toss sliced bell peppers and Italian sausage with olive oil and roast 25 to 30 minutes until browned."],normalizationStatus:"idle",createdAt:"2026-12-01T12:00:00.000Z",updatedAt:"2026-12-01T12:00:00.000Z"}]}function ae(n){return structuredClone(n)}function sv(n,e){for(const t of n)t(ae(e))}function ov(){const n=new Map([[qe,nv()]]),e=new Map([[qe,[ae(ht),ae(hc)]]]),t=new Map(iv().map(C=>[C.id,C])),r=new Map,i=new Map,s=new Map;function a(C){const N={};for(const V of t.values())V.familyId===C&&(N[V.id]=ey(V));return{lastSyncedAt:new Date().toISOString(),recipes:N}}const c=new Map([[qe,a(qe)]]),u=new Map,h=new Map,f=new Map,p=new Map,g=new Map,y=new Map,R=new Map;function P(C,N,V,B){let F=C.get(N);return F||(F=new Set,C.set(N,F)),F.add(V),V(ae(B)),()=>{F==null||F.delete(V),F&&F.size===0&&C.delete(N)}}function b(C,N,V){const B=C.get(N);B&&sv(B,V)}const O=(C,N)=>`${C}::${N}`;return{subscribeHousehold(C,N){return P(u,C,N,n.get(C)??null)},async updateHouseholdSettings(C,N){const V=n.get(C);if(!V)throw new Error(`Household ${C} not found`);const B={...V,...N.name!==void 0?{name:N.name}:{},...N.dietaryExclusions!==void 0?{dietaryExclusions:[...N.dietaryExclusions]}:{},...N.aisleOrder!==void 0?{aisleOrder:[...N.aisleOrder]}:{},...N.pantryStaples!==void 0?{pantryStaples:[...N.pantryStaples]}:{},lastUpdated:new Date().toISOString()};n.set(C,B),b(u,C,B)},subscribeMembers(C,N){return P(h,C,N,e.get(C)??[])},async getIndexDoc(C){const N=c.get(C);return N?ae(N):null},subscribeIndexDoc(C,N){return P(f,C,N,c.get(C)??null)},async setIndexDoc(C,N){const V={lastSyncedAt:N.lastSyncedAt||new Date().toISOString(),recipes:ae(N.recipes)};c.set(C,V),b(f,C,V)},async upsertIndexEntry(C,N){const V=c.get(C)??{lastSyncedAt:new Date().toISOString(),recipes:{}},B={lastSyncedAt:new Date().toISOString(),recipes:{...V.recipes,[N.id]:ae(N)}};c.set(C,B),b(f,C,B)},async removeIndexEntry(C,N){const V=c.get(C);if(!V)return;const B={...V.recipes};delete B[N];const F={lastSyncedAt:new Date().toISOString(),recipes:B};c.set(C,F),b(f,C,F)},async syncIndexNow(C){const N=a(C);return c.set(C,N),b(f,C,N),{count:Object.keys(N.recipes).length,lastSyncedAt:N.lastSyncedAt}},async getRecipeDoc(C){const N=t.get(C);return N?ae(N):null},subscribeRecipe(C,N){return P(p,C,N,t.get(C)??null)},async saveRecipeDoc(C,N,V){var E;const B=new Date().toISOString(),F=t.get(C),T=(V==null?void 0:V.isCreate)??!F;let _;if(T)_={...ae(N),id:C,familyId:(V==null?void 0:V.familyId)??N.familyId??qe,createdBy:(V==null?void 0:V.createdBy)??N.createdBy??ht.id,title:((E=N.title)==null?void 0:E.trim())||"Untitled Recipe",createdAt:N.createdAt??B,updatedAt:B};else{if(!F)throw new Error(`Recipe ${C} not found`);const A=typeof F.sourceText=="string"&&F.sourceText.length>0?F.sourceText:N.sourceText;_={...ae(F),...ae(N),id:F.id,familyId:F.familyId,createdBy:F.createdBy,createdAt:F.createdAt,...A!==void 0?{sourceText:A}:{},updatedAt:B}}return t.set(C,_),b(p,C,_),ae(_)},async getRecipeData(C,N){const V=r.get(O(C,N));return V?ae(V):null},subscribeRecipeData(C,N,V){const B=O(C,N);return P(g,B,V,r.get(B)??null)},async saveRecipeData(C,N,V){const B=O(C,N),F=r.get(B),T=new Date().toISOString(),_={...F?ae(F):{id:N},...V.pinnedNote!==void 0?{pinnedNote:V.pinnedNote}:{},updatedAt:T};r.set(B,_),b(g,B,_)},async saveVerdict(C,N,V){const B=O(C,N),F=r.get(B),T={...F?ae(F):{id:N},reviews:tv(Em(F==null?void 0:F.reviews),{recipeId:N,userId:ht.id,userName:ht.displayName,verdict:V,now:new Date().toISOString()})};r.set(B,T),b(g,B,T)},subscribeWeeklyPlan(C,N,V){const B=O(C,N);return P(y,B,V,i.get(B)??null)},async updateWeeklyPlan(C,N,V){var E;const B=O(C,N),F=ae(((E=i.get(B))==null?void 0:E.meals)??[]),T=V(F);if(T===null)return F;const _={weekStartDate:N,updatedAt:new Date().toISOString(),meals:ae(T)};return i.set(B,_),b(y,B,_),ae(_.meals)},subscribeGroceryList(C,N,V){const B=O(C,N);return P(R,B,V,s.get(B)??null)},async saveGroceryList(C,N,V){const B=O(C,N),F={weekStartDate:N,updatedAt:new Date().toISOString(),itemsByKey:ae(V)};s.set(B,F),b(R,B,F)},async applyGroceryPatch(C,N,V,B){const F=O(C,N),T=s.get(F),_=ae((T==null?void 0:T.itemsByKey)??(B==null?void 0:B.itemsByKey)??{}),E=new Date().toISOString();let A=!1;if(V.set)for(const[v,I]of Object.entries(V.set))_[v]=ae(I),A=!0;if(V.fields)for(const v of V.fields){const I=_[v.key];if(!I)continue;const ge={...I};for(const[Ye,Xr]of Object.entries(v.fields))Xr===void 0?delete ge[Ye]:ge[Ye]=ae(Xr);_[v.key]=ge,A=!0}if(V.remove)for(const v of V.remove)delete _[v],A=!0;if(T&&!A)return;const w={weekStartDate:N,updatedAt:E,itemsByKey:_};s.set(F,w),b(R,F,w)}}}const Dn={},av="/protected/meals";function fd(n){const e=n.startsWith("/")?n:`/${n}`;return`${av}${e}`}const cv=/^\d{4}-\d{2}-\d{2}$/;function ca(n){return cv.test(n)}function je(n){if(Array.isArray(n))return n.map(e=>je(e));if(n!==null&&typeof n=="object"){const e={};for(const[t,r]of Object.entries(n))r!==void 0&&(e[t]=je(r));return e}return n}const lv=new Set(["id","familyId","createdBy","title","subtitle","description","servings","prepTime","cookTime","equipment","tags","dietary","protein","mealType","dishType","cuisine","difficulty","creationMethod","ingredients","structuredIngredients","ingredientGroups","steps","stepGroups","sourceUrl","sourceLabel","sourceText","sourceImage","finishedImage","images","thumbUrl","normalizationStatus","cookingLayout","createdAt","updatedAt"]),uv=new Set(["title","subtitle","description","servings","prepTime","cookTime","equipment","tags","dietary","protein","mealType","dishType","cuisine","difficulty","ingredients","structuredIngredients","ingredientGroups","steps","stepGroups","sourceUrl","sourceLabel","sourceText","sourceImage","finishedImage","images","thumbUrl","normalizationStatus","cookingLayout","updatedAt"]);function pd(n,e){const t={};for(const[r,i]of Object.entries(n))e.has(r)&&i!==void 0&&(t[r]=je(i));return t}function Xt(n){return n instanceof Error?n:new Error(String(n))}let la=null;function Uv(n){la=n}function Tm(){return la!==null?la:(Dn==null?void 0:Dn.PUBLIC_TEST_MODE)==="true"}const hv=(Dn==null?void 0:Dn.PUBLIC_TEST_MODE)==="true",wm={apiKey:"",authDomain:void 0,projectId:void 0,storageBucket:void 0,messagingSenderId:void 0,appId:void 0};let Am=!!wm.apiKey;const dv=typeof window<"u"&&!hv&&Am;let kt=dv?ef()[0]??Ia(wm):null,Fi=kt?Vf(kt):null,ua=kt?sm(kt):null;const xv=new at;function Fv(n){typeof window>"u"||Tm()||kt||!(n!=null&&n.apiKey)||(kt=ef()[0]??Ia(n),Fi=Vf(kt),ua=sm(kt),Am=!0)}function pe(){if(!ua)throw new Error("Firebase Firestore is not initialized in this environment");return ua}const Bi="Couldn't save to your meal plan. Check your signal and try again.",fv=12e3,pv=new Set(["unavailable","deadline-exceeded","cancelled","aborted"]);async function mv(n,e,t,r,i=fv){if(!ca(t))throw new Error(`Invalid week ID: ${t}`);const s=ye(n,"families",e,"weeklyPlans",t);let a=!1,c;const u=Qb(n,async f=>{const p=await f.get(s);if(a)throw new Error(Bi);const g=p.exists()?p.data().meals:void 0,y=Array.isArray(g)?g:[],R=r(y);if(R===null)return y;const P=R.map(b=>je({recipeId:b.recipeId,day:b.day??null,servingsMultiplier:b.servingsMultiplier,isCooked:b.isCooked,addedAt:b.addedAt}));return f.set(s,{weekStartDate:t,updatedAt:new Date().toISOString(),meals:P}),P}),h=new Promise((f,p)=>{c=setTimeout(()=>{a=!0,p(new Error(Bi))},i)});try{return await Promise.race([u,h])}catch(f){const p=String((f==null?void 0:f.code)??"");throw pv.has(p)?new Error(Bi):f}finally{clearTimeout(c),u.catch(()=>{})}}const gv={subscribeHousehold(n,e,t){const r=ye(pe(),"families",n);return Jt(r,i=>{if(!i.exists()){e(null);return}e({id:i.id,...i.data()})},i=>t==null?void 0:t(Xt(i)))},async updateHouseholdSettings(n,e){const t=ye(pe(),"families",n),r={lastUpdated:new Date().toISOString()};e.name!==void 0&&(r.name=e.name),e.dietaryExclusions!==void 0&&(r.dietaryExclusions=[...e.dietaryExclusions]),e.aisleOrder!==void 0&&(r.aisleOrder=[...e.aisleOrder]),e.pantryStaples!==void 0&&(r.pantryStaples=[...e.pantryStaples]),await yn(t,r)},subscribeMembers(n,e,t){const r=qb(Db(pe(),"users"),$b("familyId","==",n));return Jt(r,i=>{const s=i.docs.map(a=>{const c=a.data();return{id:a.id,email:typeof c.email=="string"?c.email:void 0,displayName:typeof c.displayName=="string"&&c.displayName||typeof c.email=="string"&&c.email||a.id,photoURL:typeof c.photoURL=="string"?c.photoURL:void 0,familyId:typeof c.familyId=="string"?c.familyId:null,role:typeof c.role=="string"?c.role:void 0,joinedAt:typeof c.joinedAt=="string"?c.joinedAt:void 0}});e(s)},i=>t==null?void 0:t(Xt(i)))},async getIndexDoc(n){const e=ye(pe(),"families",n,"meta","recipeIndex"),t=await ot(e);return t.exists()?t.data():null},subscribeIndexDoc(n,e,t){const r=ye(pe(),"families",n,"meta","recipeIndex");return Jt(r,i=>e(i.exists()?i.data():null),i=>t==null?void 0:t(Xt(i)))},async setIndexDoc(n,e){const t=ye(pe(),"families",n,"meta","recipeIndex");await _n(t,{lastSyncedAt:e.lastSyncedAt||new Date().toISOString(),recipes:je(e.recipes)})},async upsertIndexEntry(n,e){const t=ye(pe(),"families",n,"meta","recipeIndex"),r=new Date().toISOString(),i=je(e);if(!(await ot(t)).exists()){await _n(t,{lastSyncedAt:r,recipes:{[e.id]:i}});return}await yn(t,new tt("recipes",e.id),i,"lastSyncedAt",r)},async removeIndexEntry(n,e){const t=ye(pe(),"families",n,"meta","recipeIndex");(await ot(t)).exists()&&await yn(t,new tt("recipes",e),aa(),"lastSyncedAt",new Date().toISOString())},async syncIndexNow(n){const e=await fetch(fd("/api/sync-index"),{method:"POST",credentials:"include"});if(!e.ok){const t=await e.json().catch(()=>null);throw new Error((t==null?void 0:t.error)||`Failed to sync library index (${e.status})`)}return await e.json()},async getRecipeDoc(n){const e=ye(pe(),"recipes",n),t=await ot(e);return t.exists()?{id:t.id,...t.data()}:null},subscribeRecipe(n,e,t){const r=ye(pe(),"recipes",n);return Jt(r,i=>{if(!i.exists()){e(null);return}e({id:i.id,...i.data()})},i=>t==null?void 0:t(Xt(i)))},async saveRecipeDoc(n,e,t){var c,u,h;const r=ye(pe(),"recipes",n),i=new Date().toISOString();if(t!=null&&t.isCreate){const f=t.familyId??e.familyId,p=t.createdBy??e.createdBy??((c=Fi==null?void 0:Fi.currentUser)==null?void 0:c.uid);if(!f||!p)throw new Error("Creating a recipe requires familyId and createdBy");const g=pd({...e,id:n,familyId:f,createdBy:p,title:((u=e.title)==null?void 0:u.trim())||"Untitled Recipe",createdAt:e.createdAt??i,updatedAt:i},lv);return await _n(r,g),g}const s=pd({...e,updatedAt:i},uv);if("sourceText"in s){const f=await ot(r),p=f.exists()?(h=f.data())==null?void 0:h.sourceText:void 0;typeof p=="string"&&p.length>0&&delete s.sourceText}await yn(r,s);const a=await ot(r);return a.exists()?{id:a.id,...a.data()}:{id:n,...e,updatedAt:i}},async getRecipeData(n,e){const t=ye(pe(),"families",n,"recipeData",e),r=await ot(t);return r.exists()?{id:r.id,...r.data()}:null},subscribeRecipeData(n,e,t,r){const i=ye(pe(),"families",n,"recipeData",e);return Jt(i,s=>{if(!s.exists()){t(null);return}t({id:s.id,...s.data()})},s=>r==null?void 0:r(Xt(s)))},async saveRecipeData(n,e,t){const r=ye(pe(),"families",n,"recipeData",e),s={updatedAt:new Date().toISOString()};if(t.pinnedNote!==void 0&&(s.pinnedNote=t.pinnedNote),!(await ot(r)).exists()){await _n(r,{id:e,...s});return}await yn(r,s)},async saveVerdict(n,e,t){const r=await fetch(fd(`/api/recipes/${encodeURIComponent(e)}/verdict`),{method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify({verdict:t})});if(r.ok)return;const i=await r.json().catch(()=>null);throw new Error((i==null?void 0:i.error)||"Could not save your answer. Please try again.")},subscribeWeeklyPlan(n,e,t,r){const i=ye(pe(),"families",n,"weeklyPlans",e);return Jt(i,{includeMetadataChanges:!0},s=>s.exists()?t(s.data(),{confirmed:!0}):t(null,{confirmed:!s.metadata.fromCache}),s=>r==null?void 0:r(Xt(s)))},async updateWeeklyPlan(n,e,t){if(typeof navigator<"u"&&navigator.onLine===!1)throw new Error(Bi);return mv(pe(),n,e,t)},subscribeGroceryList(n,e,t,r){const i=ye(pe(),"families",n,"groceryLists",e);return Jt(i,s=>t(s.exists()?s.data():null),s=>r==null?void 0:r(Xt(s)))},async saveGroceryList(n,e,t){if(!ca(e))throw new Error(`Invalid week ID: ${e}`);const r=ye(pe(),"families",n,"groceryLists",e);await _n(r,{weekStartDate:e,updatedAt:new Date().toISOString(),itemsByKey:je(t)})},async applyGroceryPatch(n,e,t,r){var y;if(!ca(e))throw new Error(`Invalid week ID: ${e}`);const i=ye(pe(),"families",n,"groceryLists",e),s=new Date().toISOString(),a=await ot(i);if(!a.exists()){const R=r!=null&&r.itemsByKey?je(structuredClone(r.itemsByKey)):{};if(t.set)for(const[P,b]of Object.entries(t.set))R[P]=je(b);if(t.fields)for(const P of t.fields){const b=R[P.key];if(!b)continue;const O={...b};for(const[C,N]of Object.entries(P.fields))N===void 0?delete O[C]:O[C]=je(N);R[P.key]=O}if(t.remove)for(const P of t.remove)delete R[P];await _n(i,{weekStartDate:e,updatedAt:s,itemsByKey:R});return}const c=(y=a.data())==null?void 0:y.itemsByKey,u=_v(c,t);if(u.length===0)return;const h=[];for(const[R,P]of u)h.push(R,P);h.push("weekStartDate",e,"updatedAt",s);const[f,p,...g]=h;await yn(i,f,p,...g)}};function _v(n,e){const t=Z_(n),r=new Set(e.remove??[]),i=[];if(e.set)for(const[s,a]of Object.entries(e.set))r.has(s)||i.push([new tt("itemsByKey",s),je(a)]);if(e.fields){for(const s of e.fields)if(!(r.has(s.key)||!(Object.prototype.hasOwnProperty.call(t,s.key)&&t[s.key]!=null)))for(const[c,u]of Object.entries(s.fields))i.push([new tt("itemsByKey",s.key,c),u===void 0?aa():je(u)])}if(e.remove)for(const s of e.remove)i.push([new tt("itemsByKey",s),aa()]);return i}let Ao=null;function Bv(){return Tm()?(Ao||(Ao=ov()),Ao):gv}export{Ev as A,wv as B,Av as C,kg as D,Z_ as E,da as F,yv as G,ig as H,Iv as I,Lg as J,ca as K,Tv as L,Uv as M,Fv as N,bv as O,yd as P,vv as Q,Mv as R,qe as T,Vv as V,Tm as a,ht as b,Fi as c,Ov as d,Dv as e,md as f,Bv as g,xv as h,Cv as i,ey as j,wg as k,Pv as l,fd as m,Ed as n,Nv as o,In as p,Fe as q,fa as r,kv as s,Dg as t,ng as u,Sv as v,Cg as w,vo as x,ha as y,Rv as z};
