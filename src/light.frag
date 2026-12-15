uniform vec2 resolution, center, eye;
uniform float radius, time, roll, tilt, age, fade, mode, spin;
uniform sampler2D grain;

float noise(vec2 p){return texture2D(grain,p/512.).r;}
float fbm(vec2 p){
  float v=0., a=.52;
  for(int i=0;i<5;i++){
    v+=a*noise(p);
    p=mat2(1.68,1.18,-1.18,1.68)*p+37.6;
    a*=.49;
  }
  return v;
}
vec3 gold(float x){
  return 1.-exp(-vec3(1.,.51,.175)*max(x,0.));
}
float sq(float x){return x*x;}

// Inverse radial lens. The point shader projects the disk through its inverse.
vec3 hole(vec2 p,float d){
  float a=atan(p.y,p.x);
  float side=p.y>0.?tilt:tilt*.53;
  vec2 plane=vec2(p.x,p.y/side)*(1.-1./sq(max(d,1.)));
  float r=length(plane);
  float t=atan(plane.y,plane.x+.0001);
  float u=cos(a);
  float drift=t+time*.28/(.7+r*.4)+spin;
  float textureR=r+.055*sin(3.*drift+r*2.)+.019*sin(7.*drift+r*4.);
  vec2 q=vec2(textureR*13.,drift*1.45);
  float f=fbm(q+vec2(.3*noise(q*.5),0.));
  float streak=noise(vec2(textureR*109.,drift*2.));
  float lanes=.08+3.1*pow(f,2.6)+.8*pow(streak,4.);
  float beam=1.45-.68*u+.42*sin(a+.3);
  float rad=max(0.,r-.9);
  float surface=smoothstep(.12,.91,r)*exp(-.88*rad);
  float rings=exp(-130.*sq(r-.99))+.65*exp(-400.*sq(r-1.28))+.14*exp(-50.*sq(r-2.));
  float disk=(surface*lanes*3.5+rings)*beam;
  float edge=abs(d-1.);
  float rim=(.82+.32*sin(a*2.+2.)+.09*sin(9.*a))*(.23*exp(-edge*10.)+1.4*exp(-edge*66.)+5.*exp(-edge*310.));
  float fog=exp(-abs(p.y)*2.4-.3*d)*1.4+exp(-abs(d-1.1)*2.)*.29;
  float clouds=fbm(p*vec2(2.,5.)+f*.72+time*.02);
  float haze=(.3+2.*sq(clouds))*fog*(.85-.28*u);
  float core=smoothstep(.982,1.015,d);
  float flare=exp(-abs(p.y)*32.)*exp(-abs(p.x)*.37)*1.3;
  return gold(rim+(disk+haze+flare)*core+exp(-edge*16.)*.12);
}

vec3 star(vec2 p,float d){
  float a=atan(p.y,p.x);
  vec2 surface=vec2(atan(p.x,sqrt(max(.0,1.-d*d)))+time*.09+spin,p.y);
  float g=fbm(surface*4.+fbm(surface*8.-time*.12));
  float plasma=fbm(vec2(a*10.,d*4.-time*.75)+fbm(p*6.+time*.24)*2.);
  float edge=abs(d-1.);
  float lava=1.4+8.*pow(g,2.)+1.1*fbm(surface*70.)+.8*plasma;
  float corona=exp(-edge*6.)*pow(plasma*1.95,4.)*1.9;
  return gold(mix(lava,corona,smoothstep(.985,1.01,d))+exp(-edge*40.)*8.+1.05*exp(-edge*1.6)+.38*exp(-edge*.6));
}

vec3 galaxy(vec2 p){
  p.y/=clamp(.6+tilt,.31,.98);
  float d=length(p);
  float a=atan(p.y,p.x)+log(d+.3)*3.7-time*.12-spin;
  vec2 v=d*vec2(sin(a),cos(a));
  float g=fbm(v*3.+fbm(p*4.));
  float arms=pow(.5+.5*cos(a*4.+g*3.),3.);
  float dust=pow(g*1.9,4.)*(.24+.7*arms);
  return gold(5.*exp(-d*4.)+(dust+.22)*exp(-.85*d));
}
void main(){
  vec2 uv=gl_FragCoord.xy/resolution-.5;
  vec2 p=(gl_FragCoord.xy-center)/radius;
  p=mat2(cos(roll),-sin(roll),sin(roll),cos(roll))*p;
  float d=length(p);
  vec2 sky=(uv*resolution)/resolution.y-eye*.045;
  float haze=fbm(sky*4.+fbm(sky*5.+11.));
  vec3 bg=vec3(.009,.013,.022)+vec3(.065,.077,.105)*pow(haze,3.);
  bg+=vec3(.24,.134,.068)*pow(haze,3.)*exp(-1.7*abs(p.y));
  vec3 light=vec3(0.);
  if(mode==2.){
    light=hole(p,d);
    bg*=smoothstep(.96,1.02,d);
  }else if(mode==0.) light=star(p,d);
  else if(mode==3.) light=galaxy(p);
  else if(mode==1.){
    float shock=age*3.;
    light=gold(3.*exp(-abs(d-shock)*12.-age*1.3)+exp(-d*2.)*(2.+50.*exp(-age*3.))+.22*exp(-d*.48));
  }else if(mode==4.) light=gold(.13*exp(-d*.85));
  float vignette=1.-.72*smoothstep(.29,.7,length(uv));
  vec3 col=bg+light*fade*vignette;
  col+=(noise(gl_FragCoord.xy)-.5)*.015;
  gl_FragColor=vec4(col,1.);
}
