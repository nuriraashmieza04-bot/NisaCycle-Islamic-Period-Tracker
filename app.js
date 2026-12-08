const KEY="nisacycle_complete_v2";
const API_BASE = "backend/api";

async function apiRequest(endpoint, data = null) {
    const options = {
        method: data !== null ? "POST" : "GET",
        credentials: "same-origin",
        cache: "no-store",
        headers: { "Accept": "application/json" }
    };
    if (data !== null) {
        options.headers["Content-Type"] = "application/json";
        options.body = JSON.stringify(data);
    }
    const response = await fetch(`${API_BASE}/${endpoint}`, options);
    const raw = await response.text();
    let result;
    try { result = JSON.parse(raw); }
    catch { throw new Error(`Server returned an invalid response (${response.status}). Check PHP errors and the API URL.`); }
    if (!response.ok || result.ok === false) {
        throw new Error(result.message || `Request failed (${response.status}).`);
    }
    return result;
}
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const today=new Date();today.setHours(0,0,0,0);
const fresh={name:"",email:"",password:"",authenticated:false,lang:"en",pin:"",pinEnabled:false,locked:false,cycleLength:28,periodLength:5,periods:[],logs:{},qada:0,mode:"regular",prayerNotes:"",prayerRecords:[],profilePicture:"",reminders:false,qadaReminder:false};
let state=load(),view="home",cursor=new Date(today.getFullYear(),today.getMonth(),1),logSelections={flow:"",pain:"",mood:"",body:[]};
function load(){try{return {...fresh,...JSON.parse(localStorage.getItem(KEY)||"{}")}}catch{return {...fresh}}}
let stateSyncQueue=Promise.resolve();
function syncState(){
    if(!state.authenticated) return;
    const payload={cycleLength:state.cycleLength,periodLength:state.periodLength,mode:state.mode,periods:state.periods||[],logs:state.logs||{},qada:state.qada||0,prayerRecords:state.prayerRecords||[],reminders:!!state.reminders,qadaReminder:!!state.qadaReminder};
    stateSyncQueue=stateSyncQueue.then(()=>apiRequest("state.php",payload)).catch(error=>{console.error("NisaCycle sync:",error);toast(state.lang==="bm"?"Rekod belum berjaya disimpan ke server. Sila cuba lagi.":"Records could not be saved to the server. Please try again.");});
    return stateSyncQueue;
}
function save(){localStorage.setItem(KEY,JSON.stringify(state));renderAll();syncState()}
let authMode="signup";
function authText(){const bm=state.lang==="bm";$$("[data-auth-lang]").forEach(b=>b.classList.toggle("selected",b.dataset.authLang===state.lang));$("#authTitle").textContent=authMode==="signup"?(bm?"Cipta akaun anda":"Create your account"):(bm?"Log masuk":"Log in");$("#authIntro").textContent=bm?"Cipta akaun NisaCycle untuk menyimpan rekod kitaran dan kesejahteraan anda.":"Create your NisaCycle account to keep your cycle and wellbeing records.";$("#authNameWrap").classList.toggle("hidden",authMode!=="signup");$("#authSubmit").textContent=authMode==="signup"?(bm?"Cipta akaun":"Create account"):(bm?"Log masuk":"Log in");$("#authSwitchText").textContent=authMode==="signup"?(bm?"Sudah mempunyai akaun?":"Already have an account?"):(bm?"Belum mempunyai akaun?":"New to NisaCycle?");$("#authSwitch").textContent=authMode==="signup"?(bm?"Log masuk":"Log in"):(bm?"Cipta akaun":"Create account");$("#authNote").textContent=bm?"Log masuk menggunakan akaun NisaCycle anda.":"Sign in with your NisaCycle account.";$("#authEyebrow").textContent=bm?"RUANG KITARAN PERIBADI ANDA":"YOUR PRIVATE CYCLE SPACE";applyAuthFormRules()}
function showAuth(){$("#appShell").classList.add("hidden");$("#authScreen").classList.remove("hidden");authMode=state.email?"login":"signup";authText()}
function showApp(){if(state.pinEnabled&&state.locked){showPinUnlock();return}$("#authScreen").classList.add("hidden");$("#appShell").classList.remove("hidden");renderAll()}
function showPinUnlock(){
    $("#authScreen").classList.add("hidden");
    $("#appShell").classList.remove("hidden");
    openModal(state.lang==="bm"?"Buka kunci NisaCycle":"Unlock NisaCycle",`<p class="small muted">${state.lang==="bm"?"Masukkan PIN 4–6 digit anda.":"Enter your 4–6 digit PIN."}</p><label>PIN<input id="unlockPin" type="password" inputmode="numeric" maxlength="6" autocomplete="off"></label><button class="btn primary full" id="unlockSubmit">${state.lang==="bm"?"Buka kunci":"Unlock"}</button><p class="small muted" id="pinError"></p>`);
    $("#unlockSubmit").onclick=async()=>{
        const btn=$("#unlockSubmit"),error=$("#pinError");
        btn.disabled=true;
        try{
            await apiRequest("pin.php",{action:"verify",pin:$("#unlockPin").value});
            state.locked=false;localStorage.setItem(KEY,JSON.stringify(state));closeModal();
            $("#authScreen").classList.add("hidden");$("#appShell").classList.remove("hidden");renderAll();
        }catch(e){error.textContent=state.lang==="bm"?"PIN tidak betul atau pengesahan gagal.":"Incorrect PIN or verification failed."}
        finally{btn.disabled=false}
    };
}
function setPin(){
    openModal(state.lang==="bm"?"Tetapkan PIN":"Set PIN",`<p class="small muted">${state.lang==="bm"?"Gunakan 4 hingga 6 digit.":"Use 4 to 6 digits."}</p><label>PIN<input id="newPin" type="password" inputmode="numeric" maxlength="6" autocomplete="new-password"></label><label>${state.lang==="bm"?"Sahkan PIN":"Confirm PIN"}<input id="confirmPin" type="password" inputmode="numeric" maxlength="6" autocomplete="new-password"></label><button class="btn primary full" id="savePin">${t("save")}</button><p class="small muted" id="pinError"></p>`);
    $("#savePin").onclick=async()=>{
        const a=$("#newPin").value,b=$("#confirmPin").value,err=$("#pinError"),btn=$("#savePin");
        if(!/^[0-9]{4,6}$/.test(a)||a!==b){err.textContent=state.lang==="bm"?"PIN mesti 4–6 digit dan kedua-duanya mesti sama.":"PIN must be 4–6 digits and both entries must match.";return}
        btn.disabled=true;
        try{await apiRequest("pin.php",{action:"set",pin:a});state.pin="";state.pinEnabled=true;state.locked=false;localStorage.setItem(KEY,JSON.stringify(state));renderAccount();closeModal();toast(state.lang==="bm"?"PIN berjaya ditetapkan.":"PIN set successfully.")}
        catch(e){err.textContent=e.message}
        finally{btn.disabled=false}
    };
}

