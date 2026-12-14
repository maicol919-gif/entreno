import { describe, expect, it } from 'vitest'
import { apexForearm, missingApexForearm } from './apexForearm'
import { GUIDES } from '../data/guides'
import { durationSlots, sessionOptions } from './sessionDesign'
import { exerciseLibraryFamily } from './exerciseLibrary'
import { sideChangeSeconds } from './unilateral'
import type {Exercise, RoutineItem} from '../types'

const catalog = missingApexForearm([]).map((e,i) => ({...e,id:'apex-'+i,available:true,bar_kg:0}) as Exercise)
const existing={...catalog[0],id:'existing',name:'Flexión de muñeca mancuerna sentado'}
const item = {id:'row',day_id:'A',exercise_id:existing.id,position:1,sets:2,rep_min:12,rep_max:15,start_week:1,rir_target:3,block:null,note:null} as RoutineItem

describe('Apex Forearm',()=>{
  it('creates only missing variants, with five separate guides',()=>{
    expect(missingApexForearm([catalog[0]])).toHaveLength(4)
    expect(missingApexForearm(catalog)).toEqual([])
    expect(new Set(apexForearm.map(e=>GUIDES[e.name])).size).toBe(5)
  })
  it('lets the user choose all five without adding them to the automatic duration extras',()=>{
    const chosen=sessionOptions(existing,[existing,...catalog],[item],false,[],false,[],true)
    expect(chosen.map(e=>e.id)).toEqual(expect.arrayContaining(catalog.map(e=>e.id)))
    expect(durationSlots([item],[item],[existing,...catalog],2,'A').extras).toEqual([])
  })
  it('groups the bar flexion with its existing family and changes sides only for rotation',()=>{
    expect(exerciseLibraryFamily(existing)).toEqual(exerciseLibraryFamily(catalog[4]))
    expect(catalog.map(e=>sideChangeSeconds(e.name))).toEqual([15,null,null,null,null])
  })
})
