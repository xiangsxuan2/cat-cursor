import {controls,settings} from './music.js?v=moon1'

const key='kitchen.mix.v1'
export function mixer(release,listen){
  let saved
  try{saved=JSON.parse(localStorage.getItem(key))}catch{}
  const slots=[settings(saved?.slots?.[0]),settings(saved?.slots?.[1]??{
    tempo:126,swing:54,reed:22,keys:90,drums:90,boost:24
  })]
  let active=saved?.active===1?1:0
  const panel=document.getElementById('panel')
  const mix=()=>slots[active]
  let scene=null
  document.getElementById('mix').onclick=()=>{
    release()
    panel.innerHTML=`<h2>午夜猫步</h2>
      <p id="note">切换 A / B 对比。调整自动保存在本机。</p>
      <div class="mixRow"><button>A</button><button>B</button>
        <select aria-label="试听场景"><option>潜行</option><option>追逐</option><option>躲藏</option><option>返程</option></select>
      </div>
      <div id="sliders"></div>
      <div class="actions"><button>恢复默认</button><button>复制到 B</button><button>回游戏</button></div>`
    const [a,b,reset,copy,done]=panel.querySelectorAll('button')
    const select=panel.querySelector('select')
    scene=0
    select.onchange=()=>scene=select.selectedIndex
    const rows=[]
    function save(){
      try{localStorage.setItem(key,JSON.stringify({slots,active}))}
      catch{panel.querySelector('#note').textContent='浏览器未允许保存，调整仅本次有效。'}
    }
    function refresh(){
      for(const [name,input,out] of rows){
        input.value=mix()[name]
        out.textContent=input.value
      }
      a.setAttribute('aria-pressed',active===0)
      b.setAttribute('aria-pressed',active===1)
      copy.textContent=active?'复制到 A':'复制到 B'
    }
    for(const [name,[title,min,max]] of Object.entries(controls)){
      const row=document.createElement('label')
      row.innerHTML=`${title}<input type="range" min="${min}" max="${max}"><output></output>`
      const [input,out]=row.children
      input.oninput=()=>{
        mix()[name]=input.valueAsNumber
        out.textContent=input.value
        save()
      }
      rows.push([name,input,out])
      panel.querySelector('#sliders').append(row)
    }
    a.onclick=b.onclick=e=>{active=Number(e.currentTarget===b);refresh();save()}
    reset.onclick=()=>{slots[active]=settings();refresh();save()}
    copy.onclick=()=>{slots[1-active]={...mix()};active=1-active;refresh();save()}
    done.onclick=()=>panel.close()
    panel.oncancel=null
    panel.onclose=()=>{scene=null;panel.onclose=null}
    refresh()
    panel.showModal()
    listen()
  }
  return {mix,get scene(){return scene}}
}
