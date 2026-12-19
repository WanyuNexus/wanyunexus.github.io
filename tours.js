function watchVisibility(element, update, threshold=.10) {
  let visible = false;
  function refresh() { update(visible && !document.hidden && !modal.open); }
  new IntersectionObserver(entries=>{
    const entry=entries.at(-1);
    visible = entry.isIntersecting && entry.intersectionRatio >= threshold;
    refresh();
  },{threshold:[0,threshold]}).observe(element);
  document.addEventListener('visibilitychange',refresh);
  new MutationObserver(refresh).observe(modal,{attributes:true,attributeFilter:['open']});
}

function tour(element, durations) {
  const scene = element.querySelector('.scene');
  const steps = [...element.querySelectorAll('.steps button')];
  const toggle = element.querySelector('.toggle');
  const starts = durations.map((_,i)=>durations.slice(0,i).reduce((a,b)=>a+b,0));
  const end = starts.at(-1)+durations.at(-1);
  let elapsed = reduced.matches ? end : 0;
  let visible = false, manual = false, last = 0, frame = 0;
  const perform = createPerformance(scene, choose);
  let shown = -1, picked = false;
  function draw() {
    const index = starts.findLastIndex(time=>time<=elapsed);
    if (index !== shown) {
      shown = index;
      element.dataset.step = index;
      steps.forEach((button,i)=>button.setAttribute('aria-pressed',String(i===index)));
    }
    perform(index, elapsed-starts[index], picked || reduced.matches || elapsed>=end);
    element.dataset.time = Math.round(elapsed);
    steps.forEach((button,i)=>{
      button.style.setProperty('--fill',Math.min(100,Math.max(0,100*(elapsed-starts[i])/durations[i]))+'%');

    });
    const label = elapsed >= end ? '重播' : manual ? '继续' : '暂停';
    if (toggle.textContent !== label) toggle.textContent = label;
    if (toggle.hidden !== reduced.matches) toggle.hidden = reduced.matches;
  }
  function tick(now) {
    elapsed = Math.min(end,elapsed+Math.max(0,now-last));
    last = now;
    draw();
    if (elapsed<end) frame=requestAnimationFrame(tick);
  }
  function sync() {
    cancelAnimationFrame(frame);
    element.classList.toggle('frozen', !visible || (manual && !picked));
    draw();
    if (visible && !manual && elapsed<end && !reduced.matches) {
      last=performance.now();
      frame=requestAnimationFrame(tick);
    }
  }
  function choose(index) {
    elapsed = index===steps.length-1 ? end : starts[index] + durations[index] - 1200;
    picked = manual = true;
    sync();
  }
  steps.forEach((button,i)=>button.onclick=()=>choose(i));
  const cite = scene.querySelector('.cite');
  if (cite) cite.onclick=()=>choose(3);
  toggle.onclick=()=>{
    picked=false;
    if (elapsed>=end) {elapsed=0;manual=false;}
    else manual=!manual;
    sync();
  };
  watchVisibility(element,value=>{visible=value;sync()});
  reduced.addEventListener('change',()=>{if(reduced.matches) elapsed=end;sync()});
  sync();
}
tour(document.querySelector('#workspace .tour'),[2980,5300,4200,3100,3400]);
tour(document.querySelector('#evaluation .tour'),[5400,3400,5200,4500,4600]);

const windowsView = document.querySelector('.windows');
const picks = document.querySelectorAll('[data-product]');
let remaining = 1450, timer, began, onScreen=false;
function front(key) {
  windowsView.dataset.front=key;
  picks.forEach(p=>p.setAttribute('aria-pressed',String(p.dataset.product===key)));
}
function schedule() {
  if(timer) {clearTimeout(timer);remaining-=performance.now()-began;timer=null}
  if(onScreen && !reduced.matches && remaining>0){
    began=performance.now();
    timer=setTimeout(()=>{front('eval');remaining=0;timer=null},remaining);
  }
}
front('work');
picks.forEach(button=>button.onclick=()=>{remaining=0;schedule();front(button.dataset.product)});
windowsView.querySelectorAll('button').forEach(button=>{
  button.onclick=()=>showPreview(button.querySelector('img'));
});
watchVisibility(windowsView,value=>{onScreen=value;schedule()});

const trailer=document.querySelector('#trailer video');
watchVisibility(trailer,visible=>{
  if(visible && !reduced.matches && trailer.currentTime<8) trailer.play().catch(()=>{});
  else trailer.pause();
});
trailer.ontimeupdate=()=>{if(trailer.currentTime>=8) trailer.pause()};

