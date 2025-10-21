/* ========== Inicialização e utilitários ========== */
const startBtn = document.getElementById('start-btn');
const loadBtn = document.getElementById('load-btn');
const clueGoal = 6;
document.getElementById('clue-goal').textContent = clueGoal;
let collectedClues = new Set(JSON.parse(localStorage.getItem('clues') || "[]"));
let collectedItems = JSON.parse(localStorage.getItem('items') || "[]");
const ambience = document.getElementById('ambience');
let ambienceOn = false;

/* Atualiza contador visual */
function updateClueUI(){
  const counter = document.getElementById('clue-counter');
  counter.textContent = collectedClues.size;
  const bar = document.querySelector('#progress-visual .bar') || (function(){ let b=document.createElement('div'); b.className='bar'; document.getElementById('progress-visual').appendChild(b); return b; })();
  const pct = Math.min(100, Math.round((collectedClues.size / clueGoal)*100));
  bar.style.width = pct+'%';
  // Log
  const log = document.getElementById('clues-log');
  log.innerHTML = '';
  collectedClues.forEach(c => {
    const li = document.createElement('li'); li.textContent = c; log.appendChild(li);
  });
  // Persist
  localStorage.setItem('clues', JSON.stringify(Array.from(collectedClues)));
}

/* função para coletar pista (apenas se ainda não coletada) */
function collectClue(id, text){
  if(!collectedClues.has(text)){
    collectedClues.add(text);
    // adicionar na lista visual
    const ul = document.getElementById('collected-list');
    const li = document.createElement('li'); li.textContent = text; li.dataset.clueId=id;
    ul.appendChild(li);
    updateClueUI();
  }
}

/* Start / Load */
startBtn.addEventListener('click', ()=>{ document.getElementById('main').scrollIntoView({behavior:'smooth'}); });
loadBtn.addEventListener('click', ()=>{ // recarrega progresso salvo
  const saved = JSON.parse(localStorage.getItem('clues')||"[]");
  const items = JSON.parse(localStorage.getItem('items')||"[]");
  collectedClues = new Set(saved);
  // repopular items
  const ul = document.getElementById('collected-list'); ul.innerHTML='';
  items.forEach(it => { const li=document.createElement('li'); li.textContent=it; ul.appendChild(li); });
  updateClueUI();
  alert('Progresso carregado.');
});

/* Reset */
document.getElementById('reset-btn').addEventListener('click', ()=>{
  if(confirm('Reiniciar investigação e apagar progresso?')){
    localStorage.clear(); location.reload();
  }
});

/* Theme / sound toggles */
document.getElementById('sound-toggle').addEventListener('click', ()=>{
  ambienceOn = !ambienceOn;
  if(ambienceOn){ ambience.play(); document.getElementById('sound-toggle').textContent='🔊'; }
  else { ambience.pause(); ambience.currentTime=0; document.getElementById('sound-toggle').textContent='🔈'; }
});
document.getElementById('theme-toggle').addEventListener('click', ()=>{
  document.body.classList.toggle('hacker');
  alert('Tema alternado.');
});

/* ========== IMAGE INSPECTION (hotspots e zoom) ========== */
const imageModal = document.getElementById('image-modal');
document.querySelectorAll('.inspect-image').forEach(btn=>{
  btn.addEventListener('click', e=>{
    const imgId = btn.dataset.img;
    const img = document.getElementById(imgId);
    openImageModal(img.src, img.alt);
  });
});

function openImageModal(src, alt){
  document.getElementById('image-zoom-area').innerHTML = `<img src="${src}" alt="${alt}">`;
  document.getElementById('image-hints').innerHTML = `<p class="note">Clique na imagem para procurar por detalhes.</p>`;
  imageModal.style.display='flex';
  // click handler for hidden clues
  const imageElm = document.querySelector('#image-zoom-area img');
  imageElm.addEventListener('click', () => {
    collectClue('pista-caixa-selo','Selo com inscrição antiga encontrada na caixa (letra: M).');
    document.getElementById('image-hints').innerHTML = `<p class="note">Você encontrou: selo com letra "M".</p>`;
  }, {once:true});
}
imageModal.querySelectorAll('.close-btn').forEach(b=>b.addEventListener('click', ()=>imageModal.style.display='none'));
imageModal.addEventListener('click', e=>{ if(e.target===imageModal) imageModal.style.display='none'; });

