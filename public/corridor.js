// A single perspective ray per pixel. The ceiling, floor and gallery walls
// intersect analytically so the camera can cross the threshold without clipping.
(() => {
  const scenes = new WeakMap();
  const vertex = `#version 300 es
  void main(){
    vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);
    gl_Position=vec4(p,0.,1.);
  }`;
  const fragment = `#version 300 es
  precision highp float;
  uniform vec2 size,mouse;
  uniform float progress;
  out vec4 pixel;
  float hash(vec2 p){
    vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
    q+=dot(q,q.yzx+33.33);
    return fract((q.x+q.y)*q.z);
  }
  float noise(vec2 p){
    vec2 i=floor(p),u=fract(p);
    u=u*u*(3.-2.*u);
    return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),
               mix(hash(i+vec2(0,1)),hash(i+1.),u.x),u.y);
  }
  float band(float a,float w,float blur){
    return 1.-smoothstep(w,w+blur,abs(a));
  }
  float seam(float a,float period,float w){
    return band(mod(a+.5*period,period)-.5*period,w,max(.002,fwidth(a)));
  }
  float concrete(vec2 uv,bool wall){
    vec2 grid=vec2(2.6,1.3);
    vec2 id=floor(uv/grid);
    vec2 q=mod(uv,grid);
    float n=.045*(noise(uv*1.4)-.5)+.048*(noise(uv*4.)-.5)
      +.038*(noise(uv*21.)-.5)+.08*(noise(uv*118.)-.5)
      +.031*(noise(uv*vec2(96.,1.8))-.5)+.044*(hash(id)-.5);
    float aa=length(fwidth(uv));
    n-=max(seam(uv.x,2.6,.003),seam(uv.y,1.3,.002))*.085/(1.+45.*aa);
    if(wall){
      float hole=length(abs(q-grid*.5)-vec2(1.03,.395));
      n-=.26*band(hole,.018,.003+aa)/(1.+24.*aa);
      n+=.105*band(hole-.024,.002,.004+aa)/(1.+30.*aa);
    }
    return n;
  }
  void main(){
    vec2 st=(gl_FragCoord.xy-.5*size)/size.y;
    float p=progress;
    float hall=smoothstep(.33,.72,p);
    float fade=1.-smoothstep(.66,.95,p);
    float width=2.35+hall*7.;
    float height=5.2+hall*3.9;
    float portrait=1.-smoothstep(.55,1.05,size.x/size.y);
    float focal=mix(.98,.56,portrait);
    st.y+=.115*portrait*(1.-smoothstep(0.,.42,p));
    float distanceLeft=32.*pow(max(0.,1.-p),1.22)+.035;
    vec3 eye=vec3(.26*mouse.x*fade,1.63-.14*mouse.y*fade,32.-distanceLeft);
    vec3 ray=vec3(st/focal,1.);
    ray.xy+=vec2(-.019*mouse.x,.012*mouse.y)*fade;
    float tx=(width-sign(ray.x)*eye.x)/max(.00001,abs(ray.x));
    float ty=(ray.y>0.?height-eye.y:eye.y)/max(.00001,abs(ray.y));
    float t=min(distanceLeft,min(tx,ty));
    vec3 hit=eye+ray*t;
    bool end=t==distanceLeft;
    bool side=!end && tx<ty;
    bool ground=!end && !side && ray.y<0.;
    float edge=width-abs(hit.x);
    float farWall=32.-hit.z;
    float aperture=max(abs(hit.x)-1.16,abs(hit.y-1.66)-1.66);
    vec2 uv=side?hit.zy:(end?hit.xy+vec2(1.3,0.):hit.zx);
    float grain=concrete(uv,side||end);
    // Project each roof opening along the same oblique sun direction.
    float rise=height-hit.y;
    float sx=hit.x-.54*rise;
    float sz=hit.z-.74*rise;
    float phase=mod(sz+2.6,5.2)-2.6;
    float shadow=.008+.018*rise;
    float stripe=band(phase,.50,shadow)*band(sx,width-.24,shadow);
    float light=.32+.12*hit.y/height;
    float sun=0.;
    if(side){
      light+=hit.x<0.?-.105:.035;
      light+=.16*exp(-abs(phase)*1.6)*exp(-rise*.5);
      light*=.56+.44*smoothstep(0.,.45,min(hit.y,rise));
      light-=.12*band(hit.y-.065,.062,.006);
      sun=stripe*.51;
    }else if(ground){
      light=.365+.10*exp(-abs(hit.x)*.8);
      light*=.54+.46*smoothstep(0.,.72,edge);
      sun=stripe*.58;
      // Soft mirrored skylights on honed concrete.
      float mirrored=eye.z+t*(height+eye.y)/eye.y;
      float reflection=band(mod(mirrored+2.6,5.2)-2.6,.34,.98);
      light+=.13*reflection*band(hit.x*(height+eye.y)/eye.y,width-.3,1.1);
      light+=.40*exp(-abs(hit.x)*1.6-farWall*.21);
      grain*=.68;
    }else if(end){
      light=.385+.25*exp(-max(aperture,0.)*1.8);
      light*=.6+.4*smoothstep(0.,.55,min(edge,min(hit.y,rise)));
      sun=.44*stripe;
    }else{
      light=.22+.17*exp(-abs(phase)*1.7);
      light-=.11*band(phase,.65,.015);
      // Keep the near ceiling quiet behind portrait typography.
      float opening = smoothstep(.51,.60,1.-gl_FragCoord.y/size.y);
      sun=stripe*1.18*mix(1.,opening,portrait*(1.-smoothstep(0.,.22,p)));
    }
    if(!end) light*=.68+.32*smoothstep(0.,.55,farWall);
    vec3 col=vec3(.94,.91,.85)*(light+grain)+vec3(1.,.936,.80)*sun;
    float mist=1.-exp(-t*.024);
    col=mix(col,vec3(.91,.86,.77),mist);
    col+=vec3(1.,.91,.76)*.15*exp(-length(st)*6.);
    for(int i=0;i<1;i++){
      float layer=float(i)+1.;
      vec2 dust=st*16./(layer+p*.7)+vec2(p*.35,p*-.85)*layer+mouse*.15;
      vec2 cell=floor(dust);
      vec2 loc=fract(dust)-.2-.6*vec2(hash(cell),hash(cell+9.));
      col+=.32*step(.78,hash(cell+3.))*band(length(loc),.002,.017)*(1.-p);
    }
    col*=1.-.21*dot(st,st);
    col+=(hash(gl_FragCoord.xy)-.5)*.035;
    float alpha=end?smoothstep(0.,max(.001,t/size.y),aperture):1.;
    pixel=vec4(col,alpha);
  }`;
  function setup(canvas) {
    const gl=canvas.getContext("webgl2",{alpha:true,antialias:false,premultipliedAlpha:false,depth:false});
    if (!gl) return null;
    const program=gl.createProgram();
    for(const [type,src] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]) {
      const shader=gl.createShader(type);
      gl.shaderSource(shader,src);
      gl.compileShader(shader);
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program,shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    const uniform=name=>gl.getUniformLocation(program,name);
    return {gl,size:uniform("size"),mouse:uniform("mouse"),progress:uniform("progress")};
  }
  window.drawCorridor=(canvas,p,x,y)=>{
    if(!scenes.has(canvas)) scenes.set(canvas,setup(canvas));
    const scene=scenes.get(canvas);
    if(!scene) return false;
    const {gl,size,mouse,progress}=scene;
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h) return true;
    const budget = w < 760 || h < 500 ? 560000 : 1250000;
    const scale=Math.min(devicePixelRatio,1.5,Math.sqrt(budget/(w*h)));
    if(canvas.width!==Math.round(w*scale)||canvas.height!==Math.round(h*scale)){
      canvas.width=Math.round(w*scale);
      canvas.height=Math.round(h*scale);
      gl.viewport(0,0,canvas.width,canvas.height);
    }
    gl.uniform2f(size,canvas.width,canvas.height);
    gl.uniform2f(mouse,x,y);
    gl.uniform1f(progress,p);
    gl.drawArrays(gl.TRIANGLES,0,3);
    return true;
  };
})();