// 指针位置、文字和点击反馈共用播放器时钟，暂停与跳步不启动额外的计时器。
function createPerformance(scene, choose) {
  const find = selector => scene.querySelector(selector);
  const pointer = document.createElement('div');
  pointer.className='demo-pointer';
  pointer.setAttribute('aria-hidden','true');
  pointer.innerHTML='<svg viewBox="0 0 25 31"><path d="M2 2L22 17 13 18 18 27 13 29 8 20 2 26Z"/></svg>';
  scene.append(pointer);
  const action=find('.act');
  const term=find('.document em');
  const composer=find('.composer');
  const chat=find('.chat');
  const cite=find('.cite');
  const evaluation = term ? null : evaluationDemo(scene,choose);
  function write(node,value){if(node.textContent!==value)node.textContent=value}
  const clamp=n=>Math.max(0,Math.min(1,n));
  let old=-1, lastPoint, origin, previous;
  const labels=term?['查术语','发送','查看引用','知识星图','']:['开始评测','确认开始','核对统计','对比回答',''];
  if(term) find('.send').onclick=()=>choose(2);
  return (step,time,settled)=>{
    const t=settled?10000:time;
    const phase=(start,length)=>clamp((t-start)/length);
    if(old!==step){
      origin=lastPoint;
      old=step;
      write(action,labels[step]);
      action.hidden=step===4 || Boolean(term && (step===1 || step===2));
      action.onclick=()=>choose(Math.min(step+1,4));
    }
    if(term){
      term.style.setProperty('--selection',100*(step?1:phase(520,1050))+'%');
      composer.hidden=step!==1;
      chat.hidden=step!==2 && step!==3;
      const question='差异显著，影响就很大吗？';
      write(find('.typed'),question.slice(0,Math.floor(question.length*phase(1350,2200))));
      const reply='不一定。原文明确说明效应量很小。';
      write(find('.chat p'),reply.slice(0,step===2?Math.floor(reply.length*phase(350,1450)):reply.length));
      cite.hidden=step===2 && t<1900;
    }else evaluation.draw(step,t,settled);
    pointer.hidden=settled || (step===4 && t>(term?1700:3600));
    if(previous) previous.classList.remove('predicted','pressed');
    delete pointer.dataset.hit;
    if(pointer.hidden)return;
    const box=scene.getBoundingClientRect();
    const at=(node,x=.5,y=.5)=>{
      const r=node.getBoundingClientRect();
      return [r.left-box.left+r.width*x,r.top-box.top+r.height*y];
    };
    const home=[box.width*.78,box.height*.73];
    let current=origin||home;
    function move(node,start,duration,x=.5,y=.5,hit=''){
      if(t<start)return;
      const target=at(node,x,y);
      const value=phase(start,duration);
      const ease=value*value*(3-2*value);
      const bend=Math.min(17,Math.abs(current[0]-target[0])*.065);
      current=[current[0]+(target[0]-current[0])*ease,current[1]+(target[1]-current[1])*ease-Math.sin(ease*Math.PI)*bend];
      if(!hit||value<1)return;
      const delta=t-start-duration;
      if(delta<540){previous=node;node.classList.add('predicted')}
      if(delta>=140&&delta<470){
        pointer.dataset.hit=hit;
        node.classList.add('pressed');
        const pulse=(delta-140)/330;
        pointer.style.setProperty('--pulse',pulse);
        pointer.style.setProperty('--ring',1-pulse);
      }
    }
    if(term){
      if(step===0){
        move(term,0,460,0,.65);
        move(term,520,1050,1,.65);
        move(action,1730,790,.6,.55,'lookup');
      }else if(step===1){
        move(composer,180,750,.14,.5,'focus');
        move(find('.send'),3650,1130,.5,.55,'send');
      }else if(step===2){
        move(chat,150,950,.85,.35);
        move(cite,2600,1130,.72,.55,'cite');
      }else if(step===3){
        move(find('.translated span'),50,810,.6,1);
        move(action,1710,920,.54,.48,'graph');
      }else move(find('.graph b'),100,990,.75,.75);
    }else evaluation.move(step,move);
    lastPoint=current;
    pointer.style.transform='translate('+(current[0]-2)+'px,'+(current[1]-2)+'px)';
  };
}

