// What the people of the islands say, and the speech bubble it appears in.
import * as THREE from '../vendor/three.module.js';

export const LINES = {
  'Princess Rosa': ['Hello! Have you seen my castle?', 'You can visit me any time.', 'I think you are very kind.'],
  'Princess Lily': ['Welcome inside the castle!', 'The towers have golden tops.', 'Will you be my friend?'],
  'Princess Amber': ['What a lovely day for a walk!', 'I love all the pink flowers.', 'Can you build me a garden?'],
  'Princess Skye': ['Look how blue my dress is!', 'I wish I could fly like you.', 'The unicorns are my friends.'],
  'Princess Violet': ['Purple is the best colour!', 'Have you met the swans?', 'You are a brilliant builder.'],
  'Princess Coral': ['Hi there! Shall we explore?', 'Those arches go to other islands.', 'Come back soon!'],
  'Princess Hazel': ['I like your style!', 'Can you find the treasure chest?', 'Every princess can be brave.'],
  'Princess Pearl': ['Twirl with me!', 'My crown is nice and shiny.', 'You make me smile.'],
};

export function nextLine(who) {
  const mine = LINES[who.name], i = who.said || 0;
  who.said = (i + 1) % mine.length;
  return mine[i];
}

export const clipFor = (name, line) => `voice/${name.split(' ').at(-1).toLowerCase()}-${LINES[name].indexOf(line) + 1}.mp3`;

// a white bubble that floats over the speaker's head and shows through walls
export function bubble(name, text) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 192;
  const g = c.getContext('2d'), font = px => `bold ${px}px "Trebuchet MS", sans-serif`;
  g.fillStyle = '#fff'; g.strokeStyle = '#d8508a'; g.lineWidth = 8;
  g.beginPath(); g.roundRect ? g.roundRect(6, 6, 500, 180, 36) : g.rect(6, 6, 500, 180); g.fill(); g.stroke();
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = font(30); g.fillStyle = '#d8508a'; g.fillText(name, 256, 40);
  g.font = font(38); g.fillStyle = '#2a1a30';
  const rows = [''];
  for (const word of text.split(' ')) {
    const more = `${rows.at(-1)} ${word}`.trim();
    if (rows.at(-1) && g.measureText(more).width > 460) rows.push(word); else rows[rows.length - 1] = more;
  }
  rows.forEach((row, i) => g.fillText(row, 256, 115 + (i - (rows.length - 1) / 2) * 46));
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false }));
  s.scale.set(2.4, .9, 1); s.renderOrder = 10;
  return s;
}
