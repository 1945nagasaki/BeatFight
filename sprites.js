const spriteSheets = {};
for (const kind of ['finn', 'teto', ...Object.keys(customFrames)]) {
  const poses = customFrames[kind] || Object.fromEntries(
    'idle walk run jump duck punch kick burst hurt down win'.split(' ').map(pose => [pose, [208, 144]])
  );
  spriteSheets[kind] = Object.fromEntries(Object.entries(poses).map(([pose, dimensions]) => {
    const image = new Image();
    image.src = `sprites/${kind}-${pose}.png`;
    return [pose, {image, dimensions}];
  }));
}

function drawSprite(context, fighter, x, y, direction, time, pose, phase) {
  const sheets = spriteSheets[fighter.kind];
  if (!sheets) return false;
  const animation = sheets[pose] || sheets[{wave:'burst', guard:'duck'}[pose]] || sheets.idle;
  const {image, dimensions:[width,height]} = animation;
  if (!image.complete || !image.naturalWidth) return false;
  const count = image.naturalWidth / width;
  const loop = ['idle','walk','run','win'].includes(pose);
  const frame = pose === 'down' ? count - 1 : loop
    ? Math.floor(time * (pose === 'idle' ? 5 : 11)) % count
    : Math.min(count - 1, Math.floor(phase * count));
  const custom = customFrames[fighter.kind];
  const scale = custom ? 132 / custom.idle[1] : 1.12;
  context.save();
  context.translate(x,y);
  context.scale(direction,1);
  context.imageSmoothingEnabled = false;
  context.drawImage(image, frame*width,0,width,height,
    (custom ? -width/2 : -72)*scale, -height*scale, width*scale,height*scale);
  context.restore();
  return true;
}
