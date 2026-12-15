uniform vec2 resolution, center, eye;
uniform float flight;
uniform float radius, time, roll, tilt, age, fade, mode, spin, pixel;
attribute vec4 seed;
varying vec3 light;
varying float glint;
const float TAU=6.2831853;
mat2 rotate(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
void main(){
  float x=seed.x,y=seed.y,z=seed.z,w=seed.w;
  float level=fract(w*275.3);
  float phase=x*TAU;
  float size=1.;
  float intensity=.1;
  glint=0.;
  vec2 screen;
  vec3 color=mix(vec3(1.,.49,.14),vec3(1.,.9,.64),level);
  if(position.x<0.){
    // Stars occupy several depth planes beyond the orbiting matter.
    vec2 p=(seed.xy-.5)*1.18+(.025+.04*w)*eye;
    p+=.007*vec2(sin(time*.033+z*23.),cos(time*.035+z*7.));
    screen=p*resolution;
    float d=length(screen+resolution*.5-center)/radius;
    size=(.58+pow(w,8.)*1.85)*pixel;
    color=mix(vec3(.72,.81,1.),color,.48+z*.5);
    intensity=(.065+pow(w,5.)*.65)*(.76+.24*sin(time*1.1+x*55.));
    if(z>.991){size=(7.+w*16.)*pixel;glint=1.;intensity=.6+w*.65;}
    if(mode==2.||mode==0.||mode==6.)intensity*=smoothstep(1.,1.14,d);
    intensity*=1.-.85*smoothstep(.29,.61,length(p));
  }else{
    float r=.5+y*5.;
    float scatter=(z-.5)*2.;
    vec3 pos=vec3(0.);
    float h=sign(scatter)*pow(abs(scatter),3.);
    size=(.75+pow(w,6.)*1.8)*pixel;
    intensity=(.16+.8*w*w);
    if(mode==2.){
      r=.15+pow(y,1.28)*6.8;
      float a=phase-time*.28/(.7+r*.4)-spin;
      float k=sin(a)>0.?tilt:tilt*.53;
      vec2 disk=vec2(cos(a),sin(a)*k)*r;
      float l=max(.0001,length(disk));
      pos.xy=disk*(.5+.5*sqrt(1.+4./(l*l)));
      pos.z=r*sin(a);
      pos.y+=h*(.014+.06*r+pow(level,7.)*.32*r);
      intensity*=smoothstep(.995,1.03,length(pos.xy))*exp(-r*.29)*1.8;
      intensity*=.4+.6*pow(.5+.5*cos(11.*a+7.*r),2.);
    }else if(mode==0.){
      r=1.+pow(y,4.)*(.2+2.8*w);
      float a=phase+time*.14/r;
      pos.xy=vec2(cos(a),sin(a))*r;
      intensity*=1./(r*r);
    }else if(mode==1.){
      float a=phase+spin;
      float travel=mod(age*(.35+y*.72),6.);
      r=travel*(2.2+1.4*w)+.1;
      pos=vec3(cos(a)*sqrt(1.-scatter*scatter),sin(a)*sqrt(1.-scatter*scatter),scatter)*r;
      pos.xy*=5./max(1.,5.-pos.z);
      intensity*=.4+pow(.5+.5*sin(a*30.+scatter*4.),5.);
    }else if(mode==3.){
      r=.05+4.*pow(y,1.5);
      float a=floor(x*4.)*1.5707963+1.2-log(r+.3)*3.7+time*.12+spin+h*(1.3-.14*r)+(level-.5)*.42;
      pos=vec3(cos(a)*r,sin(a)*r*(.6+tilt)+.27*(fract(y*422.)-.5)*(.3+r*.33),sin(a)*r);
      color=mix(color,vec3(.39,.72,1.),smoothstep(.65,2.,r)*(.6+.4*z));
      intensity*=1.15-.18*r;
    }else if(mode==4.){
      float orbit=floor(7.*y);
      float a=phase*.96+time*(.42+.038*orbit)+orbit*3.44+spin;
      r=1.05+orbit*.35+.25*h;
      pos.xy=rotate(.65*sin(orbit*3.7))*vec2(cos(a),sin(a)*(.28+tilt)+h*.07)*r;
      intensity*=pow(x,3.)*1.4;
    }else if(mode==6.){
      float a=phase+time*(.06+.17*y)+spin;
      r=1.37+2.15*pow(y,.9)+.3*h;
      pos.xy=vec2(cos(a),sin(a)*(tilt+.088))*r;
      pos.y+=h*.13*level;
      intensity*=.34*smoothstep(.028,.05,abs(r-2.38));
      if(pos.y>0.&&length(pos.xy)<1.)intensity=0.;
      if(r>2.45)color=vec3(.51,.75,1.);
    }else if(mode==7.){
      float t=phase;
      float pulse=fract(time*1.13);
      float beat=1.+.085*exp(-260.*pow(abs(pulse-.28),2.))+.05*exp(-350.*pow(abs(pulse-.48),2.));
      float s=sin(t);
      vec2 shape=vec2(16.*s*s*s,13.*cos(t)-5.*cos(2.*t)-2.*cos(3.*t)-cos(4.*t)+2.);
      pos.xy=shape*.088*beat*(1.-.77*pow(y,4.)+.09*h);
      pos.z=sin(y*3.14159)*scatter*.74;
      float turn=.37*sin(.7*time)+spin;
      pos.x=pos.x*cos(turn)+pos.z*sin(turn);
      pos.xy+=vec2(sin(phase*13.+time),cos(phase*19.-time))*h*.22;
      color=mix(vec3(1.,.046,.16),vec3(1.,.59,.8),w);
      intensity*=.24+.75*pow(1.-y,4.);
    }else if(mode==8.){
      float depth=fract(y-time*.34);
      float a=phase+spin+depth*.55;
      r=(.29+level*.61)/max(.01,depth);
      pos.xy=vec2(cos(a),sin(a))*r;
      intensity*=.095+pow(1.-depth,4.);
      size*=1.+.45*r;
      color=mix(vec3(.27,.58,1.),vec3(.94,.46,1.),z);
    }else intensity=0.;
    pos.xy=rotate(roll)*pos.xy;
    pos.xy*=.05+.95*fade;
    screen=center-.5*resolution+pos.xy*radius;
    if(level>.998){glint=1.;size*=5.;intensity*=1.45;}
    intensity*=fade*(.81+.19*sin(time*2.+x*425.));
    intensity*=1.-.96*smoothstep(.29,.62,length(screen/resolution));
  }
  gl_Position=vec4(screen*2./resolution,0.,1.);
  gl_PointSize=max(1.,size);
  light=color*intensity*min(1.,size)*(1.-flight*.73);
}
