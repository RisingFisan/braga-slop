import catalogue from '../world/house-kit.json' with {type:'json'}

// Versioned single-family house kit catalogue (world/house-kit.json). The
// catalogue is the single source of truth for archetype ids, parameter enums
// and ranges; house edit records in authoring.ts store overrides only and are
// validated against this schema. Validated at module load like the world
// manifest, so an invalid catalogue fails every consumer immediately.

export type HouseParameterType='int'|'number'|'colour'|'bool'|'enum'
export interface HouseParameter{
  type:HouseParameterType;min?:number;max?:number;values?:string[]
  default?:unknown;unit?:string;note?:string
}
export type HouseSchema=Record<string,Record<string,HouseParameter>>
export interface HouseArchetype{
  id:string;label:string;treatments:string[];rationale:string
  defaults:Record<string,Record<string,unknown>>
  variants:Record<string,Record<string,unknown>>
}
export interface HouseKit{
  version:number;units:string;axes:string;status:string;note:string
  parameterSchema:HouseSchema;archetypes:HouseArchetype[]
  bespokeExcluded:{treatment:string;building?:number;reason:string}[]
  treatmentToArchetype:Record<string,string>
}

const parameterTypes=new Set(['int','number','colour','bool','enum'])
const topLevelKeys=new Set(['version','units','axes','status','note','parameterSchema','archetypes','bespokeExcluded','treatmentToArchetype'])
const archetypeKeys=new Set(['id','label','treatments','rationale','defaults','variants'])

const within=(p:HouseParameter,value:number)=>
  (p.min===undefined||value>=p.min)&&(p.max===undefined||value<=p.max)

function conforms(p:HouseParameter,value:unknown):boolean{
  switch(p.type){
    case 'int': return typeof value==='number'&&Number.isInteger(value)&&within(p,value)
    case 'number': return typeof value==='number'&&Number.isFinite(value)&&within(p,value)
    case 'colour': return typeof value==='number'&&Number.isInteger(value)&&value>=0&&value<=0xffffff
    case 'bool': return typeof value==='boolean'
    case 'enum': return typeof value==='string'&&(p.values??[]).includes(value)
  }
}

function checkOverrides(overrides:Record<string,unknown>,schema:HouseSchema,what:string){
  if(!overrides||typeof overrides!=='object'||Array.isArray(overrides)) throw Error('Invalid '+what)
  for(const [group,fields] of Object.entries(overrides)){
    const parameters=schema[group]
    if(!parameters) throw Error('Unknown house parameter group '+group+' in '+what)
    if(!fields||typeof fields!=='object'||Array.isArray(fields)) throw Error('Invalid '+what+' group '+group)
    for(const [field,value] of Object.entries(fields)){
      const parameter=parameters[field]
      if(!parameter) throw Error('Unknown house parameter '+group+'.'+field+' in '+what)
      if(!conforms(parameter,value)) throw Error('Invalid house parameter '+group+'.'+field+' in '+what)
    }
  }
}

