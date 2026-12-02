/* Audit Hunt — cầu nối Firebase cho bản website riêng.
   Cung cấp cùng giao diện "user" và "db" mà game dùng trên claude.ai,
   nên app.js chạy được ở cả hai nơi. Nếu firebase-config.js chưa điền,
   game tự chạy chế độ lưu trên máy (không đồng bộ). */
(function(){'use strict';
  const C=window.AH_FIREBASE||{};
  if(!C.apiKey||/DIEN_/.test(C.apiKey)||!window.firebase){console.info('Audit Hunt: chưa cấu hình Firebase → chạy chế độ lưu trên máy');return}
  firebase.initializeApp(C);
  const auth=firebase.auth(),fs=firebase.firestore();
  try{fs.settings({ignoreUndefinedProperties:true,merge:true})}catch(e){}

  /* Lưu cả tài liệu dưới dạng chuỗi JSON (_j) để không vướng giới hạn mảng lồng nhau của Firestore;
     giữ thêm các trường đơn giản ở ngoài để luật bảo mật kiểm tra được (vd. owner). */
  const pack=o=>{const out={_j:JSON.stringify(o===undefined?null:o)};if(o&&typeof o==='object'&&!Array.isArray(o))for(const[k,v]of Object.entries(o))if(v===null||['string','number','boolean'].includes(typeof v))out[k]=v;return out};
  const unpack=raw=>{if(!raw)return raw;if(typeof raw._j==='string'){try{return JSON.parse(raw._j)}catch(e){return {}}}return raw};
  const snap=s=>({id:s.id,exists:s.exists,data:()=>s.exists?unpack(s.data()):undefined});
  const qsnap=q=>({docs:q.docs.map(snap),size:q.size,empty:q.empty});

  function doc(path){const r=fs.doc(path);return{
    id:r.id,path,
    get:async()=>snap(await r.get()),
    set:async d=>{await r.set(pack(d))},
    update:async d=>{const cur=await r.get();await r.set(pack(Object.assign({},cur.exists?unpack(cur.data()):{},d)))},
    delete:async()=>{await r.delete()},
    onSnapshot:(next,err)=>r.onSnapshot(s=>next(snap(s)),err||(()=>{}))}}
  function collection(path){const r=fs.collection(path);return{
    get:async()=>qsnap(await r.get()),
    doc:id=>doc(path+'/'+id),
    onSnapshot:(next,err)=>r.onSnapshot(q=>next(qsnap(q)),err||(()=>{}))}}
  /* Giữ mã T01… an toàn: tạo tài liệu chỉ khi chưa ai lấy (transaction). */
  async function claim(path,data){const r=fs.doc(path);
    return fs.runTransaction(async tx=>{const s=await tx.get(r);if(s.exists)return false;tx.set(r,pack(data));return true})}

  /* Không để danh sách email quản lý trong mã công khai: hỏi thẳng Firestore.
     Luật bảo mật chỉ cho email quản lý đọc tài liệu responses/_admin → đọc được = là quản lý. */
  const adminCache={};
  async function isAdmin(u){if(!u||u.isAnonymous)return false;if(u.uid in adminCache)return adminCache[u.uid];
    let ok=false;try{await fs.doc('responses/_admin').get();ok=true}catch(e){ok=false}return adminCache[u.uid]=ok}
  const ready=new Promise(res=>{let done=false;auth.onAuthStateChanged(async u=>{
    if(!u){try{await auth.signInAnonymously()}catch(e){console.warn('Đăng nhập ẩn danh lỗi',e&&e.code);if(!done){done=true;res(null)}}return}
    if(!done){done=true;res(u)}})});

  const userNS={id:async()=>{const u=await ready;return u?u.uid:null},canEdit:async()=>isAdmin(await ready),
    email:async()=>{const u=await ready;return u&&u.email||''}};
  const dbNS={doc,collection,claim};

  window.AHFB={
    use:async n=>{const u=await ready;if(!u)return null;if(n==='user')return userNS;if(n==='db')return dbNS;return null},
    /* Đăng nhập quản lý bằng Google */
    adminSignIn:async()=>{const p=new firebase.auth.GoogleAuthProvider();p.setCustomParameters({prompt:'select_account'});
      const r=await auth.signInWithPopup(p);return (await isAdmin(r.user))?'ok':'notadmin'},
    signOut:async()=>{await auth.signOut()},
    isAdmin:async()=>isAdmin(await ready),
    currentEmail:async()=>{const u=await ready;return u&&u.email||''}};
})();
