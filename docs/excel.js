'use strict';
// Minimal Open XML workbook. Inline strings preserve phone numbers and prevent formulas.
function makeExcel(rows){
  const encode=s=>new TextEncoder().encode(s);
  const xml=s=>String(s).replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g,'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
  const doc='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  const ns='http://schemas.openxmlformats.org/spreadsheetml/2006/main';
  const rel='http://schemas.openxmlformats.org/package/2006/relationships';
  const content='application/vnd.openxmlformats-officedocument.spreadsheetml.';
  const files={
    '[Content_Types].xml':`<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${content}sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="${content}worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="${content}styles+xml"/></Types>`,
    '_rels/.rels':`<Relationships xmlns="${rel}"><Relationship Id="rId1" Type="${doc}/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    'xl/workbook.xml':`<workbook xmlns="${ns}" xmlns:r="${doc}"><sheets><sheet name="Circles" sheetId="1" r:id="rId1"/></sheets></workbook>`,
    'xl/_rels/workbook.xml.rels':`<Relationships xmlns="${rel}"><Relationship Id="rId1" Type="${doc}/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="${doc}/styles" Target="styles.xml"/></Relationships>`,
    'xl/styles.xml':`<styleSheet xmlns="${ns}"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><color rgb="FFFFFFFF"/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF126B59"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFill="1" applyFont="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`,
    'xl/worksheets/sheet1.xml':`<worksheet xmlns="${ns}"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols><col min="1" max="1" width="30" customWidth="1"/><col min="2" max="8" width="22" customWidth="1"/><col min="9" max="13" width="16" customWidth="1"/></cols><sheetData>${rows.map((row,i)=>`<row r="${i+1}">${row.map((v,j)=>{
      const attr=`r="${String.fromCharCode(65+j)}${i+1}" s="${i===0?1:0}"`;
      return Number.isFinite(v)?`<c ${attr}><v>${v}</v></c>`:`<c ${attr} t="inlineStr"><is><t xml:space="preserve">${xml(v)}</t></is></c>`
    }).join('')}</row>`).join('')}</sheetData><autoFilter ref="A1:M${rows.length}"/></worksheet>`
  };
  const u16=x=>[x&255,(x>>>8)&255],u32=x=>[...u16(x),...u16(x>>>16)];
  const entries=[],central=[];let offset=0;
  for(const [name,value] of Object.entries(files)){
    const payload=encode(value),n=encode(name);
    let crc=-1;for(const b of payload){crc^=b;for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)}
    const meta=[20,0,0,0,0,0,0,0,33,0,...u32(~crc),...u32(payload.length),...u32(payload.length),...u16(n.length),0,0];
    const head=Uint8Array.from([80,75,3,4,...meta,...n]);
    entries.push(head,payload);
    central.push(80,75,1,2,20,0,...meta,...Array(10).fill(0),...u32(offset),...n);
    offset+=head.length+payload.length
  }
  const length=u16(Object.keys(files).length);
  return new Blob([...entries,Uint8Array.from(central),Uint8Array.from([80,75,5,6,0,0,0,0,...length,...length,...u32(central.length),...u32(offset),0,0])],{type:content+'sheet'})
}
if(typeof module!=='undefined')module.exports=makeExcel;
