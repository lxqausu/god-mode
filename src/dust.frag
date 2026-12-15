varying vec3 light;
varying float glint;
void main(){
  vec2 p=abs(gl_PointCoord*2.-1.);
  float d=dot(p,p);
  float s=exp(-d*3.8);
  if(glint>.5)s=exp(-d*15.)*.44+exp(-d*100.)+exp(-min(p.x,p.y)*42.)*exp(-d*3.)*.67;
  gl_FragColor=vec4(light*s,1.);
}