/* HOTSPOTS no mapa */
document.querySelectorAll('.hotspot').forEach(h=>{
  h.addEventListener('click', ()=>{
    const id = h.dataset.clue;
    if(id==='bilhete-pensao'){
      collectClue('bilhete-pensao','Bilhete rasgado: "...: o azar me persegue".');
      alert('Você achou um bilhete rasgado com um número estranho.');
    } else if(id==='armario-antigo'){
      collectClue('armario-antigo','Um armário antigo com pó: dentro, um fio de cabelo e uma etiqueta "Jean".');
      alert('Você achou um fio de cabelo e uma etiqueta "Jean".');
    }
    
  });
});

/* AUDIO PLAY ( gravação ) */
document.querySelectorAll('.play-audio').forEach(btn=>{
  btn.addEventListener('click', ()=>{
    const src = btn.dataset.src;
    // cria audio temporário
    const a = new Audio(src);
    a.play();
    a.onended = ()=>{ console.log('Gravação finalizada'); };
    alert('Gravação reproduzida (escute atentamente e use a cifra para decifrar).');
  });
});

/* CIFRA DE CÉSAR (decipher) */
document.getElementById('decipher-btn').addEventListener('click', ()=>{
  const txt = document.getElementById('cipher-text').textContent;
  const shift = parseInt(document.getElementById('caesar-shift').value,10);
  const dec = caesarDecode(txt, shift);
  document.getElementById('decipher-result').textContent = dec;
  // se decodificar para algo útil, conta como pista
  if(dec.toLowerCase().includes('secret')){
    collectClue('decipher1','Gravação decifrada revela: "There are secret...". (pista parcialmente compreendida)');
  } else {
    collectClue('decipher2','Você decifrou a gravação: '+dec);
  }
});
function caesarDecode(str, shift){
  // decodifica apenas letras básicas latinas
  return str.split('').map(ch=>{
    const code = ch.charCodeAt(0);
    if(code>=65 && code<=90){
      return String.fromCharCode(((code - 65 - shift + 26)%26)+65);
    } else if(code>=97 && code<=122){
      return String.fromCharCode(((code - 97 - shift + 26)%26)+97);
    } else return ch;
  }).join('');
}

/* ========== UNLOCK FILE (senha baseada em pista) ========== */
document.getElementById('unlock-file').addEventListener('click', ()=>{
  const pwd = document.getElementById('file-password').value.trim().toLowerCase();
  // a senha real é gerada a partir de uma pista: ex: "M13" (selo + bilhete) -> combine em "m13"
  const real = "m13";
  if(pwd === real){
    const file = document.getElementById('locked-file');
    file.innerHTML = `<h4>Anotações de Hugo</h4><p>Jean... estava sempre trancado. Ele colecionava insetos e páginas sobre rituais. Procure no antiquário.</p>`;
    collectClue('file-open','Arquivo aberto: anotações de Hugo mencionam Jean e coleção de insetos.');
  } else {
    alert('Senha incorreta. Procure mais pistas.');
  }
});

/* ========== DRAG & DROP EVIDENCE PARA O CADERNO ========== */
const dragItems = document.querySelectorAll('.evidence-item');
dragItems.forEach(it=>{
  it.addEventListener('dragstart', ev=>{ ev.dataTransfer.setData('text/plain', ev.target.dataset.clue); });
});
const dropZone = document.getElementById('drop-zone');
dropZone.addEventListener('dragover', ev=>{ ev.preventDefault(); dropZone.classList.add('over'); });
dropZone.addEventListener('dragleave', ev=>{ dropZone.classList.remove('over'); });
dropZone.addEventListener('drop', ev=>{
  ev.preventDefault(); dropZone.classList.remove('over');
  const clueId = ev.dataTransfer.getData('text/plain');
  // mapear para textos
  const mapping = {
    'escaravelho-photo':'Foto: escaravelho com inscrição "L".',
    'caixa-vermelha-selo':'Selo vermelho com símbolo M.',
    'fios-de-cabelo':'Fio de cabelo ruivo com resíduo de tinta.'
  };
  const text = mapping[clueId] || 'Objeto notado';
  if(!collectedItems.includes(text)){
    collectedItems.push(text);
    localStorage.setItem('items', JSON.stringify(collectedItems));
    collectClue(clueId, text);
  } else {
    alert('Item já no caderno.');
  }
});

