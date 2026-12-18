varying vec3 light;
varying float opacity,halo;
void main(){
  vec2 uv=2.*gl_PointCoord-1.;
  float d=dot(uv,uv);
  if(d>1.)discard;
  float coverage = mix(1.-smoothstep(.07,1.,d),exp(-4.6*d),halo);
  gl_FragColor=vec4(light,opacity*coverage);
}
