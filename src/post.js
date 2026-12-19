// The Enhanced picture (0.7): the scene is drawn to an off-screen target and
// composited with ambient occlusion from the depth buffer (objects sit in the
// corners and on the ground instead of floating), a soft glow round bright
// lights, and a vignette, then cut back to 15-bit colour with the same ordered
// dither as the PS1 modes, so it stays the same game, only less crude.

import {
  WebGLRenderTarget,
  DepthTexture,
  NearestFilter,
  UnsignedIntType,
  Vector2,
  ShaderMaterial,
  BufferGeometry,
  BufferAttribute,
  Mesh,
  Scene,
  OrthographicCamera,
} from 'three';

/** The picture modes the pause menu cycles through, in menu order. */
export const PICTURE = [
  { name: 'Enhanced 360p', height: 360, shadows: true, post: true },
  { name: 'PS1 240p + shadows', height: 240, shadows: true, post: false },
  { name: 'Fast 200p', height: 200, shadows: false, post: false },
];

/** Post tuning: metres for world distances, screen pixels at 360p for sizes. */
export const POST = {
  /** Occlusion: how far round a point to look, how deep a dip still counts, and how dark it gets. */
  aoRadius: 0.7,
  aoRange: 0.9,
  aoStrength: 1.7,
  /** Occlusion fades out into the fog, as a share of the fog distance. */
  aoFade: [0.1, 0.35],
  /** Glow round light sources (lamps, lit windows, signs, screens): how wide, how strong, and the share left by day. */
  glowRadius: 9,
  glowStrength: 1.6,
  glowDay: 0.35,
  /** Vignette darkening at the corners. */
  vignette: 0.22,
};

/**
 * Build the post pass.
 * @param {import('three').WebGLRenderer} R the renderer
 * @param {typeof POST} [k] tuning
 */
export function createPost(R, k = POST) {
  const target = new WebGLRenderTarget(2, 2, {
    minFilter: NearestFilter,
    magFilter: NearestFilter,
    depthBuffer: true,
  });
  target.depthTexture = new DepthTexture(2, 2, UnsignedIntType);
  const uniforms = {
    color: { value: target.texture },
    depth: { value: target.depthTexture },
    size: { value: new Vector2(2, 2) },
    near: { value: 0.1 },
    far: { value: 100 },
    focal: { value: 1 },
    reach: { value: 100 },
    aoRadius: { value: k.aoRadius },
    aoRange: { value: k.aoRange },
    aoStrength: { value: k.aoStrength },
    aoFade: { value: new Vector2(...k.aoFade) },
    glowDay: { value: k.glowDay },
    sun: { value: 0 },
    glowRadius: { value: k.glowRadius },
    glowStrength: { value: k.glowStrength },
    vignette: { value: k.vignette },
  };
  const material = new ShaderMaterial({
    uniforms,
    depthTest: false,
    depthWrite: false,
    vertexShader: `varying vec2 uv0;void main(){uv0=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader: `
uniform sampler2D color,depth;uniform vec2 size,aoFade;uniform float near,far,focal,reach,aoRadius,aoRange,aoStrength,glowRadius,glowStrength,glowDay,sun,vignette;
varying vec2 uv0;
float bayer2(vec2 a){a=floor(a);return fract(a.x*.5+a.y*a.y*.75);}
float bayer4(vec2 a){return bayer2(a*.5)*.25+bayer2(a);}
float hash(vec2 a){return fract(52.982*fract(dot(a,vec2(.06711,.005837))));}
// Distance along the view axis from the stored depth.
float lin(vec2 uv){float z=texture2D(depth,uv).r*2.-1.;return 2.*near*far/(far+near-z*(far-near));}
void main(){
 vec2 px=1./size;
 vec3 c=texture2D(color,uv0).rgb;
 float d=lin(uv0);
 // Ambient occlusion from depth alone. Each sample is compared with the plane
 // through this pixel (from its neighbours), so flat floors seen at a slant do
 // not darken themselves; dips deeper than aoRange are a different object far
 // behind and are ignored, so outlines do not get dark halos.
 float ao=0.;
 if(d<far*.9){
  float l=lin(uv0-vec2(px.x,0.)),r=lin(uv0+vec2(px.x,0.)),b=lin(uv0-vec2(0.,px.y)),t=lin(uv0+vec2(0.,px.y));
  float gx=abs(r-d)<abs(d-l)?r-d:d-l,gy=abs(t-d)<abs(d-b)?t-d:d-b;
  float rad=clamp(aoRadius*focal/d,2.,size.y*.12);
  float spin=hash(gl_FragCoord.xy)*6.283;
  for(int i=0;i<12;i++){
   float f=(float(i)+.5)/12.,a=spin+float(i)*2.39996;
   vec2 o=vec2(cos(a),sin(a))*sqrt(f)*rad;
   float s=lin(uv0+o*px),expect=d+gx*o.x+gy*o.y,dip=expect-s;
   ao+=smoothstep(.01+.004*d,.1,dip)*(1.-smoothstep(aoRange*.5,aoRange,dip));
  }
  ao=ao/12.*aoStrength*(1.-smoothstep(aoFade.x*reach,aoFade.y*reach,d));
 }
 c*=1.-min(ao,.7);
 // Glow: light sources (marked by the scene in alpha) bleed over their
 // surroundings. Only they glow, so sunlit concrete is not washed out.
 vec3 glow=vec3(0.);
 for(int i=0;i<8;i++){
  float a=float(i)*.785+.39;
  for(int j=1;j<3;j++){
   vec4 s=texture2D(color,uv0+vec2(cos(a),sin(a))*glowRadius*float(j)*.5*px*(size.y/360.));
   glow+=s.rgb*(1.-s.a)*2./float(j);
  }
 }
 c+=glow/12.*glowStrength*mix(1.,glowDay,sun);
 vec2 q=uv0-.5;q.x*=size.x/size.y;
 c*=1.-vignette*pow(clamp(length(q)*1.15,0.,1.),2.6);
 gl_FragColor=vec4(floor(c*31.+bayer4(gl_FragCoord.xy))/31.,1.);
}`,
  });
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const quad = new Mesh(geometry, material);
  quad.frustumCulled = false;
  const scene = new Scene();
  scene.add(quad);
  const ortho = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const drawing = new Vector2();

  return {
    /** Draw `world` from `cam` through the post pass to the screen. `reach` is the fog distance, `sun` 0 (night) to 1. */
    render(world, cam, reach, sun = 0) {
      uniforms.sun.value = Math.min(1, Math.max(0, sun));
      R.getDrawingBufferSize(drawing);
      if (target.width != drawing.x || target.height != drawing.y) target.setSize(drawing.x, drawing.y);
      uniforms.size.value.copy(drawing);
      uniforms.near.value = cam.near;
      uniforms.far.value = cam.far;
      // Pixels per metre at one metre away, for sizing the occlusion search.
      uniforms.focal.value = drawing.y / (2 * Math.tan((cam.fov * Math.PI) / 360));
      uniforms.reach.value = reach;
      R.setRenderTarget(target);
      R.clear();
      R.render(world, cam);
      R.setRenderTarget(null);
      R.render(scene, ortho);
    },
    uniforms,
  };
}
