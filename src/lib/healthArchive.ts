import { strFromU8, unzipSync } from 'fflate'

const MAX_ZIP = 48*1024*1024
const MAX_XML = 80*1024*1024
const MAX_CANDIDATES = 8
const MAX_ENTRIES = 20000

// Apple localizes the export basename and some ZIP encoders mislabel UTF-8.
// The XML root, not its filename, determines the actual HealthData export.
function isCandidate(name: string): boolean {
  const parts=name.replaceAll('\\','/').split('/')
  if(parts.length>2 || parts.some(p=>!p||p==='.'||p==='..'||p.startsWith('.')||p.toLowerCase()==='__macosx')) return false
  const leaf=parts.at(-1)!.normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase()
  if(!leaf.endsWith('.xml')) return false
  return !/(?:^|[_ .-])(?:cda|clinical|clinico|clinica|clinicos|clinicas|route|routes|ruta|rutas)(?:[_ .-]|$)/i.test(leaf)
}
function looksLikeHealthData(xml:string):boolean{
  // Only inspect a bounded prefix. Do not interpret DTD/entity declarations.
  // The actual parser verifies the full document and rejects DTD entities.
  const header=xml.slice(0,128*1024).replace(/^\uFEFF/,'')
    .replace(/^\s*<\?xml\s[\s\S]*?\?>/i,'')
    .replace(/<!--[\s\S]*?-->/g,'')
    .replace(/^\s*<!DOCTYPE\s+HealthData\s*(?:\[[\s\S]*?\]\s*)?>/i,'')
  return /^\s*<HealthData(?:\s|\/?>)/.test(header)
}

export function extractHealthXml(input:Uint8Array):string{
  if(input.byteLength>MAX_ZIP) throw new Error('El ZIP supera 48 MB. Extrae el XML de Apple Salud en Archivos y vuelve a elegirlo.')
  let count=0,total=0,all=0
  const entries=new Map<string,number>()
  let content:Record<string,Uint8Array>
  try{
    content=unzipSync(input,{filter:entry=>{
      if(++all>MAX_ENTRIES)throw Error('ZIP con demasiados archivos.')
      if(!isCandidate(entry.name))return false
      if(entries.has(entry.name))throw Error('ZIP con entradas XML repetidas. No se puede identificar de forma inequívoca la exportación.')
      if(!Number.isSafeInteger(entry.originalSize)||entry.originalSize<0||!Number.isSafeInteger(entry.size)||entry.size<0)throw Error('Tamaño XML no válido.')
      if(++count>MAX_CANDIDATES || (total+=entry.originalSize)>MAX_XML || entry.size>MAX_ZIP) throw Error('ZIP con demasiados XML o más de 80 MB de XML descomprimido. Extrae el XML de Apple Salud y vuelve a elegirlo.')
      entries.set(entry.name,entry.originalSize)
      return true
    }})
  }catch(e){if(e instanceof Error&&/^(ZIP con|Tamaño XML)/.test(e.message))throw e;throw Error('No se pudo leer este ZIP. Comprueba que sea una exportación completa de Apple Salud.')}
  let selected:string|null=null,actualTotal=0
  for(const [name,bytes] of Object.entries(content)){
    actualTotal+=bytes.byteLength
    if(bytes.byteLength!==entries.get(name)||actualTotal>MAX_XML)throw Error('El ZIP contiene tamaños XML incoherentes.')
    const xml=strFromU8(bytes)
    if(!looksLikeHealthData(xml))continue
    if(selected!==null)throw Error('Hay más de un XML HealthData en el ZIP. Extrae y selecciona únicamente la exportación que quieras importar.')
    selected=xml
  }
  if(selected===null)throw Error('No se encontró un XML de Apple Salud con raíz HealthData dentro del ZIP.')
  return selected
}

export async function loadHealthExport(file:File):Promise<string>{
  const name=file.name.toLowerCase()
  if(name.endsWith('.zip')){
    if(file.size>MAX_ZIP)throw Error('El ZIP supera 48 MB. Extrae el XML de Apple Salud en Archivos y vuelve a elegirlo.')
    return extractHealthXml(new Uint8Array(await file.arrayBuffer()))
  }
  if(name.endsWith('.xml')){
    if(file.size>MAX_XML)throw Error('El XML supera 80 MB.')
    return file.text()
  }
  throw Error('Selecciona el ZIP o XML de Apple Salud.')
}
