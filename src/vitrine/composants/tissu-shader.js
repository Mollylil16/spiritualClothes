export const SOMMET = 'attribute vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }';
export const FRAGMENT = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 r, m; uniform float t; uniform vec3 c0, c1, c2;
float pli(vec2 q){
  q = mat2(.87,-.5,.5,.87) * q;
  q.x += .34 * sin(q.y * 1.15 + t * .13) + .12 * sin(q.y * 2.7 - t * .09);
  float h = .55 * sin(q.x * 2.1 + 1.1 * sin(q.y * .9 + t * .11));
  h += .27 * sin(q.x * 4.3 - q.y * 1.1 + 1.5 * sin(q.x * .8 - t * .1));
  h += .10 * sin(q.x * 9.1 + q.y * 1.9 + 2. * sin(q.y * 1.3 + t * .07));
  return h;
}
void main(){
  vec2 uv = gl_FragCoord.xy / r, q = (gl_FragCoord.xy - .5 * r) / min(r.y, r.x * 1.3) * 2.3;
  vec2 d = uv - m; d.x *= r.x / r.y;
  float creux = exp(-dot(d, d) * 9.) * .35;
  float e = .012, h = pli(q) - creux;
  vec3 n = normalize(vec3((h - pli(q + vec2(e, 0.)) + creux) / e * .42, (h - pli(q + vec2(0., e)) + creux) / e * .42, 1.));
  float lum = dot(n, normalize(vec3(-.45, .55, .75)));
  float reflet = pow(max(dot(n, normalize(vec3(-.25, .35, 1.))), 0.), 26.);
  float contre = pow(max(dot(n, normalize(vec3(.8, -.2, .45))), 0.), 5.);
  vec3 c = mix(c0, c1, smoothstep(-.1, .72, lum + h * .16));
  c = mix(c, c2, smoothstep(.62, 1.05, lum) * .55 + reflet * .4 + contre * .22);
  gl_FragColor = vec4(c, 1.);
}`;
