// Live fire for the fire pit photos. Each photo's own flames are painted out of a small patch and
// a simulated fire is drawn there instead. Without WebGL, or with reduced motion, the original
// photo is left alone. PIT places the tongues of flame; CLEAN paints out the still ones.
const PITS = {
  // Farmhouse: home hero and hardscaping
  farmhouse: {
    W: 1717, H: 916, X: 700, Y: 620, S: 130, SCALE: 3,
    PIT: `void pit(vec2 px,inout vec3 bg,out float f,out float air){
  // Front lip of the pit hides the foot of the fire
  float lip=px.x<52.?mix(119.,126.5,clamp((px.x-18.)/34.,0.,1.)):mix(126.5,119.,clamp((px.x-52.)/73.,0.,1.));
  vec2 q=vec2(px.x,119.-px.y);
  // Small licks come and go beside the two main tongues
  float l1=.45+.9*noise(vec2(t*1.3,31.)),l2=.45+.9*noise(vec2(t*1.1,47.)),l3=.3+1.*noise(vec2(t*1.6,59.)),l4=.35+.9*noise(vec2(t*1.4,71.));
  f=tongue(q,37.,18.,60.,1.3);
  f=smax(f,tongue(q,45.,11.,44.*l2,5.1));
  f=smax(f,tongue(q,27.,10.,40.*l1,9.2));
  f=smax(f,tongue(q,92.,18.,62.,5.7));
  f=smax(f,tongue(q,83.,11.,46.*l3,17.9));
  f=smax(f,tongue(q,104.,10.,42.*l4,13.4));
  f=smax(f,tongue(q,64.,12.,24.*l3,23.1));
  f*=smoothstep(lip+.5,lip-2.,px.y);
  // Glow in the air around the flames
  air=exp(-pow((px.x-37.)/24.,2.)-pow((px.y-96.)/34.,2.))+exp(-pow((px.x-92.)/24.,2.)-pow((px.y-96.)/34.,2.));
}`,
    CLEAN(fill, ease) {
      for (let y = 55; y < 119; y++) {
        const k = ease((y - 55) / 8) * ease((119 - y) / 5);
        if (y < 91) { fill(y, 14, 56, 13, 7, k); fill(y, 65, 117, 7, 11, k); }
        else fill(y, 14, 117, 13, 11, k);
      }
    }
  },
  // Round patio pit: the band above the footer
  patio: {
    W: 1448, H: 1086, X: 625, Y: 390, S: 200, SCALE: 2.5,
    PIT: `void pit(vec2 px,inout vec3 bg,out float f,out float air){
  vec2 q=vec2(px.x,170.-px.y)/1.5;
  float l1=.4+1.*noise(vec2(t*1.3,31.)),l2=.45+.9*noise(vec2(t*1.1,47.)),l3=.4+1.*noise(vec2(t*1.6,59.)),l4=.35+1.*noise(vec2(t*1.4,71.));
  f=tongue(q,63.,17.,64.,1.3);
  f=smax(f,tongue(q,54.,11.,40.*l2,5.1));
  f=smax(f,tongue(q,82.,15.,45.,5.7));
  f=smax(f,tongue(q,73.,12.,48.*l3,17.9));
  f=smax(f,tongue(q,36.,11.,25.*l1,9.2));
  f=smax(f,tongue(q,98.,11.,29.*l4,13.4));
  f=smax(f,tongue(q,111.,8.,17.*l3,23.1));
  // Logs and lava rock are the dark parts of the photo: they stay in front of the fire
  float lum=dot(bg,vec3(.3,.59,.11)),low=smoothstep(143.,152.,px.y);
  f*=1.-low*(1.-smoothstep(.34,.6,lum));
  f*=smoothstep(180.,172.,px.y);
  // The white-hot bed between the logs shimmers
  bg*=mix(1.,.66+.6*noise(vec2(px.x*.11,px.y*.08-t*3.2)),low*smoothstep(.4,.7,lum)*smoothstep(182.,174.,px.y));
  air=exp(-pow((px.x-102.)/36.,2.)-pow((px.y-138.)/34.,2.))*.4;
}`,
    CLEAN(fill, ease) {
      for (let y = 58; y < 152; y++) {
        const k = ease((y - 58) / 10) * ease((152 - y) / 6);
        if (y < 95) fill(y, 80, 119, 3, 5, k);
        else if (y < 135) fill(y, 78, 137, 0, 8, k);
        else fill(y, 42, 176, 8, 8, k);
      }
    }
  }
};

