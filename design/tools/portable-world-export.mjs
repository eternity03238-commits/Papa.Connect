// Portable export helper for this collection's restricted SVG vocabulary.
// Normal production re-export uses scripts/render-world-assets.mjs (sharp).
// This helper has no runtime dependencies and is NOT shipped to the app.
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
const I=[1,0,0,1,0,0];
const mul=(a,b)=>[a[0]*b[0]+a[2]*b[1],a[1]*b[0]+a[3]*b[1],a[0]*b[2]+a[2]*b[3],a[1]*b[2]+a[3]*b[3],a[0]*b[4]+a[2]*b[5]+a[4],a[1]*b[4]+a[3]*b[5]+a[5]];
const point=(m,x,y)=>[m[0]*x+m[2]*y+m[4],m[1]*x+m[3]*y+m[5]];
const matrix=s=>{let m=I;for(const t of (s||"").matchAll(/(translate|scale|rotate)\(([^)]*)\)/g)){const v=t[2].trim().split(/[ ,]+/).map(Number);let n=I;if(t[1]==="translate")n=[1,0,0,1,v[0],v[1]||0];if(t[1]==="scale")n=[v[0],0,0,v[1]??v[0],0,0];if(t[1]==="rotate"){let a=v[0]*Math.PI/180,c=Math.cos(a),q=Math.sin(a),x=v[1]||0,y=v[2]||0;n=[c,q,-q,c,x-c*x+q*y,y-q*x-c*y]}m=mul(m,n)}return m};
function paths(d,m){let t=d.match(/[A-Za-z]|[-+]?(?:\d*\.\d+|\d+\.?)/g)||[],i=0,cmd="",x=0,y=0,sx=0,sy=0,lastQ=null,parts=[],p=null;
 const add=(a,b)=>{p.push(point(m,a,b));x=a;y=b};
 const q=(cx,cy,ex,ey)=>{let bx=x,by=y,n=clamp(Math.ceil((Math.hypot(cx-bx,cy-by)+Math.hypot(ex-cx,ey-cy))*Math.hypot(m[0],m[1])/8),8,260);for(let k=1;k<=n;k++){let z=k/n,j=1-z;p.push(point(m,j*j*bx+2*j*z*cx+z*z*ex,j*j*by+2*j*z*cy+z*z*ey))}x=ex;y=ey;lastQ=[cx,cy]};
 while(i<t.length){if(/^[A-Za-z]$/.test(t[i])){cmd=t[i++];if(cmd==="Z"){if(p&&p.length){p.push(point(m,sx,sy));x=sx;y=sy;p.closed=true}lastQ=null;cmd="";continue}}if(!cmd)throw Error("path command missing");
 if(cmd==="M"){x=+t[i++];y=+t[i++];sx=x;sy=y;p=[point(m,x,y)];parts.push(p);cmd="L";lastQ=null}
 else if(cmd==="L"){add(+t[i++],+t[i++]);lastQ=null}
 else if(cmd==="H"){add(+t[i++],y);lastQ=null}
 else if(cmd==="V"){add(x,+t[i++]);lastQ=null}
 else if(cmd==="Q"){let cx=+t[i++],cy=+t[i++],ex=+t[i++],ey=+t[i++];q(cx,cy,ex,ey)}
 else if(cmd==="T"){let ex=+t[i++],ey=+t[i++],cx=lastQ?2*x-lastQ[0]:x,cy=lastQ?2*y-lastQ[1]:y;q(cx,cy,ex,ey)}
 else throw Error("Unsupported world SVG path command: "+cmd);
 }return parts}
