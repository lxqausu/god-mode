uniform vec2 resolution, center, eye;
uniform float radius, time, roll, tilt, age, fade, mode, spin;
uniform sampler2D grain;
uniform float flight;

float noise(vec2 p){return textureLod(grain,p/512.,0.).r;}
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
  float inner=exp(-abs(d-.961)*240.)*.52+exp(-abs(d-.933)*94.)*.13;
  vec3 jet=vec3(.42,.62,1.)*pow(max(0.,sin(a)),6.)*exp(-edge*3.)*core;
  return gold(rim+(disk+haze+flare)*core+exp(-edge*16.)*.12+inner)+jet;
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
  return gold(5.*exp(-d*4.)+(.6*dust+.22)*exp(-.85*d))+vec3(.14,.44,1.)*dust*smoothstep(.4,2.,d)*exp(-.48*d);
}
// Inclined ring plane. Trace the sunlight back from the cloud deck to
// cast the gaps in the rings onto the surface, and the planet onto the rings.
float bands(float r){
  float c=noise(vec2(87.*r,2.7));
  float b=noise(vec2(19.*r,14.));
  float density=(.2+.9*c)*(.4+1.3*b);
  density*=smoothstep(1.28,1.63,r)*(1.-smoothstep(2.65,3.35,r));
  density*=.14+.86*smoothstep(.032,.043,abs(r-2.38));
  density*=.38+.62*smoothstep(.004,.014,abs(r-1.93));
  return density+.20*exp(-abs(r-3.42)*100.)+.25*exp(-abs(r-1.38)*50.);
}
vec3 planet(vec2 p,vec3 bg){
  float d=length(p), k=tilt+.088;
  vec3 N=vec3(0.,sqrt(1.-k*k),k);
  vec3 L=normalize(vec3(.88,.46,.19));
  vec3 n=vec3(p,sqrt(max(0.,1.-d*d)));
  float mu=dot(n,L);
  float lat=dot(n,N);
  float r=length(vec2(p.x,p.y/k));
  float sun=max(0.,dot(normalize(p+.00001),L.xy));
  vec3 col=bg+(.06+pow(sun,5.))*vec3(.95,.53,.18)*exp(-abs(d-1.)*5.);
  if(d<1.){
    float lon=atan(n.x,dot(n,vec3(0.,-k,N.y)))+.055*time+spin;
    vec2 uv=vec2(lon*3.,lat*13.);
    float swirl=fbm(uv*1.7+fbm(uv+time*.035));
    float y=lat+.032*swirl+.006*sin(7.*lon+swirl*4.);
    float f=fbm(vec2(lon*.67,y*22.));
    float stripe=noise(vec2(y*120.,4.));
    float flow=clamp(.27*f+.27*stripe+.45*swirl+.16*cos(y*26.),0.,1.);
    vec3 gas=mix(vec3(.15,.21,.33),vec3(.97,.52,.21),smoothstep(.08,.6,flow));
    gas=mix(gas,vec3(1.,.925,.73),smoothstep(.45,.78,flow));
    float shadow=bands(length(n-L*lat/dot(N,L)))*step(lat,0.);
    col=gas*(.055+1.33*pow(max(0.,mu),.69)*(1.-.78*min(1.,shadow)));
    col+=vec3(.12,.25,.48)*(.19+.6*pow(d,5.))*(1.-sun);
    col+=vec3(1.,.71,.36)*pow(d,12.)*sun;
  }
  col+=(vec3(.15,.36,.62)+vec3(1.,.66,.2)*sun)*exp(-abs(d-1.)*100.);
  if((p.y<0.||d>=1.)&&r<3.6){
    vec3 point=vec3(p,-p.y*N.y/k);
    float shade=smoothstep(.91,1.08,length(point-L*max(0.,dot(-point,L))));
    float density=bands(r);
    float glint=.62+pow(max(0.,p.x/r),6.)*1.1;
    vec3 tint=mix(vec3(1.,.68,.39),vec3(.6,.76,1.),smoothstep(2.34,2.8,r));
    col=mix(col,tint*glint*(.13+.94*shade),min(.96,density));
    col+=tint*shade*.17*density;
  }
  vec2 q=p-vec2(.89,.461);
  col+=vec3(1.,.65,.26)*(.16*exp(-length(q)*2.)+1.2*exp(-length(q)*19.)+.36*exp(-abs(q.y+.24*q.x)*90.-abs(q.x)*1.4));
  return col;
}
vec3 moon(vec3 col,vec2 p,float scale){
  vec2 v=p/scale;
  float d=length(v);
  if(d>1.14)return col;
  vec3 n=vec3(v,sqrt(max(0.,1.-d*d)));
  float l=max(0.,dot(n,normalize(vec3(.87,.45,-.34))));
  vec3 rock=vec3(.024,.032,.062)+vec3(1.,.74,.42)*sqrt(l)*(.4+fbm(v*9.));
  return mix(rock,col,smoothstep(.98,1.02,d))+vec3(.67,.69,.76)*l*exp(-38.*abs(d-1.));
}
void main(){
  vec2 uv=gl_FragCoord.xy/resolution-.5;
  vec2 p=(gl_FragCoord.xy-center)/radius;
  p=mat2(cos(roll),-sin(roll),sin(roll),cos(roll))*p;
  float d=length(p);
  vec2 sky=(uv*resolution)/resolution.y-eye*.045;
  vec2 cloud=mat2(1.,-.39,.43,1.)*sky;
  float warp=fbm(cloud*4.+time*.002);
  float haze=fbm(cloud*vec2(6.,15.)+warp*3.);
  float mist=pow(haze*1.58,4.)*exp(-abs(cloud.y+.29*warp-.15)*7.);
  vec3 fog=mix(vec3(.1,.32,.65),vec3(.66,.25,.12),smoothstep(-.38,.46,sky.x+warp*.47-.24));
  vec3 bg=vec3(.006,.01,.024)+vec3(.043,.075,.16)*pow(haze,2.)+fog*mist*.55;
  if(mode==5.)bg*=.18;
  vec3 light=vec3(0.);
  if(mode==2.){
    light=hole(p,d);
    bg*=smoothstep(.96,1.02,d);
  }else if(mode==0.) light=star(p,d);
  else if(mode==3.) light=galaxy(p);
  else if(mode==1.){
    float shock=age*3.;
    light=gold(3.*exp(-abs(d-shock)*12.-age*1.3)+exp(-d*2.)*(2.+50.*exp(-age*3.))+.22*exp(-d*.48));
    float ray=fbm(vec2(atan(p.y,p.x)*22.,log(1.+d)-time*.28));
    light+=vec3(1.,.64,.26)*pow(ray,5.)*exp(-d*.6)*6.;
  }else if(mode==4.) light=gold(.13*exp(-d*.85));
  else if(mode==6.){
    vec3 world=planet(p,bg);
    world=moon(world,p-vec2(-2.23,1.21+.13*sin(time*.14)),.146);
    world=moon(world,p-vec2(2.5,-1.38+.12*cos(time*.2)),.076);
    light=world-bg;
  }else if(mode==7.){
    light=vec3(.5,.04,.18)*exp(-d*d*.72);
  }else if(mode==8.){
    float a=atan(p.y,p.x);
    float u=log(d+.02);
    float shaft=noise(vec2(a*92.+spin,u*1.5-time*3.));
    float mist=fbm(vec2(a*8.+u*2.-time*.3,u*4.-time*3.));
    light=mix(vec3(.12,.64,1.),vec3(.64,.22,1.),.5+.5*sin(a*3.+u*2.))*
      (.1+pow(shaft,8.)*.8+pow(mist,4.)*4.)*smoothstep(.02,.7,d);
    light+=vec3(.57,.8,1.)*exp(-d*3.)*1.6;
  }
  float vignette=1.-.72*smoothstep(.29,.7,length(uv));
  vec3 col=(bg+light*fade)*mix(vignette,1.,.25);
  col*=1.-flight*.62;
  col+=(noise(gl_FragCoord.xy)-.5)*.015;
  gl_FragColor=vec4(col,1.);
}
