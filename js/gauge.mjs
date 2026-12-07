import {vehicle as v} from './config.mjs';
export function gauge(container,label){
  const point=(angle,r)=>{
    const rad=angle*Math.PI/180;
    return [100+Math.sin(rad)*r,96-Math.cos(rad)*r];
  };
  let ticks='';
  for(let p=0;p<=v.scale;p+=5){
    const a=-130+260*p/v.scale,major=p%25===0;
    const [x,y]=point(a,78),[u,w]=point(a,major?66:72),[tx,ty]=point(a,55);
    ticks+='<line x1="'+x+'" y1="'+y+'" x2="'+u+'" y2="'+w+'" stroke="'+(p<=v.warning?'#e1ab71':'#abc5c2')+'" stroke-width="'+(major?2.5:1)+'"/>';
    if(major)ticks+='<text x="'+tx+'" y="'+(ty+3)+'" font-size="10">'+p+'</text>';
  }
  container.innerHTML='<svg viewBox="0 0 200 184" aria-label="'+label+' air gauge"><g text-anchor="middle" font-family="Arial" fill="#e6eee8"><circle cx="100" cy="96" r="88" fill="#122a30" stroke="#577071" stroke-width="3"/>'+ticks+'<text x="100" y="68" font-size="9" fill="#afc8c0">PSI</text><g class="needle"><path d="M96 98 L100 26 L104 98Z" fill="#ffbd70"/><circle cx="100" cy="96" r="6" fill="#d1d9ce"/></g><text class="reading" x="100" y="136" font-family="monospace" font-weight="bold" font-size="26"/><text x="100" y="155" font-size="10" letter-spacing="2">'+label.toUpperCase()+'</text></g></svg>';
  const needle=container.querySelector('.needle'),reading=container.querySelector('.reading');
  return psi=>{needle.setAttribute('transform','rotate('+(-130+260*psi/v.scale)+' 100 96)');reading.textContent=psi.toFixed(1)};
}
