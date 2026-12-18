attribute vec3 radiance;
attribute vec4 params;
uniform float exposure, stage, time, intro, find, shift, retreat, pixel, compact, target;
varying vec3 light;
varying float opacity, halo;
mat2 yaw(float a){
  float c=cos(a),s=sin(a);
  return mat2(c,-s,s,c);
}
void main() {
  float seed=params.w, part=params.y, joint=params.z;
  float size=params.x, power=1.;
  vec3 p=position;
  light=radiance;
  bool walker=part>0.5&&part<9.5;
  bool hero=part==1.;
  float approach = .5-.5*cos(min(1.,intro*.33)*3.14159);
  // Two measured steps into range, then settle the weight on the front foot.
  float gait = min(1.,intro/2.24);
  float stepCycle = 4.35 + 6.283185*(1.-pow(1.-gait,1.3)) + .18*sin(time*.94);
  float drift = .033*sin(time*.56);
  vec3 anchor=vec3(.65+drift*.44+(1.-approach)*.28,0.,4.58+drift+(1.-approach)*.96);
  if(walker) {
    float cycle=hero ? stepCycle : time*(3.4+mod(part,3.)*.4)+part*9.;
    float stride=sin(cycle)*sign(joint)*(hero ? 1.-.27*approach : 1.);
    float bob=abs(sin(cycle))*.022;
    if(abs(joint)==1.) {
      float knee= -max(0.,cos(cycle)*sign(joint))*.54-.048;
      float foot=max(0.,cos(cycle)*sign(joint))*.098;
      if(p.y<.474){
        p.yz= yaw(knee)*(p.yz-vec2(.474,.013))+vec2(.474,.013);
      }
      p.yz= yaw(stride*.362)*(p.yz-vec2(.901,0.))+vec2(.901,0.);
      p.y-=(1.-smoothstep(0.,.44,p.y))*(.044*stride*stride-foot*.22);
    }
    if(abs(joint)==2.)p.yz=yaw(-stride*.278)*(p.yz-vec2(1.37,0.))+vec2(1.37,0.);
    p.y-=bob*smoothstep(.15,.8,p.y);
    p.x+=cos(cycle)*.019*smoothstep(.12,1.,p.y);
    p.xz = yaw(.09*sin(cycle)*smoothstep(.85,1.35,p.y))*p.xz;
    if(hero){
      p.xz=yaw(-.64+.037*sin(time*.82))*p.xz;
      p.y+=sin(time*1.88)*.006*smoothstep(.8,1.34,p.y);
      p.z*=-1.;
      p+=anchor;
      float lock=smoothstep(.07,.96,approach*1.5+(1.81-position.y)*.32);
      light=mix(vec3(.17,.54,1.)*radiance.g,light,.5+.5*lock);
      float returnBand=position.y-mod(time*.60,3.)+.44;
      power=.72+target*.19+.23*exp(-returnBand*returnBand*90.);
      light*=vec3(.86,1.04,.97);
    }else{
      float n=part-2.;
      float across=mod(n,2.)*2.-1.;
      p*=.92+.06*sin(n*5.);
      p.xz=yaw(across*(.51+n*1.28))*p.xz;
      p+=vec3(across*(1.2+1.07*sin(n*7.))+.35+sin(time*.21+n)*.65,0.,8.4+n*1.99+sin(time*.28+part)*1.26);
      power=.39;
    }
  }else if(part==10.||part==12.){
    p+=anchor;
    power=part==10. ? .46+.22*sin(time*2.-length(position)*4.) : .42;
    if(part==10. && length(position.xz)>.88) p.xz+=position.xz*.10*sin(time*1.55);
  }else if(part==11.) {
    power=.68;
  }else if(part==13.||part==24.) {
    light=mix(light.b*vec3(.13,.45,1.),light,smoothstep(-.1,.5,intro*.88-p.y*.22));
    power=.9+.15*sin(time*1.9-p.y*4.);
  }else if(part>=20. && part<23.){
    float recognized=smoothstep(0.,.32,find*1.1-(part-20.)*.31);
    light=mix(vec3(.19,.56,.96)*light.g,light,.24+.76*recognized);
    power=.74+recognized*.24;
  }else if(part==23.){
    p.x+=.019*sin(p.y*29.-time*1.55)+.008*sin(p.y*59.+time*1.78);
    p.y+=.014*cos(seed*6.+time*1.4);
    power=.46;
  }
  // A moving, very narrow band of extra return on the scanned surfaces.
  if(part==0.||part==11.){
    float sweep=length(p.xz)-mod(time*2.38+2.2,24.);
    power+=.46*exp(-sweep*sweep*4.);
  }
  if(stage==0.){
    // Suppress returns from furniture and trusses hidden by the nearest person.
    if(p.z>anchor.z+.42){
      vec2 local=(p.xy-cameraPosition.xy)*(anchor.z+cameraPosition.z)/(p.z+cameraPosition.z)+cameraPosition.xy-anchor.xy;
      float silhouette=length((local-vec2(0.,1.067))/vec2(.344,.52));
      float head=length((local-vec2(.0,1.64))/vec2(.147,.212));
      float legs=length((local-vec2(.0,.51))/vec2(.259,.52));
      power*=mix(.018,1.,smoothstep(.84,1.24,min(min(silhouette,head),legs)));
      if(part==0. && p.z>9. && p.y>1.35) {
        vec2 panel=(p.xy-cameraPosition.xy)*(11.4+cameraPosition.z)/(p.z+cameraPosition.z)+cameraPosition.xy;
        if (p.z>11.5 && abs(panel.x+1.54)<1.24 && abs(panel.y-3.03)<.29)power*=.04;
        panel=(p.xy-cameraPosition.xy)*(10.5+cameraPosition.z)/(p.z+cameraPosition.z)+cameraPosition.xy;
        if (p.z>10.6 && abs(panel.x-3.78)<1.10 && abs(panel.y-3.12)<.255)power*=.04;
      }
    }
    if(part==0.) {
      power*=.49;
      if(p.y>1.5)power*=.95;
      if(p.y<1.&&p.z>8.)power*=.53;
    }
    if(part==10.)power*=.91;
    if(!hero)light=mix(light,vec3(light.b*.62,light.b*.84,light.b),.21);
    if(hero && position.y>1.55)power*=.77;
  }
  if(stage==1.){
    if(part==0.)power*=.56;
    p.z+=1.03;
    p.x+=.12;
  }
  if(stage==3.)p.z+=.36;
  float d=max(.01,p.z);
  float loose=abs(shift);
  float release=loose*loose*(.58+.48*seed);
  p.x+=shift*(.21+release*(seed-.38))*d;
  p.y+=release*(fract(sin(seed*413.)*931.)-.5)*d*.58;
  p.z+=release*seed*d*.7;
  p.z+=retreat*min(.72,d*.22);
  vec4 view=modelViewMatrix*vec4(p.x,p.y,-p.z,1.);
  gl_Position=projectionMatrix*view;
  float dist=-view.z;
  float radius=size*pixel*(1.67-compact*.12)*clamp(1.16-dist*.02,.66,1.1);
  halo=step(4.55,size);
  if(halo>.5) radius*=1.66;
  // A mild circle of confusion grows on either side of the object in focus.
  float focus = stage==0. ? anchor.z : (stage==1. ? 5.75 : (stage==2. ? 1.2 : 4.18));
  float blur = (1.-compact)*min(1.,abs(dist-focus)/max(dist,.1));
  float spread = 1.+.24*blur*blur+.32*loose;
  gl_PointSize=max(1.,radius*spread);
  float dof=1.-.62*smoothstep(9.,50.,dist);
  opacity=exposure*power*dof/(spread*spread)*(.57-compact*.14)*clamp(radius,.2,1.)*(1.-smoothstep(.02,1.,loose));
  if(halo>.5)opacity*=.068;
  // Compensate for projected density on landscape / short and narrow displays.
  if(compact>.5 && stage==0.)opacity*=.83;
}
