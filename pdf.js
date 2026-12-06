/* Local PDF generator. Canvas-rendered pages preserve Unicode and signatures
   without external fonts or dependencies. PDF 1.4 with JPEG page images. */
function releasePDF(record) {
  return releasesPDF([record]);
}

async function releasesPDF(records) {
  if (!records.length) throw new Error('No saved forms to export.');
  const images = [];
  for (const record of records) {
    const pages = await renderReleasePages(record);
    for (const canvas of pages) {
      const encoded = canvas.toDataURL('image/jpeg', 0.94).split(',')[1];
      images.push(Uint8Array.from(atob(encoded), ch => ch.charCodeAt(0)));
      canvas.width = canvas.height = 0;
    }
  }
  return assembleReleasePDF(images);
}

const PDF_WIDTH = 1224;
const PDF_HEIGHT = 1584;
async function renderReleasePages(r){
 const W=PDF_WIDTH,H=PDF_HEIGHT,M=100, pages=[];let c,g,y;
 function page(){c=document.createElement('canvas');c.width=W;c.height=H;g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,W,H);g.fillStyle='#183d36';g.font='bold 28px sans-serif';g.fillText('KIDCONCEPT / FIELD RELEASE',M,80);g.fillStyle='#15251f';y=140;pages.push(c)}
 function line(s,size=27,bold=false){if(y>H-150)page();g.font=(bold?'bold ':'')+size+'px sans-serif';g.fillText(s,M,y);y+=size*1.45}
 function paragraph(s,size=27,bold=false){for(const p of String(s).split('\n')){let row='';for(const ch of p){g.font=(bold?'bold ':'')+size+'px sans-serif';if(g.measureText(row+ch).width>W-2*M&&row){const i=row.lastIndexOf(' ');if(i>0){line(row.slice(0,i),size,bold);row=row.slice(i+1)+ch}else{line(row,size,bold);row=ch}}else row+=ch}line(row,size,bold)}y+=12}
 page();paragraph('Documentary appearance release',38,true);
 for(const [k,v] of Object.entries({'Production':r.production,'Producer / rights holder':r.producer,'Participant':r.participant,'Contact':r.contact||'Not provided','Filming location':r.location,'Date':r.date,'Record ID':r.id,'Signed at (UTC)':r.signedAt}))paragraph(k+': '+v,25);
 paragraph('Release terms',32,true);paragraph(r.terms);
 const consentText = r.adult === 'on'
   ? 'Participant confirms age 18 or older and agrees to the release and electronic signature.'
   : 'Participant agrees to the release and electronic signature.';
 paragraph(consentText, 26);
 if(y+330>H-130)page();line('Participant signature',30,true);
 const img=new Image();img.src=r.signature;await img.decode();g.drawImage(img,M,y,960,320);
 for(let i=0;i<pages.length;i++){const a=pages[i].getContext('2d');a.fillStyle='#52645c';a.font='22px sans-serif';a.fillText(r.id+'  |  Page '+(i+1)+' of '+pages.length,M,H-65)}
 return pages;
}

function assembleReleasePDF(images) {
 const W=PDF_WIDTH,H=PDF_HEIGHT;
 const enc=new TextEncoder(),parts=[],offsets=[0];let length=0;
 function push(x){const b=typeof x==='string'?enc.encode(x):x;parts.push(b);length+=b.length}
 function obj(i,s,bytes){offsets[i]=length;push(i+' 0 obj\n'+s);if(bytes){push('\nstream\n');push(bytes);push('\nendstream')}push('\nendobj\n')}
 push('%PDF-1.4\n');obj(1,'<< /Type /Catalog /Pages 2 0 R >>');obj(2,'<< /Type /Pages /Count '+images.length+' /Kids ['+images.map((_,i)=>(3+i*3)+' 0 R').join(' ')+'] >>');
 for(let i=0;i<images.length;i++){const n=3+i*3;const jpg=images[i];const stream=enc.encode('q 612 0 0 792 0 0 cm /Im0 Do Q');obj(n,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /XObject << /Im0 '+(n+1)+' 0 R >> >> /Contents '+(n+2)+' 0 R >>');obj(n+1,'<< /Type /XObject /Subtype /Image /Width '+W+' /Height '+H+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+jpg.length+' >>',jpg);obj(n+2,'<< /Length '+stream.length+' >>',stream)}
 const start=length;push('xref\n0 '+offsets.length+'\n0000000000 65535 f \n');for(const o of offsets.slice(1))push(String(o).padStart(10,'0')+' 00000 n \n');push('trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+start+'\n%%EOF\n');return new Blob(parts,{type:'application/pdf'})
}