function dateKey(d){return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`}
function parseDate(s){let [y,m,d]=s.split("-").map(Number);return new Date(y,m-1,d)}
function fmt(d,opts={day:"numeric",month:"short"}){return new Intl.DateTimeFormat(state.lang==="bm"?"ms-MY":"en-GB",opts).format(d)}
function addDays(d,n){let x=new Date(d);x.setDate(x.getDate()+n);return x}
function daysBetween(a,b){return Math.round((b-a)/86400000)}
function latestPeriod(){return [...state.periods].sort((a,b)=>b.start.localeCompare(a.start))[0]}
function forecast(){let p=latestPeriod();if(!p)return null;let start=addDays(parseDate(p.start),state.cycleLength);return {start,end:addDays(start,state.periodLength-1)}}
function t(k){return (dict[state.lang]||dict.en)[k]||dict.en[k]||k}
const dict={
en:{goodday:"A GENTLE CHECK-IN",hello:"Hello",welcome:"Your cycle, worship and wellbeing in one place.",cycleoverview:"CYCLE OVERVIEW",cycleday:"Cycle day",addperiodfirst:"Add your last period to begin",estimateNote:"Your cycle estimate is personal and may vary.",viewcycle:"View cycle",today:"Today",addlog:"＋ Add log",dailyibadah:"Daily ibadah status",notset:"Not set yet",wellbeing:"Wellbeing check-in",nolog:"No log today",update:"Update",record:"Record",nextperiod:"Next expected period",estimate:"ESTIMATE",predictionDisclaimer:"Predictions are approximate and are not for contraception or diagnosis.",toolsrecords:"Tools & records",calendar:"Calendar",symptoms:"Symptoms",guide:"Guide",warnings:"Warning signs",account:"Account",report:"Cycle report",suggestions:"SUGGESTIONS FOR THIS APP",suggestph:"Suggestion or app problem",yourcycle:"YOUR CYCLE",cycle:"Cycle",addperiod:"Add period",perioddays:"Period",predicted:"Predicted",fertile:"Fertile window (estimate)",periodrecords:"Period records",manageperiod:"Add or manage your dates",addpast:"Add past period",editperiod:"Edit / cancel a period record",history:"Period history",bleedingtime:"Bleeding & time record",cyclesummary:"Cycle summary",estimatedcycle:"Estimated cycle",estimatedperiod:"Estimated period length",nextexpected:"Next expected period",fertilewindow:"Estimated fertile window",ovulation:"Estimated ovulation",qadaremaining:"Qada’ fasts remaining",estimatesettings:"Estimate settings",faithandcycle:"FAITH & CYCLE",yourworship:"Your worship",reviewstatus:"Review your cycle status",reviewcopy:"Bleeding dates alone may not be enough to determine an individual worship ruling. Review your records and seek qualified guidance when needed.",religiousnotice:"This app provides general educational information, not a personalised fatwa.",checkrecords:"Check / edit period records",bleedingstopped:"Bleeding has stopped",qadafasts:"Qada’ fasts",personalrecord:"Personal record only",daysremaining:"days remaining",viewfastrecords:"View fasting records",enterdays:"Enter number of days",qadaprayers:"Qada’ prayers",prayerrecordcopy:"Use this space to note questions or personal guidance received. Do not assume missed prayers must be made up.",prayerph:"Notes from a trusted religious authority...",savenotes:"Save notes",guidesquestions:"Guides & common questions",haydistihadah:"Hayd vs Istihadah",ghusl:"Guide to Ghusl",qadarules:"Qada’ worship rules",faq:"Frequently asked questions",testunderstanding:"Test your understanding",quizsub:"A short educational quiz",personalspace:"PERSONAL SPACE",profile:"PROFILE",edit:"Edit",cycleandworship:"CYCLE & WORSHIP",currentmode:"Current mode",modecopy:"Choose what you are currently tracking.",cyclesettings:"Cycle settings",cyclelength:"Average cycle length (days)",periodlength:"Average period length (days)",savechanges:"Save changes",qadarecords:"Qada’ fasting records",qadaaccountcopy:"Your current qada’ fasting count is",days:"days",manage:"Manage",ramadan:"Ramadan",ramadancopy:"Plan and review your fasting records during Ramadan.",openfasting:"Open fasting records",accountsharing:"ACCOUNT & SHARING",partner:"Partner",partnercopy:"Partner sharing is not currently available.",profiles:"Profiles",profilecopy:"Manage your personal NisaCycle profile here.",backup:"Data & backups",backupcopy:"Export your records or clear the data saved in this browser.",export:"Export data",clear:"Clear data",pinlock:"PIN lock",pinCopy:"Set a 4–6 digit PIN to lock NisaCycle on this device.",setpin:"Set / change PIN",locknow:"Lock now",disablepin:"Disable PIN",appsettings:"APP SETTINGS",notifications:"Notifications & reminders",periodreminder:"Period reminder",qadareminder:"Qada’ reminder",remindernote:"Manage your reminder preferences.",installapp:"Install app",installcopy:"Use your browser menu and choose “Add to Home Screen” if supported.",appearance:"Appearance",fontsize:"Font size",infohelp:"Information & help",helpCopy:"NisaCycle provides cycle tracking and general educational information. It does not replace medical care or personalised religious advice.",back:"Back",healthandsafety:"HEALTH & SAFETY",notdiagnosis:"Based on your records, this is not a diagnosis.",seekcare:"When to seek medical care",urgentcopy:"Seek urgent medical help for severe pain, fainting, very heavy bleeding, or symptoms that feel alarming.",dailyrecord:"DAILY RECORD",todaylog:"Today’s log",flow:"Flow",pain:"Pain",mood:"Mood",body:"Body",bleedingcolour:"Bleeding colour & time",flowcopy:"Add an observation when colour changes or bleeding stops.",spotting:"Spotting",light:"Light",moderate:"Moderate",heavy:"Heavy",clots:"Clots",colour:"Colour",periodpain:"Period pain",none:"None",severe:"Severe",okay:"Just okay",calm:"Calm",happy:"Happy",energetic:"Energetic",sensitive:"Sensitive",angry:"Angry",sad:"Sad",anxious:"Anxious",tired:"Tired",stressed:"Stressed",bloating:"Bloating",headache:"Headache",backache:"Backache",breast:"Breast tenderness",acne:"Acne",nausea:"Nausea",dizziness:"Dizziness",diarrhoea:"Diarrhoea",constipation:"Constipation",sleep:"Trouble sleeping",discharge:"Vaginal discharge",notes:"Notes",notesph:"Anything you want to remember...",save:"Save",period:"Period",predictedperiod:"Predicted period",fertileday:"Fertile window (estimate)",nohistory:"No period records yet.",noqada:"No fasting records yet.",saved:"Saved successfully.",cancel:"Cancel",confirm:"Confirm",startdate:"Period start date",enddate:"Period end date (optional)",date:"Date",name:"Preferred name",email:"Email",status:"Status",regular:"Regular cycle",irregular:"Irregular bleeding",pregnancy:"Pregnancy / postpartum",nottracking:"Not tracking now",add:"Add",saveperiod:"Save period record",endtitle:"Has your period ended?",signs:"Two signs in the Shafi’i school.",dryness:"Dryness",white:"Qassah al-ba’idha’",stopdate:"Date bleeding stopped",puritytime:"Time purity was confirmed",timehelp:"Time is required to calculate duration accurately.",yesSave:"Yes, save",locationtitle:"Prayer time location",locationcopy:"Choose a district or town in Malaysia. Location is kept on this device.",district:"Search district or town",state:"State",useLocation:"Use my location",locationPrivacy:"Your location is only used on this phone.",othercountries:"Other countries",chooseState:"Or choose your state",warning1:"Bleeding lasts longer than usual or is prolonged.",warning2:"Pain is severe, worsening, or disrupts daily activities.",warning3:"Bleeding is unusually heavy, or you feel dizzy or faint.",warning4:"Bleeding occurs between periods or after sex.",warning5:"You have fever, unusual discharge, or significant pelvic pain.",quizQ:"Which statement is most accurate?",quizA:"Cycle predictions are estimates and may vary.",quizB:"The app can diagnose a medical condition.",quizC:"An app can issue a personal religious ruling.",correct:"Correct — predictions are estimates.",incorrect:"Not quite. The correct answer is that predictions are estimates.",exported:"Your data export has been prepared.",cleared:"Your locally saved data has been cleared.",noPeriod:"No period recorded",cycleDay:"Cycle day",ovulation:"Estimated ovulation",todayHijri:"Hijri date",report:"Cycle report",close:"Close",locationSaved:"Location preference saved locally.",feedbackSent:"Thank you. Feedback saved on this device.",chooseDate:"Please choose a date.",timeRequired:"Please enter the time purity was confirmed.",invalidDate:"Please check the date range.",prayerSaved:"Notes saved.",qadaAdded:"Qada’ day added.",qadaRemoved:"One day removed.",deleteConfirm:"Clear all NisaCycle data saved in this browser?",periodDeleted:"Period record deleted."},
bm:{goodday:"SEMAKAN RINGKAS DIRI",hello:"Hai",welcome:"Kitaran, ibadah dan kesejahteraan anda di satu tempat.",cycleoverview:"RINGKASAN KITARAN",cycleday:"Hari kitaran",addperiodfirst:"Tambah tarikh haid terakhir untuk bermula",estimateNote:"Anggaran kitaran adalah peribadi dan boleh berubah.",viewcycle:"Lihat kitaran",today:"Hari ini",addlog:"＋ Tambah rekod",dailyibadah:"Status ibadah harian",notset:"Belum ditetapkan",wellbeing:"Semakan kesejahteraan",nolog:"Tiada rekod hari ini",update:"Kemas kini",record:"Rekod",nextperiod:"Jangkaan haid seterusnya",estimate:"ANGGARAN",predictionDisclaimer:"Ramalan hanyalah anggaran dan bukan untuk kontrasepsi atau diagnosis.",toolsrecords:"Alat & rekod",calendar:"Kalendar",symptoms:"Simptom",guide:"Panduan",warnings:"Tanda amaran",account:"Akaun",report:"Laporan kitaran",suggestions:"CADANGAN UNTUK APLIKASI INI",suggestph:"Cadangan atau masalah aplikasi",yourcycle:"KITARAN ANDA",cycle:"Kitaran",addperiod:"Tambah haid",perioddays:"Haid",predicted:"Ramalan",fertile:"Tingkap subur (anggaran)",periodrecords:"Rekod haid",manageperiod:"Tambah atau urus tarikh anda",addpast:"Tambah rekod haid terdahulu",editperiod:"Edit / batalkan rekod haid",history:"Sejarah haid",bleedingtime:"Rekod pendarahan & masa",cyclesummary:"Ringkasan kitaran",estimatedcycle:"Anggaran kitaran",estimatedperiod:"Anggaran tempoh haid",nextexpected:"Jangkaan haid seterusnya",fertilewindow:"Anggaran tingkap subur",ovulation:"Anggaran ovulasi",qadaremaining:"Baki puasa qada’",estimatesettings:"Tetapan anggaran",faithandcycle:"IBADAH & KITARAN",yourworship:"Ibadah anda",reviewstatus:"Semak status kitaran anda",reviewcopy:"Tarikh pendarahan sahaja mungkin tidak mencukupi untuk menentukan hukum ibadah seseorang. Semak rekod dan dapatkan panduan berkelayakan apabila perlu.",religiousnotice:"Aplikasi ini menyediakan maklumat pendidikan umum, bukan fatwa peribadi.",checkrecords:"Semak / edit rekod haid",bleedingstopped:"Pendarahan telah berhenti",qadafasts:"Puasa qada’",personalrecord:"Rekod peribadi sahaja",daysremaining:"hari berbaki",viewfastrecords:"Lihat rekod puasa",enterdays:"Masukkan bilangan hari",qadaprayers:"Solat qada’",prayerrecordcopy:"Gunakan ruang ini untuk mencatat persoalan atau panduan peribadi yang diterima. Jangan anggap solat yang ditinggalkan semasa haid perlu diqada’ secara automatik.",prayerph:"Catatan daripada pihak agama yang dipercayai...",savenotes:"Simpan catatan",guidesquestions:"Panduan & soalan lazim",haydistihadah:"Haid vs Istihadah",ghusl:"Panduan mandi wajib",qadarules:"Panduan ibadah qada’",faq:"Soalan lazim",testunderstanding:"Uji kefahaman anda",quizsub:"Kuiz pendidikan ringkas",personalspace:"RUANG PERIBADI",profile:"PROFIL",edit:"Edit",cycleandworship:"KITARAN & IBADAH",currentmode:"Mod semasa",modecopy:"Pilih perkara yang sedang anda rekodkan.",cyclesettings:"Tetapan kitaran",cyclelength:"Purata panjang kitaran (hari)",periodlength:"Purata tempoh haid (hari)",savechanges:"Simpan perubahan",qadarecords:"Rekod puasa qada’",qadaaccountcopy:"Jumlah puasa qada’ anda sekarang ialah",days:"hari",manage:"Urus",ramadan:"Ramadan",ramadancopy:"Rancang dan semak rekod puasa anda sepanjang Ramadan.",openfasting:"Buka rekod puasa",accountsharing:"AKAUN & PERKONGSIAN",partner:"Pasangan",partnercopy:"Perkongsian pasangan belum tersedia buat masa ini.",profiles:"Profil",profilecopy:"Urus profil NisaCycle peribadi anda di sini.",backup:"Data & sandaran",backupcopy:"Eksport rekod anda atau padam data yang disimpan dalam pelayar ini.",export:"Eksport data",clear:"Padam data",pinlock:"Kunci PIN",pinCopy:"Tetapkan PIN 4–6 digit untuk mengunci NisaCycle pada peranti ini.",setpin:"Tetapkan / tukar PIN",locknow:"Kunci sekarang",disablepin:"Matikan PIN",appsettings:"TETAPAN APLIKASI",notifications:"Notifikasi & peringatan",periodreminder:"Peringatan haid",qadareminder:"Peringatan qada’",remindernote:"Urus pilihan peringatan anda.",installapp:"Pasang aplikasi",installcopy:"Gunakan menu pelayar dan pilih “Add to Home Screen” jika disokong.",appearance:"Penampilan",fontsize:"Saiz tulisan",infohelp:"Maklumat & bantuan",helpCopy:"NisaCycle menyediakan penjejakan kitaran dan maklumat pendidikan umum. Ia tidak menggantikan rawatan perubatan atau nasihat agama peribadi.",back:"Kembali",healthandsafety:"KESIHATAN & KESELAMATAN",notdiagnosis:"Berdasarkan rekod anda, ini bukan diagnosis.",seekcare:"Bila perlu mendapatkan rawatan",urgentcopy:"Dapatkan bantuan perubatan segera jika mengalami sakit teruk, pengsan, pendarahan sangat banyak atau gejala yang membimbangkan.",dailyrecord:"REKOD HARIAN",todaylog:"Rekod hari ini",flow:"Aliran",pain:"Kesakitan",mood:"Emosi",body:"Badan",bleedingcolour:"Warna & masa pendarahan",flowcopy:"Tambah pemerhatian apabila warna berubah atau pendarahan berhenti.",spotting:"Tompokan",light:"Ringan",moderate:"Sederhana",heavy:"Banyak",clots:"Darah beku",colour:"Warna",periodpain:"Sakit haid",none:"Tiada",severe:"Teruk",okay:"Biasa sahaja",calm:"Tenang",happy:"Gembira",energetic:"Bertenaga",sensitive:"Sensitif",angry:"Marah",sad:"Sedih",anxious:"Cemas",tired:"Letih",stressed:"Tertekan",bloating:"Kembung",headache:"Sakit kepala",backache:"Sakit belakang",breast:"Payudara sensitif",acne:"Jerawat",nausea:"Loya",dizziness:"Pening",diarrhoea:"Cirit-birit",constipation:"Sembelit",sleep:"Sukar tidur",discharge:"Keputihan",notes:"Catatan",notesph:"Apa-apa yang ingin anda ingat...",save:"Simpan",period:"Haid",predictedperiod:"Ramalan haid",fertileday:"Tingkap subur (anggaran)",nohistory:"Belum ada rekod haid.",noqada:"Belum ada rekod puasa.",saved:"Berjaya disimpan.",cancel:"Batal",confirm:"Sahkan",startdate:"Tarikh mula haid",enddate:"Tarikh tamat haid (pilihan)",date:"Tarikh",name:"Nama pilihan",email:"E-mel",status:"Status",regular:"Kitaran biasa",irregular:"Pendarahan tidak teratur",pregnancy:"Kehamilan / selepas bersalin",nottracking:"Tidak merekod buat masa ini",add:"Tambah",saveperiod:"Simpan rekod haid",endtitle:"Adakah haid anda telah berhenti?",signs:"Dua tanda suci dalam mazhab Syafi’i.",dryness:"Kering",white:"Qassah al-ba’idha’",stopdate:"Tarikh pendarahan berhenti",puritytime:"Masa suci disahkan",timehelp:"Masa diperlukan untuk mengira tempoh dengan tepat.",yesSave:"Ya, simpan",locationtitle:"Lokasi waktu solat",locationcopy:"Pilih daerah atau bandar di Malaysia. Lokasi disimpan pada peranti ini.",district:"Cari daerah atau bandar",state:"Negeri",useLocation:"Gunakan lokasi saya",locationPrivacy:"Lokasi anda hanya digunakan pada telefon ini.",othercountries:"Negara lain",chooseState:"Atau pilih negeri",warning1:"Pendarahan berlarutan atau lebih lama daripada kebiasaan.",warning2:"Kesakitan teruk, semakin kuat atau mengganggu aktiviti harian.",warning3:"Pendarahan luar biasa banyak, atau anda berasa pening atau hampir pengsan.",warning4:"Pendarahan berlaku antara haid atau selepas hubungan seks.",warning5:"Demam, lelehan luar biasa atau sakit pelvis yang ketara.",quizQ:"Pernyataan manakah paling tepat?",quizA:"Ramalan kitaran ialah anggaran dan boleh berubah.",quizB:"Aplikasi boleh mendiagnosis keadaan perubatan.",quizC:"Aplikasi boleh mengeluarkan hukum agama peribadi.",correct:"Betul — ramalan hanyalah anggaran.",incorrect:"Belum tepat. Jawapan yang betul ialah ramalan hanyalah anggaran.",exported:"Eksport data anda telah disediakan.",cleared:"Data yang disimpan dalam pelayar ini telah dipadam.",noPeriod:"Tiada rekod haid",cycleDay:"Hari kitaran",ovulation:"Anggaran ovulasi",todayHijri:"Tarikh Hijri",report:"Laporan kitaran",close:"Tutup",locationSaved:"Pilihan lokasi disimpan pada peranti.",feedbackSent:"Terima kasih. Maklum balas disimpan pada peranti ini.",chooseDate:"Sila pilih tarikh.",timeRequired:"Sila masukkan masa suci disahkan.",invalidDate:"Sila semak julat tarikh.",prayerSaved:"Catatan disimpan.",qadaAdded:"Satu hari qada’ ditambah.",qadaRemoved:"Satu hari telah dikurangkan.",deleteConfirm:"Padam semua data NisaCycle yang disimpan dalam pelayar ini?",periodDeleted:"Rekod haid dipadam."}
};
function applyLanguage(){document.documentElement.lang=state.lang==="bm"?"ms":"en";$$("[data-t]").forEach(el=>el.textContent=t(el.dataset.t));$$("[data-ph]").forEach(el=>el.placeholder=t(el.dataset.ph));$$("[data-lang]").forEach(b=>b.classList.toggle("selected",b.dataset.lang===state.lang));let mode=$("#modeSelect");if(mode){let labels=state.lang==="bm"?["Kitaran biasa","Pendarahan tidak teratur","Kehamilan / selepas bersalin","Tidak merekod buat masa ini"]:["Regular cycle","Irregular bleeding","Pregnancy / postpartum","Not tracking now"];[...mode.options].forEach((o,i)=>o.textContent=labels[i])}let colours=$("#bloodColour");if(colours){let labels=state.lang==="bm"?["—","Merah terang","Merah gelap","Coklat","Merah jambu","Kekuningan"]:["—","Bright red","Dark red","Brown","Pink","Yellowish"];[...colours.options].forEach((o,i)=>o.textContent=labels[i])}}
function show(v){view=v;$$(".view").forEach(s=>s.classList.toggle("active",s.id===v));$$(".bottom-nav button").forEach(b=>b.classList.toggle("active",b.dataset.view===v));window.scrollTo({top:0,behavior:"smooth"});if(v==="cycle")renderCalendar();if(v==="home")renderHome();if(v==="account")renderAccount()}
function toast(msg){let el=$("#toast");el.textContent=msg;el.classList.add("show");setTimeout(()=>el.classList.remove("show"),2400)}
function openModal(title,body){$("#modalContent").innerHTML=`<h2>${title}</h2>${body}`;$("#modal").classList.remove("hidden")}
function closeModal(){$("#modal").classList.add("hidden")}
function renderHome(){let p=latestPeriod(),f=forecast();$("#userName").textContent=state.name||"Ira";$("#todayLabel").textContent=fmt(today,{weekday:"short",day:"numeric",month:"short"});if(p){let day=daysBetween(parseDate(p.start),today)+1;$("#cycleDay").textContent=`${t("cycleday")} ${Math.max(1,day)}`;$("#phaseText").textContent=day<=state.periodLength?t("period"):day<Math.max(1,state.cycleLength-14)?"Follicular phase":"Luteal phase"}else{$("#cycleDay").textContent=t("cycleday")+" —";$("#phaseText").textContent=t("addperiodfirst")}$("#nextPeriod").textContent=f?fmt(f.start,{day:"numeric",month:"long",year:"numeric"}):"—";$("#daysUntil").textContent=f?(daysBetween(today,f.start)>=0?`${daysBetween(today,f.start)} ${state.lang==="bm"?"hari lagi":"days to go"}`:state.lang==="bm"?"Tarikh anggaran telah berlalu":"Estimated date has passed"):"";$("#cycleProgress").style.width=p?`${Math.max(5,Math.min(100,(Math.max(0,daysBetween(parseDate(p.start),today)%state.cycleLength)/state.cycleLength)*100))}%`:"0%";$("#ibadahStatus").textContent=state.mode==="regular"?(state.lang==="bm"?"Belum direkod":"Not recorded"):state.mode==="irregular"?"Review status":"—";$("#logStatus").textContent=state.logs[dateKey(today)]?(state.lang==="bm"?"Direkod":"Recorded"):t("nolog")}
function renderCalendar(){let y=cursor.getFullYear(),m=cursor.getMonth();$("#monthTitle").textContent=new Intl.DateTimeFormat(state.lang==="bm"?"ms-MY":"en-GB",{month:"long"}).format(cursor);$("#yearTitle").textContent=y;let first=new Date(y,m,1),offset=(first.getDay()),count=new Date(y,m+1,0).getDate(),cells=["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];if(state.lang==="bm")cells=["Aha","Isn","Sel","Rab","Kha","Jum","Sab"];let out=cells.map(x=>`<div class="weekday">${x}</div>`).join("");let f=forecast();for(let i=0;i<offset;i++)out+='<div></div>';for(let d=1;d<=count;d++){let dt=new Date(y,m,d),key=dateKey(dt),cls="day";if(key===dateKey(today))cls+=" today";if(state.periods.some(p=>key>=p.start&&key<=(p.end||dateKey(addDays(parseDate(p.start),state.periodLength-1)))))cls+=" period";if(f&&key>=dateKey(f.start)&&key<=dateKey(f.end)&&!cls.includes("period"))cls+=" predicted";if(f){let ov=addDays(f.start,-14),fs=addDays(ov,-5),fe=addDays(ov,1);if(key>=dateKey(fs)&&key<=dateKey(fe)&&!cls.includes("period")&&!cls.includes("predicted"))cls+=" fertile"}out+=`<button class="${cls}" data-day="${key}" title="${key}">${d}</button>`}$("#calendarGrid").innerHTML=out;$("#cycleLength").textContent=state.cycleLength+" days";$("#periodLength").textContent=state.periodLength+" days";$("#summaryNext").textContent=f?fmt(f.start):"—";if(f){let ov=addDays(f.start,-14);$("#ovulationDate").textContent=fmt(ov);$("#fertileDates").textContent=`${fmt(addDays(ov,-5))} – ${fmt(addDays(ov,1))}`}else{$("#ovulationDate").textContent="—";$("#fertileDates").textContent="—"}$("#qadaSummary").textContent=state.qada+" days";$("#qadaCount").textContent=state.qada;renderHistory()}
function renderHistory(){let list=[...state.periods].sort((a,b)=>b.start.localeCompare(a.start));$("#historyList").innerHTML=list.length?list.map((p,i)=>`<div class="summary-line"><span>${fmt(parseDate(p.start),{day:"numeric",month:"short",year:"numeric"})} – ${p.end?fmt(parseDate(p.end)):"Ongoing"}</span><button class="text-btn" data-delete-period="${i}">×</button></div>`).join(""):`<p>${t("nohistory")}</p>`}
function renderAccount(){$("#accountName").textContent=state.name;$("#accountEmail").textContent=state.email||"Personal account";$("#settingCycle").value=state.cycleLength;$("#settingPeriod").value=state.periodLength;$("#modeSelect").value=state.mode;$("#qadaAccount").textContent=state.qada;$("#qadaCount").textContent=state.qada;$("#profileAvatar").src=state.profilePicture||"";$("#profileAvatar").classList.toggle("hidden",!state.profilePicture);$("#profileAvatarFallback").classList.toggle("hidden",!!state.profilePicture);$("#reminderToggle").checked=state.reminders;$("#qadaReminder").checked=state.qadaReminder;$("#fontSize").value=localStorage.getItem("nc_font")||"1";$("#prayerNotes").value=state.prayerNotes;renderPrayerRecords();let ps=$("#pinStatus");if(ps)ps.textContent=state.pinEnabled?(state.lang==="bm"?"Kunci PIN aktif.":"PIN lock is on."):(state.lang==="bm"?"Kunci PIN dimatikan.":"PIN lock is off.")}
function renderPrayerRecords(){const el=$("#prayerRecordList");if(!el)return;const rows=state.prayerRecords||[];el.innerHTML=rows.length?rows.map((r,i)=>`<div class="summary-line"><span><strong>${escapeHtml(r.date)}</strong> · ${escapeHtml(r.label||"Personal note")}<small class="muted">${r.note?"<br>"+escapeHtml(r.note):""}</small></span><button class="text-btn" data-remove-prayer="${i}" aria-label="Delete record">×</button></div>`).join(""):`<p class="small muted">No personal records yet.</p>`;el.querySelectorAll("[data-remove-prayer]").forEach(b=>b.onclick=()=>{state.prayerRecords.splice(Number(b.dataset.removePrayer),1);save()})}
function escapeHtml(v){return String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function renderAll(){applyLanguage();renderHome();renderCalendar();renderAccount()}
function modalPeriod(){openModal(t("addperiod"),`<label>${t("startdate")}<input id="mStart" type="date" max="${dateKey(today)}" value="${dateKey(today)}"></label><label>${t("enddate")}<input id="mEnd" type="date" max="${dateKey(today)}"></label><button class="btn primary full" id="savePeriod">${t("saveperiod")}</button>`);$("#savePeriod").onclick=()=>{let s=$("#mStart").value,e=$("#mEnd").value;if(!s){toast(t("chooseDate"));return}if(e&&e<s){toast(t("invalidDate"));return}state.periods=state.periods.filter(p=>p.start!==s);state.periods.push({start:s,end:e||""});save();closeModal();show("cycle");toast(t("saved"))}}
function modalEnd(){openModal(t("endtitle"),`<p class="muted small">${t("signs")}</p><div class="option-row"><button class="selected" data-sign="dry">${t("dryness")}</button><button data-sign="white">${t("white")}</button></div><label>${t("stopdate")}<input id="stopDate" type="date" value="${dateKey(today)}" max="${dateKey(today)}"></label><label>${t("puritytime")}<input id="purityTime" type="time" required></label><p class="small muted">${t("timehelp")}</p><button class="btn primary full" id="saveEnd">${t("yesSave")}</button>`);$$("[data-sign]").forEach(b=>b.onclick=()=>{$$("[data-sign]").forEach(x=>x.classList.remove("selected"));b.classList.add("selected")});$("#saveEnd").onclick=()=>{let time=$("#purityTime").value;if(!time){toast(t("timeRequired"));return}let p=latestPeriod();if(!p){toast(t("nohistory"));closeModal();modalPeriod();return}p.end=$("#stopDate").value;p.purityTime=time;p.sign=$("[data-sign].selected").dataset.sign;save();closeModal();toast(t("saved"))}}
function showGuide(id){let data={
hayd:["Hayd and Istihadah","Hayd is menstrual bleeding recognised under Islamic jurisprudence. Istihadah generally refers to bleeding that is not classified as hayd. Classification can depend on timing, duration, previous patterns and individual circumstances. Record dates carefully and consult a qualified religious authority for a personal ruling."],
ghusl:["Guide to Ghusl","When purity is established, learn the requirements of ghusl from a trusted teacher and the school of jurisprudence you follow. A commonly taught overview includes intention and ensuring water reaches the whole body. Details and essential acts should be confirmed with a qualified religious authority."],
qada:["Qada’ worship rules","Rules differ between acts of worship. In the Shafi’i school, missed obligatory fasts during menstruation are made up, while obligatory prayers during menstruation are not made up. Individual circumstances and other bleeding classifications may change the guidance. Confirm personal questions with a qualified authority."],
faq:["Frequently asked questions","Why track dates? Accurate records can help you understand patterns and explain concerns to a clinician or religious teacher. Are predictions exact? No. Can NisaCycle diagnose? No. Does it issue a fatwa? No. It is an educational record-keeping app."]};
let [title,copy]=data[id];$("#guideContent").innerHTML=`<p class="eyebrow">NISACYCLE GUIDE</p><h1>${title}</h1><p>${copy}</p><div class="notice">${t("religiousnotice")}</div><h3>Further guidance</h3><p class="small muted">Refer to recognised Malaysian religious authorities such as JAKIM or the relevant state mufti office. This content requires review before public release.</p>`;show("guideView")}
function warnings(){let keys=["warning1","warning2","warning3","warning4","warning5"];$("#warningList").innerHTML=keys.map(k=>`<li>${t(k)}</li>`).join("");show("warningsView")}
function openLocation(){let states=["Johor","Kedah","Kelantan","Melaka","Negeri Sembilan","Pahang","Penang","Perak","Perlis","Sabah","Sarawak","Selangor","Terengganu","Kuala Lumpur","Putrajaya","Labuan"];openModal(t("locationtitle"),`<p class="small muted">${t("locationcopy")}</p><button class="btn primary full" id="useLocation">◎ ${t("useLocation")}</button><p class="small muted">${t("locationPrivacy")}</p><label>${t("district")}<input id="district" placeholder="e.g. Kuching"></label><label>${t("state")}<select id="statePick">${states.map(s=>`<option>${s}</option>`).join("")}</select></label><button class="btn outline full" id="saveLocation">${t("confirm")}</button>`);$("#useLocation").onclick=()=>{if(!navigator.geolocation){toast(state.lang==="bm"?"Pelayar tidak menyokong lokasi.":"Geolocation is not supported by this browser.");return}navigator.geolocation.getCurrentPosition(pos=>{state.location={latitude:pos.coords.latitude,longitude:pos.coords.longitude};save();closeModal();toast(t("locationSaved"))},()=>toast(state.lang==="bm"?"Kebenaran lokasi tidak diberikan.":"Location permission was not granted."),{enableHighAccuracy:false,timeout:8000})};$("#saveLocation").onclick=()=>{state.location={district:$("#district").value,state:$("#statePick").value};save();closeModal();toast(t("locationSaved"))}}
function openReport(){let p=latestPeriod(),f=forecast();openModal(t("report"),`<div class="summary-line"><span>${t("estimatedcycle")}</span><strong>${state.cycleLength} days</strong></div><div class="summary-line"><span>${t("estimatedperiod")}</span><strong>${state.periodLength} days</strong></div><div class="summary-line"><span>${t("nextexpected")}</span><strong>${f?fmt(f.start):"—"}</strong></div><div class="summary-line"><span>${t("periodrecords")}</span><strong>${state.periods.length}</strong></div><div class="summary-line"><span>${t("qadaremaining")}</span><strong>${state.qada}</strong></div><p class="small muted">${t("predictionDisclaimer")}</p><button class="btn outline full" id="closeReport">${t("close")}</button>`);$("#closeReport").onclick=closeModal}
function saveLog(){let body=logSelections.body;state.logs[dateKey(today)]={...logSelections,body,colour:$("#bloodColour").value,notes:$("#logNotes").value};save();show("cycle");toast(t("saved"))}
function openQuiz(){
const bm=state.lang==="bm";const questions=bm?[
{q:"Apakah maksud haid?",o:["Pendarahan haid semula jadi","Semua jenis pendarahan","Pendarahan akibat luka","Pendarahan selepas bersalin sahaja"],a:0,e:"Haid ialah pendarahan semula jadi yang berkaitan dengan kitaran reproduktif wanita."},
{q:"Menurut panduan umum mazhab Syafi’i, apakah yang dilakukan terhadap solat fardu ketika haid?",o:["Solat seperti biasa","Tidak menunaikan solat","Ganti semua solat selepas suci","Solat hanya pada waktu malam"],a:1,e:"Dalam mazhab Syafi’i, wanita yang sedang haid tidak menunaikan solat fardu dan tidak perlu mengqada solat tersebut."},
{q:"Apakah hukum puasa Ramadan yang ditinggalkan kerana haid?",o:["Tidak perlu diganti","Perlu diqada selepas Ramadan","Diganti dengan solat sunat","Perlu dibayar setiap hari kepada orang lain"],a:1,e:"Puasa Ramadan yang ditinggalkan kerana haid perlu diqada pada hari lain."},
{q:"Bilakah seseorang wanita kembali menunaikan solat selepas haid?",o:["Sebaik sahaja darah berkurang","Selepas haid berhenti dan suci disahkan, kemudian mandi wajib","Selepas menunggu tujuh hari tanpa mengira keadaan","Selepas bulan berikutnya"],a:1,e:"Selepas tamat haid dan suci disahkan, mandi wajib dilakukan sebelum kembali menunaikan solat."},
{q:"Apakah tujuan utama merekod tarikh mula dan tamat haid?",o:["Menentukan diagnosis penyakit","Menggantikan nasihat doktor dan pihak agama","Membantu memahami corak kitaran dan menyediakan rekod rujukan","Menjamin tarikh haid seterusnya tepat"],a:2,e:"Rekod membantu mengenal pasti corak dan memudahkan perbincangan dengan profesional kesihatan atau pihak agama; ramalan tetap anggaran."}
]:[
{q:"What does menstruation (haid) generally refer to?",o:["Natural menstrual bleeding","Every type of bleeding","Bleeding caused by an injury","Only bleeding after childbirth"],a:0,e:"Haid refers to natural menstrual bleeding associated with the reproductive cycle."},
{q:"In the general Shafi’i teaching, what happens to obligatory prayers during menstruation?",o:["Continue praying as usual","Do not perform the prayers","Make up every prayer after purity","Pray only at night"],a:1,e:"In the Shafi’i school, obligatory prayers are not performed during menstruation and are not made up afterwards."},
{q:"What happens to Ramadan fasts missed because of menstruation?",o:["They do not need to be made up","They must be made up later","They are replaced with voluntary prayers","Someone else must fast instead"],a:1,e:"Ramadan fasts missed because of menstruation are made up on other days."},
{q:"When does a woman resume prayer after menstruation?",o:["As soon as bleeding becomes lighter","After bleeding ends, purity is established, and ghusl is performed","After waiting seven days in every case","At the start of the next month"],a:1,e:"After menstruation ends and purity is established, ghusl is performed before resuming prayer."},
{q:"Why is it useful to record the start and end dates of a period?",o:["To diagnose a medical condition","To replace medical and religious advice","To understand cycle patterns and keep a useful record","To guarantee the exact next period date"],a:2,e:"Records help identify patterns and support conversations with health professionals or religious authorities; predictions remain estimates."}
];let index=0,score=0,answered=false;
function draw(){let q=questions[index];openModal(bm?"Uji kefahaman":"Test your understanding",`<div class="quiz-progress"><span>${bm?"Soalan":"Question"} ${index+1} / 5</span><div class="progress"><span style="width:${(index+1)*20}%"></span></div></div><h3>${q.q}</h3><div class="quiz-answer-list">${q.o.map((v,i)=>`<button class="quiz-answer" data-quiz-option="${i}">${String.fromCharCode(65+i)}. ${v}</button>`).join("")}</div><div id="quizFeedback" class="quiz-feedback hidden"></div><button class="btn primary full" id="quizNext" disabled>${index===4?(bm?"Lihat keputusan":"See result"):(bm?"Seterusnya":"Next question")}</button><p class="small muted">${bm?"Kuiz pendidikan umum. Rujuk pihak berautoriti untuk hukum khusus.":"General educational quiz. Refer to qualified authorities for personal rulings."}</p>`);$$('[data-quiz-option]').forEach(b=>b.onclick=()=>{if(answered)return;answered=true;let chosen=Number(b.dataset.quizOption),correct=chosen===q.a;if(correct)score++;$$('[data-quiz-option]').forEach((x,i)=>{x.disabled=true;if(i===q.a)x.classList.add("correct");else if(i===chosen)x.classList.add("wrong")});let fb=$("#quizFeedback");fb.classList.remove("hidden");fb.textContent=(correct?(bm?"Betul! ":"Correct! "):(bm?"Belum tepat. ":"Not quite. "))+q.e;$("#quizNext").disabled=false});$("#quizNext").onclick=()=>{if(!answered)return;if(index<4){index++;answered=false;draw()}else{openModal(bm?"Keputusan kuiz":"Quiz result",`<div class="quiz-result"><strong>${score} / 5</strong><p>${bm?"Jawapan betul":"Correct answers"}</p><p>${score>=4?(bm?"Bagus! Teruskan belajar.":"Great work. Keep learning."):(bm?"Teruskan membaca panduan dan cuba lagi.":"Keep reviewing the guides and try again.")}</p></div><button class="btn primary full" id="quizDone">${bm?"Selesai":"Done"}</button><button class="btn outline full" id="quizRetry">${bm?"Cuba lagi":"Try again"}</button>`);$("#quizDone").onclick=closeModal;$("#quizRetry").onclick=()=>{index=0;score=0;answered=false;draw()}}}}
draw();}

function bind(){
$("#authSwitch").onclick=()=>{authMode=authMode==="signup"?"login":"signup";authText()};$$("[data-auth-lang]").forEach(b=>b.onclick=()=>{state.lang=b.dataset.authLang;save();authText()});
$("#authForm").onsubmit=async e=>{
    e.preventDefault();
    const email=$("#authEmail").value.trim().toLowerCase();
    const password=$("#authPassword").value;
    const name=$("#authName").value.trim();
    const submit=$("#authSubmit");
    const originalText=submit.textContent;

    if(authMode==="signup" && !name){
        $("#authIntro").textContent=state.lang==="bm"?"Sila masukkan nama anda.":"Please enter your name.";
        return;
    }
    if(authMode==="signup" && password.length<8){
        $("#authIntro").textContent=state.lang==="bm"?"Kata laluan mesti sekurang-kurangnya 8 aksara.":"Password must be at least 8 characters.";
        return;
    }

    submit.disabled=true;
    submit.textContent=state.lang==="bm"?"Sila tunggu...":"Please wait...";
    try{
        const result=authMode==="signup"
            ? await apiRequest("auth/register.php",{name,email,password,language:state.lang})
            : await apiRequest("auth/login.php",{email,password});

        if(!result || !result.user) throw new Error(state.lang==="bm"?"Respons pelayan tidak sah.":"Invalid server response.");

        state.name=result.user.name||name||"";
        state.email=result.user.email||email;
        state.authenticated=true;
        delete state.password;
        save();
        showApp();
    }catch(error){
        $("#authIntro").textContent=error.message|| (state.lang==="bm"?"Tidak dapat mengesahkan akaun.":"Unable to authenticate account.");
    }finally{
        submit.disabled=false;
        submit.textContent=originalText;
    }
};
$$("[data-view]").forEach(b=>b.addEventListener("click",()=>show(b.dataset.view)));
$$("[data-lang]").forEach(b=>b.onclick=()=>{state.lang=b.dataset.lang;save()});
$("#prevMonth").onclick=()=>{cursor.setMonth(cursor.getMonth()-1);renderCalendar()};$("#nextMonth").onclick=()=>{cursor.setMonth(cursor.getMonth()+1);renderCalendar()};
$("#addPeriod").onclick=modalPeriod;$("#addPast").onclick=modalPeriod;$("#editPeriods").onclick=()=>{$("#historyList").classList.remove("hidden");toast(t("history"))};$("#historyToggle").onclick=()=>{const list=$("#historyList"),hidden=list.classList.toggle("hidden");$("#historyToggle").setAttribute("aria-expanded",String(!hidden))};$("#historyList").addEventListener("click",e=>{let b=e.target.closest("[data-delete-period]");if(b){let list=[...state.periods].sort((a,b)=>b.start.localeCompare(a.start));let item=list[Number(b.dataset.deletePeriod)];state.periods=state.periods.filter(p=>p!==item);save();toast(t("periodDeleted"))}});
$("#bleedingStopped").onclick=modalEnd;$("#bleedingLog").onclick=()=>{show("logView")};$("#quickLog").onclick=$("#homeLog").onclick=()=>{show("logView")};$("#symptomShortcut").onclick=()=>show("logView");
$("#saveLog").onclick=saveLog;$$("[data-choice] button").forEach(b=>b.onclick=()=>{let group=b.closest("[data-choice]").dataset.choice,val=b.dataset.value;if(group==="body"){let a=logSelections.body;a.includes(val)?logSelections.body=a.filter(x=>x!==val):a.push(val);b.classList.toggle("selected")}else{logSelections[group]=val;$$(`[data-choice="${group}"] button`).forEach(x=>x.classList.toggle("selected",x===b))}});
$$(".log-tabs button").forEach(b=>b.onclick=()=>{ $$(".log-tabs button").forEach(x=>x.classList.toggle("active",x===b));document.getElementById(b.dataset.scroll).scrollIntoView({behavior:"smooth",block:"start"})});
$("#qadaPlus").onclick=()=>{state.qada++;save();toast(t("qadaAdded"))};$("#qadaMinus").onclick=()=>{state.qada=Math.max(0,state.qada-1);save();toast(t("qadaRemoved"))};$("#qadaSet").onclick=()=>{openModal(t("enterdays"),`<label>${t("days")}<input id="qadaInput" type="number" min="0" max="999" value="${state.qada}"></label><button class="btn primary full" id="qadaSave">${t("save")}</button>`);$("#qadaSave").onclick=()=>{state.qada=Math.max(0,Number($("#qadaInput").value)||0);save();closeModal()}};$("#qadaHistory").onclick=()=>{let el=$("#qadaHistoryList");el.classList.toggle("hidden");el.innerHTML=`<p>${state.qada} ${t("daysremaining")}</p>`};
$("#savePrayerNotes").onclick=()=>{state.prayerNotes=$("#prayerNotes").value;save();toast(t("prayerSaved"))};
$("#addPrayerRecord").onclick=()=>{openModal(state.lang==="bm"?"Tambah rekod peribadi":"Add personal record",`<p class="small muted">${state.lang==="bm"?"Catatan peribadi sahaja. Dapatkan panduan pihak berautoriti tentang kewajipan qada’ solat.":"Personal notes only. Confirm any prayer make-up obligation with a qualified religious authority."}</p><label>${state.lang==="bm"?"Tarikh":"Date"}<input id="prayerRecordDate" type="date" value="${dateKey(today)}"></label><label>${state.lang==="bm"?"Tajuk / kategori":"Title / category"}<input id="prayerRecordLabel" maxlength="80" placeholder="e.g. Guidance received"></label><label>${state.lang==="bm"?"Catatan":"Notes"}<textarea id="prayerRecordText" maxlength="500"></textarea></label><button class="btn primary full" id="savePrayerRecord">${t("save")}</button>`);$("#savePrayerRecord").onclick=()=>{const date=$("#prayerRecordDate").value;if(!date){toast(t("chooseDate"));return}state.prayerRecords=state.prayerRecords||[];state.prayerRecords.push({date,label:$("#prayerRecordLabel").value.trim(),note:$("#prayerRecordText").value.trim()});state.prayerRecords.sort((a,b)=>b.date.localeCompare(a.date));save();closeModal();toast(t("saved"))}};
$("#changeProfilePicture").onclick=()=>$("#profilePictureInput").click();
$("#profilePictureInput").onchange=async e=>{const file=e.target.files[0];if(!file)return;if(file.size>3*1024*1024){toast("Maximum image size is 3 MB.");e.target.value="";return}const form=new FormData();form.append("picture",file);form.append("action","upload");try{const res=await fetch(`${API_BASE}/profile.php`,{method:"POST",credentials:"same-origin",body:form});const data=await res.json();if(!res.ok||!data.ok)throw new Error(data.message||"Upload failed.");state.profilePicture=data.picture;localStorage.setItem(KEY,JSON.stringify(state));renderAccount();toast("Profile picture updated.")}catch(err){toast(err.message)}finally{e.target.value=""}};
$("#removeProfilePicture").onclick=async()=>{try{const form=new FormData();form.append("action","remove");const res=await fetch(`${API_BASE}/profile.php`,{method:"POST",credentials:"same-origin",body:form});const data=await res.json();if(!res.ok||!data.ok)throw new Error(data.message||"Unable to remove picture.");state.profilePicture="";localStorage.setItem(KEY,JSON.stringify(state));renderAccount();toast("Profile picture removed.")}catch(err){toast(err.message)}};
$$("[data-guide]").forEach(b=>b.onclick=()=>showGuide(b.dataset.guide));$("#quizBtn").onclick=openQuiz;
$("#warningShortcut").onclick=$("#warningBtn").onclick=warnings;$("#alertsBtn").onclick=warnings;$("#reportShortcut").onclick=openReport;$("#searchBtn").onclick=()=>{openModal(state.lang==="bm"?"Carian":"Search",`<input id="searchInput" placeholder="${state.lang==="bm"?"Cari panduan, rekod...":"Search guides, records..."}"><button class="btn primary full" id="doSearch">${t("confirm")}</button>`);$("#doSearch").onclick=()=>{let q=$("#searchInput").value.toLowerCase();closeModal();if(q.includes("haid")||q.includes("period"))show("cycle");else if(q.includes("warning")||q.includes("amaran"))warnings();else show("worship")}};
$("#toolsToggle").onclick=()=>{const grid=$("#toolsGrid"),collapsed=grid.classList.toggle("collapsed");$("#toolsToggle").textContent=collapsed?"⌄":"⌃";$("#toolsToggle").setAttribute("aria-expanded",String(!collapsed));grid.setAttribute("aria-hidden",String(collapsed))};
$("#setPinBtn").onclick=setPin;
$("#lockNowBtn").onclick=()=>{if(!state.pinEnabled){toast(state.lang==="bm"?"Tetapkan PIN dahulu.":"Set a PIN first.");return}state.locked=true;localStorage.setItem(KEY,JSON.stringify(state));showPinUnlock()};
$("#disablePinBtn").onclick=async()=>{try{await apiRequest("pin.php",{action:"disable"});state.pin="";state.pinEnabled=false;state.locked=false;localStorage.setItem(KEY,JSON.stringify(state));renderAccount();toast(state.lang==="bm"?"Kunci PIN dimatikan.":"PIN lock disabled.")}catch(e){toast(e.message)}};
$("#editName").onclick=()=>{openModal(state.lang==="bm"?"Edit profil":"Edit profile",`<label>${t("name")}<input id="newName" value="${state.name||""}" required></label><label>${t("email")}<input id="newEmail" type="email" value="${state.email||""}" required></label><button class="btn primary full" id="saveName">${t("save")}</button>`);$("#saveName").onclick=()=>{let n=$("#newName").value.trim(),e=$("#newEmail").value.trim();if(!n||!e){toast(state.lang==="bm"?"Lengkapkan nama dan e-mel.":"Enter your name and email.");return}state.name=n;state.email=e;save();closeModal()}};
$("#saveCycleSettings").onclick=()=>{state.cycleLength=Math.max(15,Math.min(60,Number($("#settingCycle").value)||28));state.periodLength=Math.max(1,Math.min(15,Number($("#settingPeriod").value)||5));save();toast(t("saved"))};
$("#modeSelect").onchange=e=>{state.mode=e.target.value;save()};$("#reminderToggle").onchange=e=>{state.reminders=e.target.checked;save()};$("#qadaReminder").onchange=e=>{state.qadaReminder=e.target.checked;save()};$("#fontSize").onchange=e=>{localStorage.setItem("nc_font",e.target.value);document.documentElement.style.setProperty("--scale",e.target.value)};
$("#exportData").onclick=()=>{let blob=new Blob([JSON.stringify(state,null,2)],{type:"application/json"}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="nisacycle-data.json";a.click();URL.revokeObjectURL(url);toast(t("exported"))};
$("#clearData").onclick=()=>{if(confirm(t("deleteConfirm"))){state={...fresh};save();toast(t("cleared"));show("home")}};
$("#checkRecords").onclick=()=>show("cycle");$("#estimateSettings").onclick=()=>{show("account");document.querySelector("#account details:nth-of-type(2)").open=true};$("#sendFeedback").onclick=()=>{let v=$("#feedbackInput").value.trim();if(v){$("#feedbackStatus").textContent=t("feedbackSent");$("#feedbackInput").value=""}};

$("#logoutBtn").onclick = async () => {
    try {
        await apiRequest("auth/logout.php", {});

        state.authenticated = false;
        delete state.password;

        save();
        showAuth();

    } catch (error) {
        toast(error.message);
    }
};

$("#modalClose").onclick=e=>{e.preventDefault();e.stopPropagation();closeModal()};$("#modal").onclick=e=>{if(e.target.id==="modal")closeModal()};document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!$("#modal").classList.contains("hidden"))closeModal()});
$("#account").addEventListener("change",e=>{if(e.target.id==="modeSelect")state.mode=e.target.value});
}
bind();

function applyAuthFormRules(){
    const passwordInput=$("#authPassword");
    if(passwordInput){
        passwordInput.minLength=authMode==="signup"?8:0;
        passwordInput.autocomplete="new-password";
        passwordInput.placeholder=state.lang==="bm"?"Sekurang-kurangnya 8 aksara":"At least 8 characters";
    }
    const emailInput=$("#authEmail");
    if(emailInput) emailInput.autocomplete="email";
}


async function restoreSession() {
    let user;
    try {
        const result = await apiRequest("auth/me.php");
        user = result.user;
    } catch (error) {
        state.authenticated = false;
        delete state.password;
        localStorage.setItem(KEY, JSON.stringify(state));
        showAuth();
        return;
    }

    state.name = user.name || "";
    state.email = user.email || "";
    state.authenticated = true;
    try { const profile=await apiRequest("profile.php"); state.profilePicture=profile.picture||""; } catch(e) { console.warn("Profile picture unavailable",e); }
    delete state.password;

    try {
        const saved = await apiRequest("state.php");
        if(saved.state) {
            const localState = load();
            const serverState = saved.state;
            const serverHasRecords = (serverState.periods||[]).length>0 || Object.keys(serverState.logs||{}).length>0 || Number(serverState.qada||0)>0 || (serverState.prayerRecords||[]).length>0;
            const localHasRecords = (localState.periods||[]).length>0 || Object.keys(localState.logs||{}).length>0 || Number(localState.qada||0)>0 || (localState.prayerRecords||[]).length>0;
            if(!serverHasRecords && localHasRecords) {
                const promptText = state.lang==="bm"
                    ? "Rekod lama masih tersimpan dalam browser ini tetapi belum ada rekod dalam akaun database. Import rekod lama ke akaun yang sedang log masuk?"
                    : "This browser contains older records, but this account has no records in the database yet. Import those records into the signed-in account?";
                if(window.confirm(promptText)) {
                    state = {...state,...localState,authenticated:true,name:user.name||"",email:user.email||""};
                    state.pin = "";
                    await syncState();
                } else {
                    state = {...state,...serverState,authenticated:true,name:user.name||"",email:user.email||""};
                }
            } else {
                state = {...state,...serverState,authenticated:true,name:user.name||"",email:user.email||""};
            }
        }
    } catch (error) {
        console.error("Unable to restore synced records:", error);
        toast(state.lang==="bm"?"Rekod server tidak dapat dimuatkan. Semak database.":"Could not load server records. Check the database.");
    }
    try {
        const pinStatus = await apiRequest("pin.php",{action:"status"});
        state.pinEnabled = !!pinStatus.enabled;
    } catch (error) {
        console.error("Unable to restore PIN status:", error);
    }
    state.pin = "";
    localStorage.setItem(KEY,JSON.stringify(state));
    if(state.pinEnabled && state.locked){showPinUnlock();return}
    renderAll();
    showApp();
}

if(localStorage.getItem("nc_font")){
    document.documentElement.style.setProperty("--scale",localStorage.getItem("nc_font"));
}
restoreSession();
