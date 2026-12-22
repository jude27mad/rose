// These phrases change with the speaker or the listener. The gift form says
// which form the rose uses.
const spokenAs = {
  Hindi:'as a man speaking', Urdu:'as a man speaking', Punjabi:'as a man speaking', Hebrew:'as a man speaking',
  Amharic:'to a woman', Hausa:'to a woman', Vietnamese:'as a man speaking to a woman'
};

// The English keys are also used in shared URLs. Keep the script and aliases
// independent of the order and packing of the rose's lettering atlas.
function setupLanguages(list, find, choose) {
  const names = {
    English: ['en','English'],
    Arabic: ['ar','العربية','عربي','العربيه','اللغة العربية','بحبك','Arabi','Arabe','Arabisch'],
    French: ['fr','Français'],
    Spanish: ['es','Español','Castellano'],
    Italian: ['it','Italiano'],
    Portuguese: ['pt','Português','Brasil','Brazilian Portuguese'],
    German: ['de','Deutsch'],
    Japanese: ['ja','日本語','Nihongo','にほんご'],
    'Mandarin Chinese': ['zh','中文','普通话','普通話','汉语','漢語','國語','国语','華語','华语','Chinese Mandarin','我愛你','Zhongwen','Putonghua'],
    Korean: ['ko','한국어','한국말','조선말','Hangul','Hangugeo'],
    Turkish: ['tr','Türkçe'],
    Russian: ['ru','Русский','Русский язык','Russkiy'],
    Persian: ['fa','فارسی','Farsi','Parsi','پارسی'],
    Hindi: ['hi','हिन्दी','हिंदी'],
    Bengali: ['bn','বাংলা','Bangla'],
    Greek: ['el','Ελληνικά','Ellinika','Hellenic'],
    Swahili: ['sw','Kiswahili'],
    Vietnamese: ['vi','Tiếng Việt'],
    Thai: ['th','ไทย','ภาษาไทย'],
    Tagalog: ['tl','Tagalog','Filipino','Pilipino','fil'],
    Ukrainian: ['uk','Українська','Українська мова','Ukrainska','Украинский'],
    Polish: ['pl','Polski','Polszczyzna'],
    Dutch: ['nl','Nederlands','Vlaams','Flemish'],
    Romanian: ['ro','Română','Limba română'],
    Catalan: ['ca','Català','Valencià','Valencian'],
    Galician: ['gl','Galego'],
    Basque: ['eu','Euskara','Euskera'],
    Welsh: ['cy','Cymraeg'],
    Irish: ['ga','Gaeilge','Irish Gaelic'],
    'Scottish Gaelic': ['gd','Gàidhlig','Scots Gaelic'],
    Breton: ['br','Brezhoneg'],
    Icelandic: ['is','Íslenska'],
    Faroese: ['fo','Føroyskt'],
    Norwegian: ['no','Norsk','Bokmål','nb','Nynorsk','nn'],
    Danish: ['da','Dansk'],
    Swedish: ['sv','Svenska'],
    Finnish: ['fi','Suomi'],
    Estonian: ['et','Eesti','Eesti keel'],
    Latvian: ['lv','Latviešu','Latviešu valoda'],
    Lithuanian: ['lt','Lietuvių','Lietuvių kalba'],
    Hungarian: ['hu','Magyar'],
    Czech: ['cs','Čeština','Česky'],
    Slovak: ['sk','Slovenčina'],
    Slovene: ['sl','Slovenščina','Slovenian'],
    Croatian: ['hr','Hrvatski'],
    Macedonian: ['mk','Македонски','Makedonski'],
    Bulgarian: ['bg','Български','Balgarski'],
    Belarusian: ['be','Беларуская','Беларуская мова','Byelorussian'],
    Albanian: ['sq','Shqip'],
    Maltese: ['mt','Malti'],
    Luxembourgish: ['lb','Lëtzebuergesch'],
    'West Frisian': ['fy','Frysk','Western Frisian'],
    Esperanto: ['eo','Esperanto'],
    Yiddish: ['yi','ייִדיש','אידיש'],
    Hebrew: ['he','עברית','Ivrit'],
    Armenian: ['hy','Հայերեն','Hayeren'],
    Georgian: ['ka','ქართული','ქართული ენა','Kartuli'],
    Azerbaijani: ['az','Azərbaycanca','Azərbaycan dili','Azeri','Azerbaycanca'],
    'Kurdish (Kurmanji)': ['ku','Kurmancî','Kurdî','کورمانجی','کرمانجی','Northern Kurdish','kmr'],
    Urdu: ['ur','اردو'],
    Pashto: ['ps','پښتو','Pushto','Pakhto'],
    Tajik: ['tg','Тоҷикӣ','Tajiki'],
    Uzbek: ['uz','O‘zbekcha','O‘zbek tili','Ўзбекча'],
    Kazakh: ['kk','Қазақ тілі','Қазақша','Qazaq'],
    Kyrgyz: ['ky','Кыргызча','Кыргыз тили','Kirghiz'],
    Turkmen: ['tk','Türkmen dili','Türkmençe'],
    Mongolian: ['mn','Монгол','Монгол хэл','ᠮᠣᠩᠭᠣᠯ'],
    Punjabi: ['pa','ਪੰਜਾਬੀ','پنجابی','Panjabi','Gurmukhi'],
    Gujarati: ['gu','ગુજરાતી'],
    Marathi: ['mr','मराठी'],
    Nepali: ['ne','नेपाली','Nepalese'],
    Tamil: ['ta','தமிழ்','Tamizh'],
    Telugu: ['te','తెలుగు'],
    Kannada: ['kn','ಕನ್ನಡ'],
    Malayalam: ['ml','മലയാളം'],
    Sinhala: ['si','සිංහල','Sinhalese'],
    Assamese: ['as','অসমীয়া','Asomiya'],
    Odia: ['or','ଓଡ଼ିଆ','Oriya'],
    Indonesian: ['id','Bahasa Indonesia'],
    Malay: ['ms','Bahasa Melayu','Bahasa Malaysia'],
    Javanese: ['jv','Basa Jawa','ꦧꦱꦗꦮ'],
    Sundanese: ['su','Basa Sunda','ᮘᮞ ᮞᮥᮔ᮪ᮓ'],
    Cebuano: ['ceb','Sinugbuanong Binisaya','Bisaya','Cebuano'],
    Ilocano: ['ilo','Ilokano','Iloko'],
    Burmese: ['my','မြန်မာဘာသာ','Myanmar'],
    Lao: ['lo','ລາວ','ພາສາລາວ','Laotian'],
    Khmer: ['km','ខ្មែរ','ភាសាខ្មែរ','Cambodian'],
    Hmong: ['hmn','Hmoob','Lus Hmoob'],
    'Māori': ['mi','Te reo Māori','Maori'],
    Hawaiian: ['haw','ʻŌlelo Hawaiʻi'],
    Samoan: ['sm','Gagana Sāmoa'],
    Tongan: ['to','Lea faka-Tonga'],
    Fijian: ['fj','Vosa Vakaviti'],
    Tahitian: ['ty','Reo Tahiti'],
    Malagasy: ['mg','Malagasy','Fiteny malagasy'],
    Somali: ['so','Soomaali','Af Soomaali'],
    Amharic: ['am','አማርኛ','Amarigna'],
    Oromo: ['om','Afaan Oromoo'],
    Kinyarwanda: ['rw','Ikinyarwanda'],
    Luganda: ['lg','Luganda','Ganda'],
    Lingala: ['ln','Lingála'],
    Zulu: ['zu','isiZulu'],
    Xhosa: ['xh','isiXhosa'],
    Afrikaans: ['af','Afrikaans'],
    Shona: ['sn','chiShona'],
    Chichewa: ['ny','Chichewa','Chewa','Nyanja','Chinyanja'],
    Sesotho: ['st','Sesotho','Southern Sotho'],
    Setswana: ['tn','Setswana','Tswana'],
    Hausa: ['ha','Hausa','Harshen Hausa','هوسا'],
    Yoruba: ['yo','Yorùbá','Èdè Yorùbá'],
    Igbo: ['ig','Igbo','Asụsụ Igbo'],
    Wolof: ['wo','Wolof'],
    'Haitian Creole': ['ht','Kreyòl ayisyen','Créole haïtien'],
    Quechua: ['qu','Runasimi','Runa simi','Kichwa'],
    'Guaraní': ['gn','Avañe’ẽ','Guarani'],
    Nahuatl: ['nah','Nāhuatl','Nawatl','Mexicano'],
    Greenlandic: ['kl','Kalaallisut','West Greenlandic']
  };

  // Keep Indic vowels, fold accents and alternate Arabic/Persian letter forms.
  const fold = s => s.normalize('NFKD').toLowerCase()
    .replace(/[\u0300-\u036f\u0591-\u05bd\u05bf\u05c1\u05c2\u0640\u064b-\u065f\u0670\p{P}\p{Cf}\sʻʼ]/gu,'')
    .replace(/ي/g,'ی').replace(/ك/g,'ک').replace(/ı/g,'i').replace(/ø/g,'o').replace(/ł/g,'l').replace(/đ/g,'d');
  const pane = list.parentElement;
  const total = document.createElement('div');
  total.className = 'language-count';
  total.setAttribute('role','status');
  list.before(total);
  list.setAttribute('role','group');
  list.setAttribute('aria-label','Languages');
  find.setAttribute('aria-controls',list.id);
  find.setAttribute('dir','auto');
  find.setAttribute('enterkeyhint','go');
  find.placeholder = 'Language or phrase';
  const dialog = pane.closest('dialog');
  const viewport = window.visualViewport;
  const fit = () => {
    if (!viewport || pane.hidden) return;
    dialog.classList.toggle('short-picker',viewport.height<280);
    dialog.style.setProperty('--picker-height',Math.round(viewport.height)+'px');
    dialog.style.setProperty('--picker-top',Math.round(viewport.offsetTop)+'px');
  };
  viewport?.addEventListener('resize',fit);
  viewport?.addEventListener('scroll',fit);

  function makeRows() {
    // Include localized names from the visitor's browser when available.
    const local = globalThis.Intl?.DisplayNames && new Intl.DisplayNames(undefined,{type:'language'});
    return phrases.map(([english,text],id)=>{
      const [tag,native,...aliases]=names[english] || ['und',english];
      const terms = [english,native,...aliases,local?.of(tag),text].filter(Boolean).map(fold);
      const b = document.createElement('button');
      b.type='button';
      const label=document.createElement('div');
      label.textContent=english;
      if(native!==english){
        const sub=document.createElement('bdi');
        sub.lang=tag;
        sub.textContent=native;
        label.append(sub);
      }
      const sample=document.createElement('bdi');
      sample.lang=tag;
      sample.textContent=text;
      b.append(label,sample);
      b.onclick=()=>choose(id);
      return {b,id,english,terms,tag};
    }).sort((a,b)=>a.english.localeCompare(b.english,'en'));
  }

  find.addEventListener('keydown',e=>{
    if(e.isComposing || e.keyCode===229) return;
    if(e.key==='Enter'){e.preventDefault(); list.querySelector('button')?.click()}
    if(e.key==='ArrowDown'){e.preventDefault(); list.querySelector('button')?.focus()}
  });
  // One tab stop for the whole list. Arrow keys traverse the visible matches.
  list.addEventListener('focusin',e=>{
    if(e.target.tagName!=='BUTTON')return;
    const old=list.querySelector('[tabindex="0"]');
    if(old)old.tabIndex=-1;
    e.target.tabIndex=0;
  });
  list.addEventListener('keydown',e=>{
    const b=e.target;
    if(b.tagName!=='BUTTON')return;
    const destination={
      ArrowDown:b.nextElementSibling,ArrowUp:b.previousElementSibling||find,
      Home:list.firstElementChild,End:list.lastElementChild
    }[e.key];
    if(destination instanceof HTMLElement){e.preventDefault();destination.focus()}
  });

  let rows;
  return current=>{
    rows ??= makeRows();
    const query=fold(find.value);
    const matches=[];
    for(const row of rows){
      const {id,terms,tag}=row;
      // Exact matches and prefixes take priority over partial phrase matches.
      let rank;
      if(!query)rank=id===current?0:1;
      else if(terms.includes(query))rank=0;
      else if(tag===query)rank=1;
      else if(terms.some(term=>term.startsWith(query)))rank=2;
      else if(terms.some(term=>term.includes(query)))rank=3;
      else continue;
      matches.push({row,rank});
    }
    matches.sort((a,b)=>a.rank-b.rank);
    const fragment=document.createDocumentFragment();
    for(const {row} of matches){
      row.b.setAttribute('aria-pressed',String(row.id===current));
      row.b.tabIndex=fragment.firstChild?-1:0;
      fragment.append(row.b);
    }
    total.textContent=matches.length===1?'1 language':matches.length+' languages';
    if(!matches.length){
      const empty=document.createElement('p');
      empty.textContent='Try the name in English or its own language.';
      fragment.append(empty);
    }
    list.replaceChildren(fragment);
    list.scrollTop=0;
    fit();
  };
}