/* ========== ENTREVISTAS INTERATIVAS (dialogue choices) ========== */
const interviewModal = document.getElementById('interview-modal');
document.querySelectorAll('.open-interview').forEach(btn=>{
  btn.addEventListener('click', ()=>{
    const suspect = btn.dataset.suspect;
    openInterview(suspect);
  });
});
function openInterview(name){
  interviewModal.style.display='flex';
  document.getElementById('interview-name').textContent = 'Entrevista: ' + (name==='gedeon'?'Sr. Gedeon': name==='oshea'?'Cora O\'Shea':'Jean Graz');
  const body = document.getElementById('interview-body'); body.innerHTML='';
  // base de respostas por suspeito
  const db = {
    'gedeon': {
      q1:'Gedeon: Eu estava na loja à noite. Muitos clientes, poucos horários. Pergunte ao balconista.',
      q2:'Gedeon: Conhecia Hugo de vista. Um jovem quieto. Ruivos chamam mais a atenção por aqui.',
      q3:'Gedeon: Os escaravelhos são relíquias. Compro para coleção. Não envio ameaças.'
    },
    'oshea': {
      q1:"Cora: Eu ouvi barulhos. Jean? Ele entrou e saiu. Tenho medo de dizer mais.",
      q2:"Cora: Clara veio à pensão antes de morrer. Chorosa e nervosa.",
      q3:"Cora: Escaravelho? Vi um em uma caixa, sim. Jean trocava cartas estranhas."
    },
    'graz': {
      q1:"Jean: Eu estava trancado. Estudando... ninguém devia me incomodar.",
      q2:"Jean: Não conhecia bem Hugo. Mas vi sua caixa — bonita, não é?",
      q3:"Jean: Insetos me fascinam. Mas eu os estudo, não os uso para matar."
    }
  };
  // armazenar o atual
  interviewModal.dataset.current = name;
  // perguntas
  document.querySelectorAll('.q-btn').forEach(qbtn=>{
    qbtn.onclick = ()=>{
      const ans = db[name][qbtn.dataset.q] || '...';
      const p = document.createElement('div'); p.className='chat-bubble'; p.textContent = ans;
      body.appendChild(p);
      // desbloqueia pistas específicas
      if(name==='graz' && qbtn.dataset.q==='q3'){
        collectClue('graz-insetos','Jean coleciona insetos e tem interesse obsessivo por escaravelhos.');
      }
      if(name==='oshea' && qbtn.dataset.q==='q1'){
        collectClue('oshea-jean','Cora ouviu Jean na noite — possível presença na cena.');
      }
      if(name==='gedeon' && qbtn.dataset.q==='q3'){
        collectClue('gedeon-loja','Gedeon confirma venda de escaravelhos; nota um cliente que pediu caixas vermelhas.');
      }
    };
  });
}
interviewModal.querySelectorAll('.close-btn').forEach(b=>b.addEventListener('click', ()=>interviewModal.style.display='none'));
interviewModal.addEventListener('click', e=>{ if(e.target===interviewModal) interviewModal.style.display='none'; });

/* ========== PALPITE FINAL ========== */
document.getElementById('submit-guess').addEventListener('click', ()=>{
  const sel = document.getElementById('suspect-select').value;
  const fb = document.getElementById('guess-feedback');
  if(!sel){ fb.textContent = 'Selecione um suspeito primeiro.'; return; }
  if(collectedClues.size < clueGoal){
    fb.textContent = `Você precisa coletar ao menos ${clueGoal} pistas (tem ${collectedClues.size}).`;
    return;
  }
  const correct = 'graz'; // fidelidade ao livro: Jean Graz
  if(sel===correct){
    fb.textContent = '✅ Parabéns — Acusação correta: Jean Graz. Você juntou as evidências certas.';
    fb.style.color = '#7ad07a';
    // exibir explicação
    setTimeout(()=>{ alert('Explicação: Jean colecionava insetos, foi visto trancado e cartas/arquivo ligam-no às vítimas.'); },200);
  } else {
    fb.textContent = '❌ Incorreto. O culpado continua em liberdade — reveja as pistas no caderno.';
    fb.style.color = '#ff7a7a';
  }
});

/* Atualizações iniciais e persistência de progresso */
updateClueUI();

/* Salva automaticamente as pistas (a cada 3s) */
setInterval(()=>{ localStorage.setItem('clues', JSON.stringify(Array.from(collectedClues))); localStorage.setItem('items', JSON.stringify(collectedItems)); },3000);

