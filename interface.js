const byId = id => document.getElementById(id);
const screens = [...document.querySelectorAll('.screen')];
const context = byId('canvas').getContext('2d');
const hero = byId('heroArt').getContext('2d');
const preview = byId('preview').getContext('2d');
const playerKeys = new Set();
const pressedActions = new Set();
const attackKeys = {KeyJ:'punch',KeyK:'kick',KeyL:'burst',KeyO:'wave'};
const supportedKeys = new Set(['KeyA','ArrowLeft','KeyD','ArrowRight','ShiftLeft','ShiftRight','Space','KeyS','KeyI',...Object.keys(attackKeys)]);
const cardContexts = [];
let fighterIndex = fighters.findIndex(fighter => fighter.kind === 'finn');
let arenaIndex = 3;
let match = null;
let previousTime = 0;
let screen = 'home';

function clearInput() {
  playerKeys.clear();
  pressedActions.clear();
}

function show(name) {
  screens.forEach(element => {element.hidden = element.id !== name;});
  screen = name;
  clearInput();
  const focus = {home:'play',select:'roster',setup:'arenaList',stage:'pause'}[name];
  const target = byId(focus);
  (target.querySelector('[aria-pressed=true]') || target).focus();
}

function chooseFighter(index) {
  fighterIndex = index;
  [...byId('roster').children].forEach((button,i) => button.setAttribute('aria-pressed',i === index));
}

fighters.forEach((fighter,index) => {
  const button = document.createElement('button');
  const canvas = document.createElement('canvas');
  canvas.width = 140;
  canvas.height = 112;
  canvas.setAttribute('aria-hidden','true');
  const label = document.createElement('span');
  label.textContent = fighter.name;
  button.append(canvas,label);
  button.addEventListener('click',() => chooseFighter(index));
  byId('roster').append(button);
  cardContexts.push(canvas.getContext('2d'));
});
chooseFighter(fighterIndex);
byId('opponent').append(new Option('Aleatório','random'));
fighters.forEach((fighter,index) => byId('opponent').append(new Option(fighter.name,String(index))));

function chooseArena(index) {
  arenaIndex = index;
  [...byId('arenaList').children].forEach((button,i) => button.setAttribute('aria-pressed',i === index));
  drawArena(preview,index,0,true);
  byId('arenaName').textContent = arenas[index][0];
}
arenas.forEach(([name],index) => {
  const button = document.createElement('button');
  button.textContent = name;
  button.addEventListener('click',() => chooseArena(index));
  byId('arenaList').append(button);
});
chooseArena(arenaIndex);

function leave(destination) {
  stopMusic();
  match = null;
  show(destination);
}
byId('brand').onclick = () => leave('home');
byId('play').onclick = () => show('select');
byId('backHome').onclick = () => show('home');
byId('backSelect').onclick = () => show('select');
byId('next').onclick = () => {
  const opponent = byId('opponent').value;
  byId('matchup').textContent = fighters[fighterIndex].name+' × '+(opponent === 'random' ? 'CPU aleatória' : fighters[Number(opponent)].name);
  show('setup');
};

byId('file').onchange = () => {
  const file = byId('file').files[0];
  if (!file) return;
  if (importedUrl) URL.revokeObjectURL(importedUrl);
  importedUrl = URL.createObjectURL(file);
  const option = byId('track').querySelector('option[value=custom]');
  option.textContent = file.name;
  option.disabled = false;
  byId('track').value = 'custom';
  byId('audioStatus').textContent = '';
};

function start(rematch=false) {
  const chosen = byId('opponent').value;
  const options = fighters.filter((_,i) => i !== fighterIndex);
  const opponent = rematch ? match.cpu.fighter : chosen === 'random'
    ? options[Math.floor(Math.random()*options.length)] : fighters[Number(chosen)];
  match = createMatch(fighters[fighterIndex],opponent,arenaIndex,byId('difficulty').value);
  byId('pName').textContent = match.player.fighter.name+' · VOCÊ';
  byId('cName').textContent = 'CPU · '+opponent.name;
  byId('pLife').max = match.player.fighter.hp;
  byId('cLife').max = opponent.hp;
  byId('overlay').hidden = true;
  byId('pause').disabled = false;
  show('stage');
  byId('audioStatus').textContent = '';
  startMusic(byId('track').value).catch(() => {
    byId('audioStatus').textContent = 'O navegador não conseguiu reproduzir a faixa selecionada.';
  });
  drawMatch(context,match);
  updateHud();
}
byId('start').onclick = () => start();
byId('again').onclick = () => start(true);
byId('change').onclick = () => leave('select');
byId('exit').onclick = () => leave('setup');

