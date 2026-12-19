// Derive night colors from each original category hue; daylight cards use champagne surfaces.
export function resourcePalette(hex,dark=false){
  const rgb=hex.replace('#','').match(/../g).map(v=>parseInt(v,16)/255),max=Math.max(...rgb),min=Math.min(...rgb),delta=max-min,l=(max+min)/2;
  let h=0,s=delta?delta/(1-Math.abs(2*l-1)):0;
  if(delta){h=max===rgb[0]?((rgb[1]-rgb[2])/delta)%6:max===rgb[1]?(rgb[2]-rgb[0])/delta+2:(rgb[0]-rgb[1])/delta+4;h=(h*60+360)%360;}
  const shade=(light,factor=.5)=>`hsl(${h.toFixed(2)} ${(s*factor*100).toFixed(2)}% ${light}%)`;
  return dark?{surface:shade(18),top:shade(21),deep:shade(15),mark:shade(27,.55),line:shade(49,.4),ink:shade(74,.25)}:{surface:'#fff5d9',top:'#fffefa',deep:'#ebc964',mark:'#f5da85',line:'#b58a1d',ink:'#382b0a'};
}
