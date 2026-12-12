import config from './config.js';
const $=id=>document.getElementById(id), admin=!!$('inbox');
const bubble=(m,mine)=>{const p=document.createElement('p');p.textContent=m.text;if(m.from===mine)p.className='me';return p};
if(!config){
 if(admin)$('inbox').textContent='المحادثة غير مفعلة: أضف إعدادات Firebase في config.js';
 else{$('msgs').textContent='المحادثة تتفعل قريباً.';$('send').hidden=$('who').hidden=true}
}else start().catch(e=>{(admin?$('inbox'):$('msgs')).textContent='تعذر الاتصال بالمحادثة: '+e.code});
async function start(){
 const V='https://www.gstatic.com/firebasejs/10.12.2/';
 const {initializeApp}=await import(V+'firebase-app.js');
 const A=await import(V+'firebase-auth.js'), F=await import(V+'firebase-firestore.js');
 const app=initializeApp(config,admin?'admin':'visitor'), auth=A.getAuth(app), db=F.getFirestore(app);
 let id, stop;
 const msgs=u=>F.collection(db,'chats',u,'messages');
 const watch=(u,box,mine)=>{stop?.();stop=F.onSnapshot(F.query(msgs(u),F.orderBy('at')),s=>{box.replaceChildren(...s.docs.map(d=>bubble(d.data(),mine)));box.scrollTop=box.scrollHeight},e=>box.textContent='خطأ: '+e.code)};
 const send=async(input,from,extra)=>{
  const text=input.value.trim();if(!text||!id)return;input.value='';
  try{
   await F.setDoc(F.doc(db,'chats',id),{...extra,last:text.slice(0,100),updatedAt:F.serverTimestamp()},{merge:true});
   await F.addDoc(msgs(id),{text,from,at:F.serverTimestamp()});
  }catch(e){input.value=text;alert('ما وصلت الرسالة: '+e.code)}};
 if(!admin){
  await A.signInAnonymously(auth);id=auth.currentUser.uid;watch(id,$('msgs'),'user');
  $('send').onsubmit=e=>{e.preventDefault();send($('text'),'user',{name:$('who').value.trim()||'زائر'})};
  return}
 $('login').onsubmit=e=>{e.preventDefault();A.signInWithEmailAndPassword(auth,$('email').value,$('pass').value).catch(x=>alert('فشل الدخول: '+x.code))};
 $('reply').onsubmit=e=>{e.preventDefault();send($('answer'),'admin',{})};
 A.onAuthStateChanged(auth,user=>{
  if(!user)return;$('login').hidden=true;
  F.onSnapshot(F.query(F.collection(db,'chats'),F.orderBy('updatedAt','desc')),s=>{
   $('chats').replaceChildren(...s.docs.map(d=>{const b=document.createElement('button');b.className='btn off';b.textContent=d.data().name+': '+d.data().last;
    b.onclick=()=>{id=d.id;$('thread').hidden=false;watch(id,$('adminMsgs'),'admin')};return b}));
   if(s.empty)$('chats').textContent='ماكو محادثات بعد.';
  },e=>$('chats').textContent='خطأ: '+e.code)});
}
