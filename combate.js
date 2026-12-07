const moves = {
  punch:{windup:.12, total:.30, range:78, damage:8, stun:.20, cost:0},
  kick:{windup:.24, total:.53, range:109, damage:14, stun:.30, cost:0},
  burst:{windup:.25, total:.64, range:165, damage:22, stun:.36, cost:2},
  wave:{windup:.38, total:.83, range:330, damage:27, stun:.40, cost:3}
};
const difficultySettings = {
  easy:{speed:145, reaction:.34, guard:.17, damage:.68},
  normal:{speed:192, reaction:.23, guard:.38, damage:.90},
  hard:{speed:225, reaction:.14, guard:.60, damage:1.08}
};
const clamp = (value,min,max) => Math.max(min,Math.min(max,value));

function createActor(fighter, x, dir) {
  return {fighter,x,dir,y:0,vy:0,life:fighter.hp,energy:1,pose:'idle',
    phase:0,stun:0,attack:null,guard:false};
}

function createMatch(player,cpu,arena,difficulty) {
  return {player:createActor(player,260,1),cpu:createActor(cpu,700,-1),
    arena, ai:difficultySettings[difficulty], time:0, left:75, intro:1.15, paused:false,
    winner:null, decision:0, cpuInput:{}, effects:[]};
}

function chooseCpu(game, dt) {
  game.decision -= dt;
  if (game.decision > 0) return game.cpuInput;
  game.decision = game.ai.reaction;
  const {cpu,player,ai} = game;
  const distance = Math.abs(cpu.x-player.x);
  const sign = Math.sign(player.x-cpu.x);
  if (player.attack && distance < moves[player.attack.kind].range + 20 && Math.random() < ai.guard) {
    game.cpuInput = {guard:true,move:0};
  } else if (cpu.energy >= 3 && distance < 285 && distance > 120 && Math.random() < ai.guard) {
    game.cpuInput = {attack:'wave',move:0};
  } else if (distance > 73) {
    game.cpuInput = {move:sign,run:distance > 185,jump:player.y > 65 && distance < 145};
  } else {
    const roll = Math.random();
    const attack = cpu.energy >= 2 && roll < .22 ? 'burst' : roll < .57 ? 'punch' : 'kick';
    game.cpuInput = {move:0,attack};
  }
  return game.cpuInput;
}

function updateActor(actor, enemy, input, dt, speed) {
  actor.stun = Math.max(0,actor.stun-dt);
  actor.energy = Math.min(3,actor.energy+dt*.17);
  if (!actor.attack) actor.dir = enemy.x >= actor.x ? 1 : -1;
  actor.guard = !!input.guard && actor.y === 0 && !actor.attack && actor.stun === 0;
  if (!actor.attack && !actor.guard && !actor.stun) {
    if (input.jump && actor.y === 0) actor.vy = 510;
    const move = moves[input.attack];
    if (move && actor.energy >= move.cost) {
      actor.energy -= move.cost;
      actor.attack = {kind:input.attack,elapsed:0,resolved:false};
    } else if (!input.duck || actor.y > 0) {
      actor.x += (input.move || 0)*speed*(input.run ? 1.65 : 1)*dt;
    }
  }
  if (actor.y > 0 || actor.vy > 0) {
    actor.y = Math.max(0,actor.y+actor.vy*dt);
    actor.vy = actor.y > 0 ? actor.vy-1400*dt : 0;
  }
  if (actor.attack) {
    actor.attack.elapsed += dt;
    actor.pose = actor.attack.kind;
    actor.phase = actor.attack.elapsed/moves[actor.attack.kind].total;
  } else {
    actor.pose = actor.stun ? 'hurt' : actor.guard ? 'guard' : actor.y > 0 ? 'jump'
      : input.duck ? 'duck' : input.move ? (input.run ? 'run' : 'walk') : 'idle';
    actor.phase = actor.pose === 'jump' ? clamp((510-actor.vy)/1020,0,1) : .95;
  }
}

function pendingHit(attacker, target) {
  const attack = attacker.attack;
  if (!attack || attack.resolved) return null;
  const move = moves[attack.kind];
  if (attack.elapsed < move.windup) return null;
  attack.resolved = true;
  const offset = (target.x-attacker.x)*attacker.dir;
  if (offset < -12 || offset > move.range || Math.abs(target.y-attacker.y) > 76) return null;
  return {attacker,target,move,blocked:target.guard && target.dir === -attacker.dir};
}

