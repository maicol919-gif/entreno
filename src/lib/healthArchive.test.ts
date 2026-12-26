import {describe,it,expect} from 'vitest'
import {zipSync,strToU8} from 'fflate'
import {extractHealthXml,loadHealthExport} from './healthArchive'
const health='<?xml version="1.0" encoding="UTF-8"?>\n<!DOCTYPE HealthData [<!ELEMENT HealthData ANY>]>\n<HealthData locale="es_ES"></HealthData>'
const cda='<?xml version="1.0"?><ClinicalDocument/>'
const zip=(entries:Record<string,string>)=>zipSync(Object.fromEntries(Object.entries(entries).map(([k,v])=>[k,strToU8(v)])))
describe('localized HealthData archive',()=>{
  it.each(['export.xml','exportación.xml','exportacion.xml','exportacio\u0301n.xml','exportaciÃ³n.xml','Gesundheitsdaten.xml','健康数据.xml'])('identifies %s by content',name=>{
    expect(extractHealthXml(zip({['apple_health_export/'+name]:health,'apple_health_export/exportación_cda.xml':cda,'apple_health_export/workout-routes/route.xml':'<gpx/>','__MACOSX/._exportación.xml':'unknown'}))).toBe(health)
  })
  it('supports direct root XML in ZIP and ignores unrelated XML',()=>{
    expect(extractHealthXml(zip({'exportación.xml':health,'notes.xml':'<notes><HealthData/></notes>'}))).toBe(health)
  })
  it('rejects archives containing only clinical data',()=>expect(()=>extractHealthXml(zip({'export_cda.xml':health,'notes.xml':cda}))).toThrow(/No se encontró/))
  it('rejects multiple true HealthData files',()=>expect(()=>extractHealthXml(zip({'export.xml':health,'exportación.xml':health}))).toThrow(/más de un XML HealthData/))
  it('rejects traversal and nested unrelated xml',()=>expect(()=>extractHealthXml(zip({'../export.xml':health,'a/b/export.xml':health,'notes.xml':'<Other><HealthData/></Other>'}))).toThrow(/No se encontró/))
  it('bounds candidates',()=>expect(()=>extractHealthXml(zip(Object.fromEntries(Array.from({length:9},(_,i)=>[i+'.xml',health]))))).toThrow(/demasiados XML/))
  it('bounds declared expansion before inflation',()=>{
    // Use a stored entry so fflate's new deflate ratio check does not intercept
    // this fixture first. It must still hit our own stricter 80 MB budget.
    const bytes=zipSync({'export.xml':strToU8(health)},{level:0});const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength)
    let central=false
    for(let i=0;i<bytes.length-25;i++)if(view.getUint32(i,true)===0x02014b50){view.setUint32(i+24,81*1024*1024,true);central=true;break}
    expect(central).toBe(true)
    expect(()=>extractHealthXml(bytes)).toThrow(/80 MB/)
  })
  it('rejects an impossible declared deflate ratio before allocating output',()=>{
    const bytes=zip({'export.xml':health});const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength)
    let central=false
    for(let i=0;i<bytes.length-25;i++)if(view.getUint32(i,true)===0x02014b50){view.setUint32(i+24,81*1024*1024,true);central=true;break}
    expect(central).toBe(true)
    expect(()=>extractHealthXml(bytes)).toThrow(/No se pudo leer este ZIP/)
  })
  it('rejects invalid archive',()=>expect(()=>extractHealthXml(strToU8('not zip'))).toThrow(/No se pudo leer/))
  it('supports direct XML regardless of localized basename',async()=>{
    expect(await loadHealthExport(new File([health],'exportación.xml'))).toBe(health)
  })
})
