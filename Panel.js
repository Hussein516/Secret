const PANEL = String.raw`<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>لوحة الإشراف</title>
<style>
*{box-sizing:border-box;margin:0;padding:0;border-radius:0}
[hidden]{display:none!important}
body{background:#f3f4f6;color:#222;font:14px Tahoma,"Segoe UI",Arial,sans-serif}
header{position:relative;background:#14213d;color:#fff;border-bottom:3px solid #a8873a;padding:12px;text-align:center;font-size:17px;font-weight:bold}
main,#login{max-width:720px;margin:0 auto;padding:12px;display:flex;flex-direction:column;gap:10px}
input,button,select{font:inherit;border:1px solid #a5a5a5;padding:10px 8px;background:#fff;color:#222;min-width:0;width:100%}
button{border-color:#14213d;color:#14213d;font-weight:bold;cursor:pointer}
button.on{background:#14213d;color:#fff}
button.red{background:#7a1f2b;border-color:#7a1f2b;color:#fff}
.row{display:grid;grid-template-columns:repeat(auto-fit,minmax(100px,1fr));gap:8px}
label{display:flex;flex-direction:column;gap:4px;font-size:12px}
#list{background:#fff;border:1px solid #14213d;height:45vh;min-height:240px;overflow-y:auto}
.msg{padding:11px;border-bottom:1px solid #e2e2e2;border-right:4px solid transparent;cursor:pointer;overflow-wrap:anywhere}
.msg b{color:#14213d}
.msg small{display:block;color:#6b6b6b;font-size:11px;margin-top:3px}
.msg a{display:inline-block;margin-top:5px;color:#1f4e8c;font-weight:bold}
.msg.sel{background:#f6f1e3;border-right-color:#a8873a}
.msg.day{cursor:default;background:#14213d;color:#fff;text-align:center;padding:4px}
.pager{display:flex;justify-content:center;gap:6px}
.pager button{width:48px}
.pager input{width:76px;text-align:center}
#toast{position:fixed;top:12px;left:50%;transform:translateX(-50%);width:max-content;max-width:92vw;background:#fff;border:1px solid #14213d;border-top:4px solid #1f5c3a;padding:10px 16px}
#toast.bad{border-top-color:#7a1f2b}
#dataBtn{position:absolute;left:8px;top:8px;width:auto;padding:6px 12px}
</style>
</head>
<body>
<header>لوحة الإشراف<button id="dataBtn" type="button" hidden>بيانات</button></header>
<form id="login">
<label>المستخدم<select id="user"><option>Joy</option><option>H</option><option>General</option></select></label>
<label>كلمة السر<input id="pass" type="password"></label>
<button class="on">دخول</button>
</form>
<main id="app" hidden>
<div class="row"><button id="tabM" class="on">الرسائل</button><button id="tabR">البلاغات</button><button id="tabL">السجل</button></div>
<div id="list"></div>
<div class="pager" id="pager" dir="ltr"><button id="prev">&lt;</button><input id="page" type="number" min="1"><button id="next">&gt;</button></div>
<label>المستخدم المحدد<input id="target" dir="ltr"></label>
<div class="row">
<label>سبب الطرد<input id="kickReason"></label>
<label>سبب الحظر<input id="banReason"></label>
<label>مدة الحظر (1m / 1h / 1d / 1w / inf)<input id="banDuration" dir="ltr" value="1h"></label>
<label>سبب الكتم<input id="muteReason"></label>
<label>مدة الكتم (1m / 1h / 1d / 1w / inf)<input id="muteDuration" dir="ltr" value="1h"></label>
</div>
<div class="row"><button data-kind="kick">طرد</button><button data-kind="ban" class="red">حظر</button><button data-kind="mute" class="on">كتم</button></div>
<div class="row"><button data-kind="unban">فك الحظر</button><button data-kind="unmute">فك الكتم</button><button id="dismiss" hidden>تجاهل البلاغ</button></div>
<div class="row"><button data-kind="delete">حذف الرسالة</button><button data-kind="clearprofile">حذف الصورة والنبذة</button></div>
</main>
<div id="toast" hidden></div>
<script>
var $=function(id){return document.getElementById(id)};
var ws,user="",key="",tab="m",page=1,pages=1,follow=true,picked=null,data=null,timer;
var KINDS={text:"رسالة",image:"صورة",audio:"صوت",avatar:"صورة بروفايل",bio:"نبذة"};
function toast(text,ok){var t=$("toast");t.textContent=text;t.className=ok?"":"bad";t.hidden=false;clearTimeout(timer);timer=setTimeout(function(){t.hidden=true},3000)}
function send(body){
  if(!ws||ws.readyState!==1){toast("جارٍ الاتصال، حاول بعد لحظة",false);return}
    body.key=key;
      body.user=user;
        ws.send(JSON.stringify(body));
        }
        function ask(){if(ws&&ws.readyState===1)send({action:"state",page:follow?0:page})}
        function connect(){
          ws=new WebSocket("wss://proud-sound-77a5.hsynalhndawy2.workers.dev/panel-ws");
            ws.onopen=ask;
              ws.onclose=function(){if(key)setTimeout(connect,1500)};
                ws.onmessage=function(e){
                    var d=JSON.parse(e.data);
                        if(d.type==="changed")ask();
                            else if(d.type==="denied"){key="";ws.close();$("login").hidden=false;$("app").hidden=true;$("dataBtn").hidden=true;toast("اسم المستخدم أو كلمة السر غير صحيحة",false)}
                                else if(d.type==="result"){toast(d.msg,d.ok);if(d.ok&&tab==="r")clearPick();ask()}
                                    else if(d.type==="export")save(d);
                                        else if(d.type==="state"&&d.asked===(follow?0:page)){$("login").hidden=true;$("app").hidden=false;$("dataBtn").hidden=false;data=d;page=d.page;pages=d.pages;render()}
                                          };
                                          }
                                          function clearPick(){picked=null;$("target").value="";$("dismiss").hidden=true}
                                          function when(t){return new Date(t).toLocaleString("en-GB")}
                                          function detail(i){
                                            return when(i.at)+" | بواسطة: "+i.by+" | من "+i.source+(i.duration?" | المدة: "+i.duration:"")+(i.reason?" | السبب: "+i.reason:"")+(i.message?" | الرسالة: "+i.message:"");
                                            }
                                            function tag(i){return i.role==="owner"?" (المالك)":i.role==="admin"?" (ادمن رتبة "+i.rank+")":""}
                                            function href(link){
                                              if(!link)return "";
                                                if(/^\d+$/.test(link))return "https://create.roblox.com/store/asset/"+link;
                                                  return link.indexOf("https://")===0?link:"";
                                                  }
                                                  function row(title,body,small,cls,link){
                                                    var el=document.createElement("div"),b=document.createElement("b"),t=document.createElement("bdi"),s=document.createElement("small");
                                                      el.className="msg"+cls;
                                                        b.dir="auto";
                                                          b.textContent=title+": ";
                                                            t.textContent=body;
                                                              s.textContent=small;
                                                                el.append(b,t,s);
                                                                  var url=href(link);
                                                                    if(url){
                                                                        var a=document.createElement("a");
                                                                            a.href=url;
                                                                                a.target="_blank";
                                                                                    a.rel="noopener noreferrer";
                                                                                        a.textContent="فتح الرابط";
                                                                                            a.onclick=function(e){e.stopPropagation()};
                                                                                                el.appendChild(a);
                                                                                                  }
                                                                                                    $("list").appendChild(el);
                                                                                                      return el;
                                                                                                      }
                                                                                                      function render(){
                                                                                                        if(!data)return;
                                                                                                          var list=$("list"),items=tab==="r"?data.reports:tab==="l"?data.log:data.messages,day="";
                                                                                                            var bottom=list.scrollTop+list.clientHeight>=list.scrollHeight-30,top=list.scrollTop;
                                                                                                              $("tabR").textContent="البلاغات ("+data.reports.length+")";
                                                                                                                $("pager").hidden=tab!=="m";
                                                                                                                  if(document.activeElement!==$("page"))$("page").value=page;
                                                                                                                    list.textContent="";
                                                                                                                      items.forEach(function(i){
                                                                                                                          if(tab==="l"){row(i.target,i.action,detail(i),"",i.link);return}
                                                                                                                              var rep=tab==="r",name=rep?i.target:i.username,at=rep?i.at:i.created_at;
                                                                                                                                  var link=rep?i.link:(i.media?i.media.src:"");
                                                                                                                                      var body=rep?"["+(KINDS[i.kind]||"رسالة")+"] "+(i.text||""):(i.message||"")+(i.media?" ["+KINDS[i.media.kind]+"]":"");
                                                                                                                                          var date=new Date(at).toLocaleDateString("en-GB");
                                                                                                                                              if(!rep&&date!==day){day=date;var h=document.createElement("div");h.className="msg day";h.textContent=date;list.appendChild(h)}
                                                                                                                                                  var el=row(name+(rep?"":tag(i)),body,when(at)+(rep?" | المبلّغ: "+i.reporter:""),picked&&picked.id===i.id?" sel":"",link);
                                                                                                                                                      el.onclick=function(){
                                                                                                                                                            if(picked&&picked.id===i.id)clearPick();
                                                                                                                                                                  else{
                                                                                                                                                                          picked={id:i.id,messageId:rep?i.messageId:i.id,text:rep?i.text:i.message,link:link};
                                                                                                                                                                                  $("target").value=name;
                                                                                                                                                                                          $("dismiss").hidden=!rep;
                                                                                                                                                                                                }
                                                                                                                                                                                                      render();
                                                                                                                                                                                                          };
                                                                                                                                                                                                            });
                                                                                                                                                                                                              if(!items.length)list.textContent="لا يوجد شيء";
                                                                                                                                                                                                                list.scrollTop=tab==="m"&&bottom?list.scrollHeight:top;
                                                                                                                                                                                                                }
                                                                                                                                                                                                                function save(d){
                                                                                                                                                                                                                  var out=["العقوبات والأحداث",""];
                                                                                                                                                                                                                    d.log.forEach(function(i){out.push(i.action+" - "+i.target+" | "+detail(i)+(i.link?" | الرابط: "+i.link:""))});
                                                                                                                                                                                                                      out.push("","البلاغات","");
                                                                                                                                                                                                                        d.log.forEach(function(i){if(i.action==="بلاغ")out.push(when(i.at)+" | "+i.by+" أبلغ عن "+i.target+": "+(i.message||"")+(i.link?" "+i.link:""))});
                                                                                                                                                                                                                          out.push("","الرسائل");
                                                                                                                                                                                                                            var day="";
                                                                                                                                                                                                                              d.messages.forEach(function(m){
                                                                                                                                                                                                                                  var date=new Date(m.created_at).toLocaleDateString("en-GB");
                                                                                                                                                                                                                                      if(date!==day){day=date;out.push("","== "+date+" ==")}
                                                                                                                                                                                                                                          out.push("["+new Date(m.created_at).toLocaleTimeString("en-GB")+"] "+m.username+tag(m)+": "+m.message+(m.media?" "+m.media.src:""));
                                                                                                                                                                                                                                            });
                                                                                                                                                                                                                                              var a=document.createElement("a");
                                                                                                                                                                                                                                                a.href=URL.createObjectURL(new Blob(["\ufeff"+out.join("\n")],{type:"text/plain;charset=utf-8"}));
                                                                                                                                                                                                                                                  a.download="chat-data-"+Date.now()+".txt";
                                                                                                                                                                                                                                                    document.body.appendChild(a);
                                                                                                                                                                                                                                                      a.click();
                                                                                                                                                                                                                                                        a.remove();
                                                                                                                                                                                                                                                        }
                                                                                                                                                                                                                                                        function setTab(t){tab=t;clearPick();["m","r","l"].forEach(function(x){$("tab"+x.toUpperCase()).className=x===t?"on":""});render()}
                                                                                                                                                                                                                                                        function go(n){
                                                                                                                                                                                                                                                          n=Math.floor(Number(n));
                                                                                                                                                                                                                                                            if(!n){$("page").value=page;return}
                                                                                                                                                                                                                                                              page=Math.min(pages,Math.max(1,n));
                                                                                                                                                                                                                                                                follow=page>=pages;
                                                                                                                                                                                                                                                                  $("page").value=page;
                                                                                                                                                                                                                                                                    clearPick();
                                                                                                                                                                                                                                                                      ask();
                                                                                                                                                                                                                                                                      }
                                                                                                                                                                                                                                                                      $("tabM").onclick=function(){setTab("m")};
                                                                                                                                                                                                                                                                      $("tabR").onclick=function(){setTab("r")};
                                                                                                                                                                                                                                                                      $("tabL").onclick=function(){setTab("l")};
                                                                                                                                                                                                                                                                      $("dataBtn").onclick=function(){send({action:"export"})};
                                                                                                                                                                                                                                                                      $("prev").onclick=function(){go(page-1)};
                                                                                                                                                                                                                                                                      $("next").onclick=function(){go(page+1)};
                                                                                                                                                                                                                                                                      $("page").onfocus=function(){this.select()};
                                                                                                                                                                                                                                                                      $("page").onchange=function(){go(this.value)};
                                                                                                                                                                                                                                                                      $("page").onkeydown=function(e){if(e.key==="Enter")this.blur()};
                                                                                                                                                                                                                                                                      $("target").oninput=function(){picked=null;$("dismiss").hidden=true;render()};
                                                                                                                                                                                                                                                                      document.querySelectorAll("[data-kind]").forEach(function(btn){
                                                                                                                                                                                                                                                                        btn.onclick=function(){
                                                                                                                                                                                                                                                                            var kind=btn.dataset.kind,field=$(kind+"Reason");
                                                                                                                                                                                                                                                                                send({action:"punish",kind:kind,target:$("target").value,reason:field?field.value:"",duration:$(kind==="mute"?"muteDuration":"banDuration").value,message:picked?picked.text:"",link:picked?picked.link:"",messageId:picked?picked.messageId:"",reportId:tab==="r"&&picked?picked.id:""});
                                                                                                                                                                                                                                                                                  };
                                                                                                                                                                                                                                                                                  });
                                                                                                                                                                                                                                                                                  $("dismiss").onclick=function(){if(picked)send({action:"dismiss",reportId:picked.id})};
                                                                                                                                                                                                                                                                                  $("login").onsubmit=function(e){
                                                                                                                                                                                                                                                                                    e.preventDefault();
                                                                                                                                                                                                                                                                                      key=$("pass").value;
                                                                                                                                                                                                                                                                                        user=$("user").value;
                                                                                                                                                                                                                                                                                          if(ws){ws.onclose=null;ws.close()}
                                                                                                                                                                                                                                                                                            connect();
                                                                                                                                                                                                                                                                                            };
                                                                                                                                                                                                                                                                                            setInterval(ask,30000);
                                                                                                                                                                                                                                                                                            </script>
                                                                                                                                                                                                                                                                                            </body>
                                                                                                                                                                                                                                                                                            </html>`;

                                                                                                                                                                                                                                                                                            export default {
                                                                                                                                                                                                                                                                                              async fetch() {
                                                                                                                                                                                                                                                                                                  return new Response(PANEL, {
                                                                                                                                                                                                                                                                                                        headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" },
                                                                                                                                                                                                                                                                                                            });
                                                                                                                                                                                                                                                                                                              },
                                                                                                                                                                                                                                                                                                              };
                                                                                                                                                                                                                                                                                                              