function applyHit(game,{attacker,target,move,blocked}) {
  const damage = move.damage * (blocked ? .16 : 1) * (attacker === game.cpu ? game.ai.damage : 1);
  target.life = Math.max(0,target.life-damage);
  if (!blocked) {
    target.stun = move.stun;
    target.attack = null;
    target.pose = 'hurt';
    target.phase = 0;
  }
  target.x += attacker.dir*(blocked ? 14 : move.damage*1.65);
  attacker.energy = Math.min(3,attacker.energy+(blocked ? .09 : .43));
  game.effects.push({x:target.x,y:floor-target.y-83,life:.20,color:blocked ? '#9efbff' : '#fff28e'});
  playImpact(blocked);
}

function keepApart(a,b) {
  const first = a.x < b.x ? a : b;
  const second = first === a ? b : a;
  const gap = Math.abs(a.y-b.y) < 66 ? 49 : 0;
  if (second.x-first.x < gap) {
    first.x = clamp((a.x+b.x-gap)/2,41,919-gap);
    second.x = first.x+gap;
  } else {
    first.x = clamp(first.x,41,919-gap);
    second.x = clamp(second.x,first.x+gap,919);
  }
}

function updateMatch(game,input,dt) {
  game.time += dt;
  if (game.intro > 0) { game.intro -= dt; return; }
  game.left = Math.max(0,game.left-dt);
  const {player,cpu} = game;
  updateActor(player,cpu,input,dt,205);
  updateActor(cpu,player,chooseCpu(game,dt),dt,game.ai.speed);
  keepApart(player,cpu);
  const hits = [pendingHit(player,cpu),pendingHit(cpu,player)];
  for (const hit of hits) if (hit) applyHit(game,hit);
  keepApart(player,cpu);
  for (const actor of [player,cpu]) {
    if (actor.attack && actor.attack.elapsed >= moves[actor.attack.kind].total) actor.attack = null;
  }
  game.effects = game.effects.filter(effect => (effect.life -= dt) > 0);
  if (!player.life || !cpu.life || !game.left) {
    const difference = player.life/player.fighter.hp - cpu.life/cpu.fighter.hp;
    game.winner = Math.abs(difference) < .0001 ? 'draw' : difference > 0 ? 'player' : 'cpu';
    player.pose = game.winner === 'player' ? 'win' : player.life ? 'idle' : 'down';
    cpu.pose = game.winner === 'cpu' ? 'win' : cpu.life ? 'idle' : 'down';
  }
}

function drawMatch(context,game) {
  drawArena(context,game.arena,game.time);
  for (const actor of [game.player,game.cpu]) {
    context.fillStyle = '#05040a99';
    context.beginPath();
    context.ellipse(actor.x,floor+5,35,8,0,0,Math.PI*2);
    context.fill();
    context.save();
    if (actor === game.cpu && actor.fighter === game.player.fighter) context.filter = 'hue-rotate(130deg) saturate(1.4)';
    drawActor(context,actor.fighter,actor.x,floor-actor.y,actor.dir,game.time,actor.pose,actor.phase);
    context.restore();
    if (actor.guard) {
      context.strokeStyle = '#a7faffbb';
      context.lineWidth = 3;
      context.beginPath();
      context.ellipse(actor.x+actor.dir*19,floor-62,42,61,0,-1.2,1.2);
      context.stroke();
    }
    if (actor.pose === 'burst' || actor.pose === 'wave') {
      const progress = clamp((actor.phase-.24)*2,0,1);
      const x = actor.x+actor.dir*(25+(actor.pose === 'wave' ? 280 : 96)*progress);
      context.globalAlpha = progress ? (1-progress)*.85 : 0;
      context.fillStyle = actor.fighter.accent;
      context.beginPath();
      context.ellipse(x,floor-actor.y-85,49,13,0,0,Math.PI*2);
      context.fill();
      context.globalAlpha = 1;
    }
  }
  for (const effect of game.effects) {
    context.strokeStyle = effect.color;
    context.lineWidth = 3;
    for (let i=0;i<8;i++) {
      const angle = i*Math.PI/4;
      const radius = 7+(1-effect.life/.20)*37;
      context.beginPath();
      context.moveTo(effect.x+Math.cos(angle)*radius,effect.y+Math.sin(angle)*radius);
      context.lineTo(effect.x+Math.cos(angle)*(radius+14),effect.y+Math.sin(angle)*(radius+14));
      context.stroke();
    }
  }
  if (game.intro > 0) {
    context.font = '900 65px monospace';
    context.textAlign = 'center';
    context.fillStyle = '#edfa87';
    context.shadowColor = '#171023';
    context.shadowBlur = 14;
    context.fillText(game.intro > .55 ? 'PREPARE-SE' : 'LUTE!',480,180);
    context.shadowBlur = 0;
  }
}