export function validateHouseKit(kit:HouseKit){
  if(!kit||typeof kit!=='object'||Array.isArray(kit)) throw Error('Invalid house kit')
  for(const key of Object.keys(kit)) if(!topLevelKeys.has(key)) throw Error('Unknown house kit field '+key)
  if(kit.version!==1||kit.units!=='metres'||kit.axes!=='x-east,z-south,y-up') throw Error('Invalid house kit header')
  const schema=kit.parameterSchema
  if(!schema||typeof schema!=='object'||Array.isArray(schema)) throw Error('Missing house kit parameter schema')
  for(const [group,fields] of Object.entries(schema)){
    if(!fields||typeof fields!=='object'||Array.isArray(fields)) throw Error('Invalid house kit group '+group)
    for(const [field,p] of Object.entries(fields)){
      if(!p||typeof p!=='object'||!parameterTypes.has(p.type)) throw Error('Invalid house kit parameter '+group+'.'+field)
      if(p.type==='enum'&&(!Array.isArray(p.values)||!p.values.length||p.values.some(v=>typeof v!=='string')))
        throw Error('Invalid house kit enum '+group+'.'+field)
      if(p.min!==undefined&&(typeof p.min!=='number'||!Number.isFinite(p.min))||
        p.max!==undefined&&(typeof p.max!=='number'||!Number.isFinite(p.max))||
        p.min!==undefined&&p.max!==undefined&&p.min>p.max)
        throw Error('Invalid house kit range '+group+'.'+field)
      // A null default marks a value derived at bake time (see its note).
      if(p.default!==undefined&&p.default!==null&&!conforms(p,p.default))
        throw Error('Invalid house kit default '+group+'.'+field)
    }
  }
  if(!Array.isArray(kit.archetypes)||!kit.archetypes.length) throw Error('Missing house kit archetypes')
  const ids=new Set<string>()
  for(const a of kit.archetypes){
    if(!a||typeof a!=='object'||Array.isArray(a)) throw Error('Invalid house archetype')
    for(const key of Object.keys(a)) if(!archetypeKeys.has(key)) throw Error('Unknown house archetype field '+key)
    if(typeof a.id!=='string'||!/^[a-z][a-z0-9-]*$/.test(a.id)||ids.has(a.id))
      throw Error('Invalid or duplicate house archetype '+a.id)
    ids.add(a.id)
    if(!Array.isArray(a.treatments)||a.treatments.some(t=>typeof t!=='string'))
      throw Error('Invalid treatments for '+a.id)
    checkOverrides(a.defaults,schema,'archetype '+a.id+' defaults')
    if(!a.variants||typeof a.variants!=='object'||Array.isArray(a.variants)) throw Error('Invalid variants for '+a.id)
    for(const [treatment,variant] of Object.entries(a.variants)){
      if(!variant||typeof variant!=='object'||Array.isArray(variant)) throw Error('Invalid variant '+treatment)
      const {note,...overrides}=variant
      if(note!==undefined&&typeof note!=='string') throw Error('Invalid variant note '+treatment)
      checkOverrides(overrides,schema,'archetype '+a.id+' variant '+treatment)
    }
  }
  const map=kit.treatmentToArchetype
  if(!map||typeof map!=='object'||Array.isArray(map)) throw Error('Missing house kit treatment map')
  for(const [treatment,target] of Object.entries(map))
    if(typeof target!=='string'||target!=='bespoke'&&!ids.has(target)) throw Error('Invalid treatment mapping '+treatment)
  for(const a of kit.archetypes) for(const treatment of a.treatments)
    if(map[treatment]!==a.id) throw Error('Treatment '+treatment+' does not map to '+a.id)
  if(!Array.isArray(kit.bespokeExcluded)) throw Error('Missing house kit bespoke exclusions')
  for(const b of kit.bespokeExcluded){
    if(!b||typeof b!=='object'||typeof b.treatment!=='string'||map[b.treatment]!=='bespoke')
      throw Error('Invalid bespoke exclusion')
  }
}

const kit=catalogue as unknown as HouseKit
validateHouseKit(kit)
export const houseKit=kit
export const houseSchema=kit.parameterSchema
export const archetypes:ReadonlyMap<string,HouseArchetype>=new Map(kit.archetypes.map(a=>[a.id,a]))

// Schema-driven check of one house edit override value against the catalogue.
// Returns an error message, or undefined when the value conforms.
export function houseFieldIssue(group:string,field:string,value:unknown):string|undefined{
  const parameters=houseSchema[group]
  if(!parameters) return 'unknown house group '+group
  const parameter=parameters[field]
  if(!parameter) return 'unknown house field '+group+'.'+field
  return conforms(parameter,value)?undefined:'invalid house '+group+'.'+field
}

// Effective homes for a house record: the edit override, else the archetype
// default, else the schema default. entrances[] must match this count.
export function homesFor(archetype:HouseArchetype,massing:Record<string,unknown>|undefined):number{
  const override=massing?.homes
  if(typeof override==='number') return override
  const fallback=archetype.defaults.massing?.homes
  if(typeof fallback==='number') return fallback
  const parameter=houseSchema.massing?.homes
  return typeof parameter?.default==='number'?parameter.default:1
}