export function rasterWorld(svg,width,height,samples=2){
 const w=width*samples,h=height*samples,pix=new Uint32Array(w*h),s=w/1600;
 const color=x=>x&&x!=="none"?parseInt(x.slice(1),16):null;
 const span=(y,a,b,c)=>{if(y<0||y>=h||c===null)return;let x0=clamp(Math.ceil(a-.5),0,w),x1=clamp(Math.ceil(b-.5),0,w);if(x1>x0)pix.fill(c,y*w+x0,y*w+x1)};
 function polygon(p,c){if(c===null||p.length<3)return;let min=Infinity,max=-Infinity;for(const v of p){min=Math.min(min,v[1]);max=Math.max(max,v[1])}for(let y=clamp(Math.ceil(min-.5),0,h);y<clamp(Math.ceil(max-.5),0,h);y++){let yy=y+.5,xs=[];for(let i=0;i<p.length;i++){let a=p[i],b=p[(i+1)%p.length];if((a[1]<=yy&&b[1]>yy)||(b[1]<=yy&&a[1]>yy))xs.push(a[0]+(yy-a[1])*(b[0]-a[0])/(b[1]-a[1]))}xs.sort((a,b)=>a-b);for(let j=0;j+1<xs.length;j+=2)span(y,xs[j],xs[j+1],c)}}
 function disk(cx,cy,r,c,inner=0){if(c===null||r<=0)return;for(let y=clamp(Math.ceil(cy-r-.5),0,h);y<clamp(Math.ceil(cy+r-.5),0,h);y++){let dy=y+.5-cy,outer=Math.sqrt(Math.max(0,r*r-dy*dy));if(inner>0&&Math.abs(dy)<inner){let q=Math.sqrt(inner*inner-dy*dy);span(y,cx-outer,cx-q,c);span(y,cx+q,cx+outer,c)}else span(y,cx-outer,cx+outer,c)}}
 function stroke(p,c,r){if(c===null||r<=0)return;for(let i=1;i<p.length;i++){let [ax,ay]=p[i-1],[bx,by]=p[i],dx=bx-ax,dy=by-ay,l=Math.hypot(dx,dy);if(l>0){let nx=-dy*r/l,ny=dx*r/l;polygon([[ax+nx,ay+ny],[bx+nx,by+ny],[bx-nx,by-ny],[ax-nx,ay-ny]],c)}disk(ax,ay,r,c)}if(p.length)disk(p[p.length-1][0],p[p.length-1][1],r,c)}
 let stack=[[s,0,0,s,0,0]];
 for(const match of svg.matchAll(/<\/?(?:svg|g|rect|circle|path)\b[^>]*>/g)){let tag=match[0],type=tag.match(/^<\/?(\w+)/)[1];if(type==="svg")continue;if(tag.startsWith("</")){if(type==="g")stack.pop();continue}let a={};for(const v of tag.matchAll(/([\w-]+)="([^"]*)"/g))a[v[1]]=v[2];let m=mul(stack[stack.length-1],matrix(a.transform));if(type==="g"){stack.push(m);continue}let fill=color(a.fill),st=color(a.stroke),scale=Math.hypot(m[0],m[1]),r=(+a["stroke-width"]||1)*scale/2;
 if(type==="rect"){let x=+a.x||0,y=+a.y||0,ww=+a.width,hh=+a.height;polygon([point(m,x,y),point(m,x+ww,y),point(m,x+ww,y+hh),point(m,x,y+hh)],fill)}
 else if(type==="circle"){let [x,y]=point(m,+a.cx,+a.cy),rr=+a.r*scale;disk(x,y,rr,fill);if(st!==null)disk(x,y,rr+r,st,Math.max(0,rr-r))}
 else if(type==="path"){let pp=paths(a.d,m);for(const p of pp)polygon(p,fill);for(const p of pp)stroke(p,st,r)}
 }
 if(stack.length!==1)throw Error("Unbalanced SVG groups");
 if(samples===1)return pix;
 let out=new Uint32Array(width*height),n=samples*samples;for(let y=0;y<height;y++)for(let x=0;x<width;x++){let r=0,g=0,b=0;for(let dy=0;dy<samples;dy++)for(let dx=0;dx<samples;dx++){let c=pix[(y*samples+dy)*w+x*samples+dx];r+=(c>>>16)&255;g+=(c>>>8)&255;b+=c&255}out[y*width+x]=(Math.round(r/n)<<16)|(Math.round(g/n)<<8)|Math.round(b/n)}return out;
}
function lengths(freq){let nodes=[];for(let i=0;i<freq.length;i++)if(freq[i]>0)nodes.push({f:freq[i],i});if(!nodes.length)nodes.push({f:1,i:0});let L=new Uint8Array(freq.length);if(nodes.length===1){L[nodes[0].i]=1;return L}let leaves=nodes.slice();while(nodes.length>1){nodes.sort((a,b)=>a.f-b.f);let a=nodes.shift(),b=nodes.shift();nodes.push({f:a.f+b.f,a,b})}function walk(n,d){if(n.i!==undefined)L[n.i]=d;else{walk(n.a,d+1);walk(n.b,d+1)}}walk(nodes[0],0);if(Math.max(...L)>15){L.fill(0);let k=Math.ceil(Math.log2(leaves.length)),short=(1<<k)-leaves.length;leaves.sort((a,b)=>b.f-a.f);leaves.forEach((v,i)=>L[v.i]=i<short?k-1:k)}return L}
function canonical(L){let n=Array(16).fill(0),next=Array(16).fill(0),out=Array(L.length).fill(null),active=0;for(let l of L)if(l){n[l]++;active++}let code=0;for(let i=1;i<=15;i++){code=(code+n[i-1])<<1;next[i]=code}for(let i=0;i<L.length;i++)if(L[i])out[i]=[next[L[i]]++,active===1?0:L[i]];return out}
function prefix(x){if(x<=4)return[x-1,0,0];for(let p=4;p<40;p++){let k=(p-2)>>1,base=((2+(p&1))<<k)+1;if(x>=base&&x<base+2**k)return[p,x-base,k]}throw Error("prefix")}
export function encodeWebp(pix,w,h){
 let out=[],cur=0,n=0;function put(x,k){for(let i=0;i<k;i++){cur|=((x>>i)&1)<<n;if(++n===8){out.push(cur);cur=0;n=0}}}function msb(x,k){for(let i=k-1;i>=0;i--)put(x>>i,1)}
 const freq=[new Uint32Array(280),new Uint32Array(256),new Uint32Array(256),new Uint32Array(256),new Uint32Array(40)],tokens=[];freq[3][255]=1;
 for(let i=0;i<pix.length;){let len=0,distance=0;for(let d of [1,w]){if(i<d)continue;let j=0;while(j<4096&&i+j<pix.length&&pix[i+j]===pix[i+j-d])j++;if(j>len){len=j;distance=d}}if(len>=3){let [p,e,k]=prefix(len),d=distance===w?0:1;freq[0][256+p]++;freq[4][d]++;tokens.push([256+p,e,k,d]);i+=len}else{let c=pix[i++],r=(c>>>16)&255,g=(c>>>8)&255,b=c&255;freq[0][g]++;freq[1][r]++;freq[2][b]++;tokens.push([g,r,b])}}
 function tree(f){let L=lengths(f),active=[];for(let i=0;i<L.length;i++)if(L[i])active.push(i);let codes=canonical(L);
 if(active.length<=2&&active.every(x=>x<=255)){put(1,1);put(active.length-1,1);let x=active[0];put(x>1?1:0,1);put(x,x>1?8:1);if(active.length===2)put(active[1],8)}
 else{let order=[17,18,0,1,2,3,4,5,16,6,7,8,9,10,11,12,13,14,15],clFreq=new Uint32Array(19);for(let l of L)clFreq[l]++;let cl=lengths(clFreq);if(Math.max(...cl)>7)throw Error("code-length depth");let cc=canonical(cl),last=4;for(let i=0;i<19;i++)if(cl[order[i]])last=Math.max(last,i+1);put(0,1);put(last-4,4);for(let i=0;i<last;i++)put(cl[order[i]],3);put(0,1);for(let l of L)msb(...cc[l])}
 return x=>{if(!codes[x])throw Error("Missing code "+x);msb(...codes[x])}}
 put(w-1,14);put(h-1,14);put(0,1);put(0,3);put(0,1);put(0,1);put(0,1);
 let [g,r,b,a,d]=freq.map(tree);for(let t of tokens){g(t[0]);if(t[0]<256){r(t[1]);b(t[2]);a(255)}else{put(t[1],t[2]);d(t[3])}}
 if(n)out.push(cur);let data=[47,...out],le=x=>[x&255,x>>>8&255,x>>>16&255,x>>>24&255],ascii=s=>[...s].map(c=>c.charCodeAt(0)),pad=data.length%2;return Uint8Array.from([...ascii("RIFF"),...le(12+data.length+pad),...ascii("WEBPVP8L"),...le(data.length),...data,...(pad?[0]:[])]);
}
export function base64(a){let s="",abc="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";for(let i=0;i<a.length;i+=3){let x=(a[i]<<16)|((a[i+1]||0)<<8)|(a[i+2]||0);s+=abc[(x>>18)&63]+abc[(x>>12)&63]+(i+1<a.length?abc[(x>>6)&63]:"=")+(i+2<a.length?abc[x&63]:"=")}return s}
