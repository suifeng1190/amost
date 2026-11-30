// One smooth deformation field is shared by membrane, core and rounded edges.
// Normals follow the deformation so highlights visibly flow with the surface.
export function makeLiquidMaterial(material,timeUniform){
  material.onBeforeCompile=shader=>{
    shader.uniforms.uLiquidTime=timeUniform;
    shader.vertexShader=`uniform float uLiquidTime;
vec3 liquidWarp(vec3 original){
  vec3 p=original;
  float t=uLiquidTime;
  float swell=.13*sin(p.x*1.8+t*.72)+.085*sin(p.y*2.2-t*.56)+.055*cos(p.z*2.6+t*.91);
  p*=1.0+swell;
  float twist=.26*sin(t*.48+original.y*1.45);
  p.xz=mat2(cos(twist),-sin(twist),sin(twist),cos(twist))*p.xz;
  p.x+=.10*sin(original.y*2.0+t*.7);
  p.y+=.10*sin(original.z*1.9-t*.6);
  p.z+=.075*sin(original.x*2.1+t*.5);
  return p;
}
vec3 liquidNormal(vec3 p,vec3 n){
  vec3 t=normalize(cross(n,abs(n.y)<.9?vec3(0,1,0):vec3(1,0,0)));
  vec3 b=cross(n,t);
  vec3 at=liquidWarp(p);
  return normalize(cross(liquidWarp(p+t*.012)-at,liquidWarp(p+b*.012)-at));
}
`+shader.vertexShader;
    shader.vertexShader=shader.vertexShader.replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\nobjectNormal=liquidNormal(position,objectNormal);');
    shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','vec3 transformed=liquidWarp(position);');
  };
  material.customProgramCacheKey=()=> 'tmy-viscous-liquid-v1';
  material.needsUpdate=true;
}