matchMedia('(prefers-reduced-motion:reduce)').matches || document.querySelectorAll('.glow,.scene,.hearth').forEach(glow => {
  const photo = glow.querySelector('.on'), warm = glow.querySelector('.warm');
  const { W, H, X, Y, S, SCALE, PIT, CLEAN } = PITS[glow.matches('.hearth') ? 'patio' : 'farmhouse'];

  const VERT = 'attribute vec2 a;varying vec2 v;void main(){v=vec2(a.x*.5+.5,.5-a.y*.5);gl_Position=vec4(a,0.,1.);}';
  const FRAG = `precision highp float;
varying vec2 v;uniform sampler2D plate;uniform float t;uniform float gust;
// Whole-number hash: exact, so neighbouring cells always agree on their shared corners
float perm(float x){x=floor(mod(x,289.)+.5);return floor(mod((34.*x+1.)*x,289.)+.5);}
float hash(vec2 p){return fract(perm(perm(p.x)+floor(mod(p.y,289.)+.5))/41.);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
// Blends two tongues where they meet; adds nothing where there is no flame
float smax(float a,float b){float m=max(a,b),h=max(.22-abs(a-b),0.)/.22;return m+h*h*.055*min(1.,m*7.);}
float fbm(vec2 p){return noise(p)*.55+noise(p*2.03+7.1)*.3+noise(p*4.1+3.7)*.15;}

// One tongue: q is x across and height above the logs, c its centre, w half-width, H height
float tongue(vec2 q,float c,float w,float H,float s){
  H*=.62+.62*noise(vec2(t*2.1,s))*gust+.12*noise(vec2(t*6.,s+4.));
  float h=q.y/H;
  if(h>1.7||q.y<-6.)return 0.;
  float up=max(h,0.);
  // Bends travel up the flame, growing towards the tip
  float bend=(noise(vec2(s*3.1,q.y*.045-t*3.6))-.5)*w*1.7*up+(noise(vec2(s+t*.7,2.))-.5)*w*1.5*up;
  float x=(q.x-c-bend)/w;
  float girth=mix(1.,.36,smoothstep(.05,1.05,up));
  float body=1.-abs(x)/girth;
  // Fuel burns away in ragged patches that rise with the gas
  float n=fbm(vec2(q.x*.1+s*9.,q.y*.045-t*4.7));
  float fuel=1.05-up*.95;
  return max(0.,body*.72+fuel*.6-.44+(n-.5)*(.45+1.5*up))*smoothstep(1.45,.8,up);
}
${PIT}
void main(){
  vec2 px=v*${S}.;
  vec3 bg=texture2D(plate,v).rgb;
  float f=0.,air=0.;
  pit(px,bg,f,air);
  // Hot white core, yellow body, thin orange edge
  vec3 col=mix(vec3(.78,.2,.02),vec3(1.,.46,.04),smoothstep(.02,.26,f));
  col=mix(col,vec3(1.,.76,.2),smoothstep(.22,.55,f));
  col=mix(col,vec3(1.,.96,.8),smoothstep(.5,.92,f));
  float a=smoothstep(0.,.46,f);
  bg+=vec3(.34,.14,.02)*air*(.35+.65*gust)*.4;
  vec3 c=mix(bg,col,a);
  vec2 e=smoothstep(0.,.07,v)*smoothstep(0.,.07,1.-v);
  float edge=e.x*e.y;
  gl_FragColor=vec4(c*edge,edge);
}`;

  // Paint the still flames out, row by row, using the stone either side of them
  const cleanPlate = () => {
    const c = document.createElement('canvas'); c.width = c.height = S;
    const x = c.getContext('2d', { willReadFrequently: true });
    x.drawImage(photo, -X, -Y, W, H); // whole photo, so any srcset size lines up
    const im = x.getImageData(0, 0, S, S), src = im.data.slice();
    const ease = v => { v = Math.min(1, Math.max(0, v)); return v * v * (3 - 2 * v); };
    const mean = (y, at, n, ch) => {
      let sum = 0, k = 0;
      for (let j = -2; j <= 2; j++) for (let i = 0; i < n; i++, k++) sum += src[((y + j) * S + at + i) * 4 + ch];
      return sum / k;
    };
    // left = 0 means use only the colour on the right
    const fill = (y, from, to, left, right, k) => {
      for (let ch = 0; ch < 3; ch++) {
        const r = mean(y, to + 1, right, ch), l = left ? mean(y, from - left, left, ch) : r;
        for (let i = from; i <= to; i++) {
          const m = ease((i - from) / (to - from)), side = ease(Math.min(i - from, to - i) / 5), o = (y * S + i) * 4 + ch;
          im.data[o] = src[o] * (1 - k * side) + (l * (1 - m) + r * m + (Math.random() - .5) * 7) * k * side;
        }
      }
    };
    CLEAN(fill, ease);
    x.putImageData(im, 0, 0);
    return c;
  };

  const begin = () => {
    const cv = document.createElement('canvas');
    cv.width = cv.height = S * SCALE; cv.className = 'flames';
    cv.style.cssText = `left:${X / W * 100}%;top:${Y / H * 100}%;width:${S / W * 100}%;height:${S / H * 100}%`;
    const gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false });
    if (!gl) return;
    const prog = gl.createProgram();
    for (const [type, code] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, code); gl.compileShader(sh); gl.attachShader(prog, sh);
    }
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.bindAttribLocation(prog, 0, 'a');
    gl.vertexAttribPointer(gl.getAttribLocation(prog, 'a'), 2, gl.FLOAT, false, 0, 0);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cleanPlate());
    for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE);
    for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, p, gl.LINEAR);
    const uT = gl.getUniformLocation(prog, 't'), uG = gl.getUniformLocation(prog, 'gust');

    // The same uneven pulse drives the flames and the light they throw on the stone
    const pulse = s => .5 + .22 * Math.sin(s * 5.3 + 1.7 * Math.sin(s * 1.1)) + .16 * Math.sin(s * 8.9 + 2 * Math.sin(s * 1.7)) + .12 * Math.sin(s * 2.3);
    const draw = s => {
      const g = pulse(s);
      gl.uniform1f(uT, s); gl.uniform1f(uG, .75 + .45 * g);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      warm.style.opacity = (.5 + .42 * g).toFixed(3);
    };
    draw(20);
    warm.style.animation = 'none';
    glow.querySelector('.fire').prepend(cv);

    let clock = 20, last = 0, raf = 0, seen = false;
    const tick = now => {
      clock = 20 + (clock - 20 + Math.min(.1, (now - last) / 1000)) % 600; last = now;
      draw(clock);
      raf = seen ? requestAnimationFrame(tick) : 0;
    };
    new IntersectionObserver(es => {
      seen = es[es.length - 1].isIntersecting;
      if (seen && !raf) { last = performance.now(); raf = requestAnimationFrame(tick); }
    }).observe(glow);
    cv.addEventListener('webglcontextlost', () => { seen = false; cv.remove(); warm.style.cssText = ''; });
  };

  // Start on load, not decode(): the browser can hold decode() back for seconds on a busy page
  photo.complete && photo.naturalWidth ? begin() : photo.addEventListener('load', begin, { once: true });
});