// 预设任务用于回放配置、运行和查阅结果，所有统计均为演示样例。
function evaluationDemo(scene,choose){
  const find=selector=>scene.querySelector(selector);
  const panels=[...scene.querySelectorAll('.panel')];
  const inputs=[...scene.querySelectorAll('.choices button,.bank')];
  const tabs=[...scene.querySelectorAll('.question-list button')];
  const names=['模型 A','模型 B','模型 C'];
  const examples=[
    ['在专业交流中，“研究计划”对应下列哪一项？','A · kutatási terv',['A · kutatási terv','B · szövegkorpusz','B · szövegkorpusz']],
    ['将“样本量”译成匈牙利语。','mintanagyság',['mintanagyság','minta','mintanagyság']],
    ['依据摘要，能否从统计显著推断效应很大？','不能，还要看效应量。',['不能，效应量很小。','可以，差异显著。','不能，显著性不代表大小。']]
  ];
  const progress=names.map((name,i)=>{
    const row=document.createElement('div');
    row.innerHTML='<b>'+name+'</b><i></i><span></span>';
    find('.progress').append(row);
    return row;
  });
  let question=-1, override=null;
  function showQuestion(index){
    if(index===question)return;
    question=index;
    const [stem,reference,answers]=examples[index];
    tabs.forEach((button,i)=>button.setAttribute('aria-pressed',String(index===i)));
    find('.stem').textContent=stem;
    find('.q-meta').textContent='1–0'+(index+4)+'　 '+tabs[index].textContent+'　 中文';
    const ref=find('.reference');
    ref.replaceChildren();
    if(index===0){
      ['kutatási terv','szövegkorpusz','szójegyzék','tudásgráf'].forEach((value,i)=>{
        const item=document.createElement('span');
        item.textContent='ABCD'[i]+'　'+value+(i===0?'　✓':'');
        ref.append(item);
      });
    }else ref.textContent='参考答案　'+reference;
    find('.peers').replaceChildren(...answers.map((answer,i)=>{
      const row=document.createElement('div');
      const correct=index===0?i===0:i!==1;
      const result=index===2?['5 / 5','1 / 5','5 / 5'][i]:correct?'100':'0';
      const status=index===2?'模型裁判':correct?'正确':'错误';
      row.className=correct?'right':'wrong';
      row.innerHTML='<b>'+names[i]+'</b><span>得分 '+result+'</span><small>'+status+'</small>';
      row.append(answer);
      return row;
    }));
  }
  scene.querySelectorAll('.report-nav button').forEach((button,i)=>{
    button.onclick=()=>{
      if(i===1) showPreview({src:'demo/assets/dark-scores.webp',alt:'能力与指标'});
      else choose([2,0,3,4][i]);
    };
  });
  tabs.forEach((button,index)=>button.onclick=()=>{choose(4);showQuestion(index)});
  inputs.forEach((button,i)=>button.onclick=()=>{
    override=inputs.map(input=>input.getAttribute('aria-pressed')==='true');
    override[i]=!override[i];
    choose(0);
  });
  return {
    draw(step,t,settled){
      if(panels[step].hidden || !find('.page-name').dataset.ready){
        panels.forEach((panel,i)=>panel.hidden=step!==i);
        find('.page-name').textContent=step<2?'新建评测':'评测结果';
        scene.querySelectorAll('.report-nav button').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===[-1,-1,0,2,3][step])));
        find('.page-name').dataset.ready='true';
      }
      if(!settled || step!==0)override=null;
      const action=find('.act');
      action.disabled=false;
      if(step===0){
        const checked=override || [830,1580,2330,3400].map(ms=>t>=ms);
        inputs.forEach((input,i)=>input.setAttribute('aria-pressed',String(checked[i])));
        find('.estimate').textContent=checked[3]?'60 题':'0 题';
        find('.selected').textContent=checked.slice(0,3).filter(Boolean).length+' 个';
        find('.banks').textContent=checked[3]?'5 个':'0 个';
        action.disabled=!checked.every(Boolean);
      }
      if(step===2){
        const counts=progress.map((row,i)=>{
          const n=Math.min(60,Math.floor(t/[52,61,56][i]));
          row.style.setProperty('--done',100*n/60+'%');
          row.querySelector('span').textContent=n+' / 60';
          return n;
        });
        const total=counts.reduce((sum,n)=>sum+n,0);
        find('.total strong').textContent=total;
        find('.total span').textContent=total===180?'已完成':'运行中';
        action.disabled=total!==180;
      }
      if(step===4)showQuestion(settled && question>=0 ? question : t<1950 ? 1 : 0);
    },
    move(step,move){
      const action=find('.act');
      if(step===0){
        inputs.slice(0,3).forEach((input,i)=>move(input,i*750,680,.5,.55,'model'+i));
        move(inputs[3],2500,740,.42,.52,'dataset');
        move(action,3950,1010,.65,.53,'start');
      }else if(step===1){
        move(find('.plan'),160,970,.48,.73);
        move(action,1920,1020,.6,.55,'confirm');
      }else if(step===2){
        move(progress[0],180,950,.55,.5);
        move(progress[1],1550,1010,.75,.5);
        move(action,3720,1020,.6,.55,'audit');
      }else if(step===3){
        move(find('.counts span:last-child'),100,950,.7,.6);
        move(find('tbody tr:nth-child(3) td:nth-child(3)'),1490,850,.6,.68);
        move(action,3010,1000,.6,.52,'compare');
      }else{
        move(tabs[0],680,1110,.5,.55,'choice');
        move(find('.peers div:nth-child(2)'),2290,950,.8,.75);
      }
    }
  };
}
