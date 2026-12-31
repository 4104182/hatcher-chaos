const $=id=>document.getElementById(id)
const modes=['Agent keys','Job key','Atomic claim']
const phases=['Receive','Claim','Send','Deliver']
const status=['','Received','Ready','Skipped','Sent','Filtered','Delivered','Duplicate']
const outcomes=[
  'Each agent sent a different key. The inbox accepted both emails for one completed job.',
  'Both agents sent the job key. The inbox remembered the first delivery and filtered the second.',
  'Only the first agent claimed the job. The other stopped before sending an email.'
]

// This experiment has a fixed input. Scrubbing asks Blood to reconstruct
// a phase from scratch, without advancing or configuring the paused swarm.
export function openRace(sim,modal,icon){
  let mode=0,first=0,phase=3,timer
  const group=(labels,id,name)=>'<div id="'+id+'" role="group" aria-label="'+name+'">'+
    labels.map((label,i)=>'<button data-index="'+i+'">'+label+'</button>').join('')+'</div>'
  modal('Two agents, one job',
    '<p class="intro">A queue gives both agents the same email job. Retries are off.</p>'+
    group(modes,'raceMode','Delivery strategy')+
    '<div class="raceMap"><div class="job">'+icon('Mail')+' Email receipt <b>#42</b></div>'+
    '<div class="fork"></div><div class="workers">'+['A','B'].map(id=>
      '<div class="worker"><strong>'+icon('Bot')+' Agent '+id+'</strong><code></code><b></b></div>').join('')+
    '</div></div>'+
    '<div id="totals">'+['Jobs completed','Send attempts','Deliveries'].map(label=>'<div><strong></strong>'+label+'</div>').join('')+'</div>'+
    '<p id="outcome" role="status"></p>'+group(phases,'phases','Simulation step')+
    '<div class="raceActions"><button id="order" title="Change which agent goes first"></button>'+
    '<button id="replayRace"></button></div>')
  const dlg=$('modal')
  dlg.classList.add('racing')
  function render(){
    const result=sim.race(mode,first,phase)
    for(const [id,index] of [['raceMode',mode],['phases',phase]]){
      for(const button of $(id).children)button.setAttribute('aria-pressed',String(+button.dataset.index===index))
    }
    dlg.querySelectorAll('.worker').forEach((el,i)=>{
      const state=result.states[i]
      el.dataset.state=state
      el.querySelector('code').textContent='key '+result.keys[i]
      el.querySelector('b').textContent=state===2&&mode===2?'Claimed':status[state]
    })
    const values=[result.completed,result.attempts,result.deliveries]
    $('totals').querySelectorAll('strong').forEach((el,i)=>el.textContent=values[i])
    $('totals').classList.toggle('duplicate',result.deliveries>1)
    $('outcome').textContent=[
      'Both agents receive job #42 in the same tick. The queue has issued one job twice.',
      mode===2?'A single atomic operation reserves job #42 for the first agent.':'Neither agent has exclusive ownership. Both are free to send.',
      result.attempts===1?'Only the agent that claimed the job sends a request.':'Two requests leave the workers. The inbox has yet to process them.',
      outcomes[mode]
    ][phase]
    $('order').innerHTML=icon('Repeat2')+' Agent '+(first?'B':'A')+' first'
    $('replayRace').innerHTML=timer?icon('Pause')+' Pause':icon('Play')+(phase===3?' Replay':' Play')
  }
  function stop(){clearInterval(timer);timer=null}
  function select(id,apply){
    $(id).onclick=e=>{
      const button=e.target.closest('button')
      if(!button)return
      stop();apply(+button.dataset.index);render()
    }
  }
  select('raceMode',i=>{mode=i})
  select('phases',i=>{phase=i})
  $('order').onclick=()=>{stop();first=1-first;render()}
  $('replayRace').onclick=()=>{
    if(timer)stop()
    else{
      if(phase===3)phase=0
      timer=setInterval(()=>{
        if(document.hidden)return
        if(++phase===3)stop()
        render()
      },1300)
    }
    render()
  }
  dlg.addEventListener('close',()=>{stop();dlg.classList.remove('racing')},{once:true})
  render()
}
