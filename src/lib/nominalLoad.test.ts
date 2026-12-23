import { expect,it } from 'vitest'
import { SEATED_CALF_SEED, LINEAR_LEG_PRESS_SEED } from './manualExercise'
import { nominalLoad, nominalText } from './nominalLoad'
it('displays 43+2×15=73 only on the documented machine',()=>{
 expect(nominalLoad(SEATED_CALF_SEED,15)).toBe(73)
 expect(nominalText(SEATED_CALF_SEED,15)).toContain('73 kg nominales')
 expect(nominalLoad(SEATED_CALF_SEED,0)).toBe(43)
 expect(nominalLoad(SEATED_CALF_SEED,null)).toBeNull()
 expect(nominalLoad(SEATED_CALF_SEED,-1)).toBeNull()
 expect(nominalLoad({...SEATED_CALF_SEED,name:'Gemelo en Smith'},15)).toBeNull()
 expect(nominalLoad({...SEATED_CALF_SEED,fixed_note:null},15)).toBeNull()
})

it('linear leg press 47+2×25 = 97 without mixing variants',()=>{expect(nominalLoad(LINEAR_LEG_PRESS_SEED,25)).toBe(97);expect(nominalText(LINEAR_LEG_PRESS_SEED,25)).toBe('97 kg nominales (base 47 kg)');expect(nominalLoad({...LINEAR_LEG_PRESS_SEED,name:'Prensa de piernas'},25)).toBeNull()})