function overlay(state) {
  const paused = state === 'pause';
  byId('result').textContent = ({pause:'Pausa',player:'Você venceu!',cpu:'CPU venceu',draw:'Empate'})[state];
  byId('resultDetail').textContent = paused ? 'Pressione Esc para continuar.' : match.left > 0 ? 'Fim do duelo' : 'Tempo esgotado';
  byId('again').hidden = paused;
  byId('resume').hidden = !paused;
  byId('overlay').hidden = false;
  byId(paused ? 'resume' : 'again').focus();
}

function togglePause() {
  if (!match || match.winner) return;
  match.paused = !match.paused;
  clearInput();
  if (match.paused) {
    soundtrack?.suspend();
    overlay('pause');
  } else {
    soundtrack?.resume();
    byId('overlay').hidden = true;
    byId('pause').focus();
  }
}
byId('pause').onclick = togglePause;
byId('resume').onclick = togglePause;

function press(key) {
  if (!playerKeys.has(key)) pressedActions.add(key);
  playerKeys.add(key);
}
window.addEventListener('keydown',event => {
  if (screen !== 'stage') return;
  if (event.code === 'Escape' && !event.repeat) { event.preventDefault(); togglePause(); return; }
  if (!supportedKeys.has(event.code) || match.paused || match.winner) return;
  event.preventDefault();
  press(event.code);
});
window.addEventListener('keyup',event => playerKeys.delete(event.code));
window.addEventListener('blur',clearInput);
document.addEventListener('visibilitychange',() => {
  if (document.hidden && match && !match.paused && !match.winner) togglePause();
});
document.querySelectorAll('[data-key]').forEach(button => {
  const key = button.dataset.key;
  button.onpointerdown = event => {
    if (!match || match.paused || match.winner) return;
    event.preventDefault();
    button.setPointerCapture(event.pointerId);
    press(key);
  };
  for (const type of ['pointerup','pointercancel','lostpointercapture']) {
    button.addEventListener(type,() => playerKeys.delete(key));
  }
  button.onclick = event => {if (event.detail === 0) pressedActions.add(key);};
});

function updateHud() {
  byId('pLife').value = match.player.life;
  byId('cLife').value = match.cpu.life;
  byId('timer').textContent = Math.ceil(match.left);
  byId('pSpecial').textContent = 'ENERGIA '+match.player.energy.toFixed(1)+' / 3';
  byId('cSpecial').textContent = 'ENERGIA '+match.cpu.energy.toFixed(1)+' / 3';
}

function frame(timestamp) {
  const dt = Math.min(.032,(timestamp-previousTime)/1000);
  previousTime = timestamp;
  const t = timestamp/1000;
  if (screen === 'home') {
    drawArena(hero,3,t);
    drawActor(hero,fighters.find(f=>f.kind==='tatsu'),748,391,1,t);
    drawActor(hero,fighters.find(f=>f.kind==='goku'),862,391,-1,t);
  } else if (screen === 'select') {
    fighters.forEach((fighter,index) => {
      const card = cardContexts[index];
      card.clearRect(0,0,140,112);
      card.save();
      card.scale(.65,.65);
      drawActor(card,fighter,106,166,1,t);
      card.restore();
    });
  } else if (match && !match.paused && !match.winner) {
    const has = (...codes) => codes.some(code => playerKeys.has(code));
    const action = [...pressedActions].find(code => attackKeys[code]);
    updateMatch(match,{
      move:Number(has('KeyD','ArrowRight'))-Number(has('KeyA','ArrowLeft')),
      run:has('ShiftLeft','ShiftRight'), guard:has('KeyI'), duck:has('KeyS'),
      jump:pressedActions.has('Space'), attack:attackKeys[action]
    },dt);
    pressedActions.clear();
    updateHud();
    drawMatch(context,match);
    if (match.winner) {
      stopMusic();
      byId('pause').disabled = true;
      overlay(match.winner);
    }
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
