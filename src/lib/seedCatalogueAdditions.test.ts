import {describe,it,expect} from 'vitest'
import {CANONICAL_NEW_ACCOUNT_VARIANTS} from './seedCatalogueAdditions'
import {GUIDES} from '../data/guides'
import {getAnimatedGuide} from '../data/animatedGuides'
describe('generic new-account catalogue variants',()=>{
 it('has unique names and complete local 3D and written guidance',()=>{
   expect(CANONICAL_NEW_ACCOUNT_VARIANTS).toHaveLength(33)
   expect(new Set(CANONICAL_NEW_ACCOUNT_VARIANTS.map(ex=>ex.name)).size).toBe(33)
   for(const exercise of CANONICAL_NEW_ACCOUNT_VARIANTS){
     const animation=getAnimatedGuide(exercise.name)
     expect(animation,exercise.name).toBeTruthy();expect(GUIDES[exercise.name]??(animation&&GUIDES[animation.guideName]),exercise.name).toBeTruthy()
   }
 })
 it('supplies the foundational wrist flexion and extension options without merging units or the strict lateral alias',()=>{
   const names=CANONICAL_NEW_ACCOUNT_VARIANTS.map(ex=>ex.name)
   expect(names).toEqual(expect.arrayContaining(['Flexión de muñeca polea baja','Extensión de muñeca polea baja','Flexión de muñeca mancuerna sentado','Extensión de muñeca mancuerna sentado','Gemelo en prensa','Press plano con mancuernas']))
   expect(names).not.toContain('Elevación lateral en polea');expect(names).not.toContain('Prensa lineal inclinada de discos (Linear Leg Press)')
 })
})
