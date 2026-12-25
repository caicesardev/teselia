<template>
  <div class="demo-stack">
    <fieldset class="demo-options">
      <legend>Language</legend>
      <label v-for="language in LANGUAGES" :key="language.lang">
        <input v-model="selected" type="radio" :value="language" /> {{ language.name }}
      </label>
    </fieldset>

    <form class="demo" @submit.prevent="showSubmittedData" @reset="clearSubmittedData" @change="showValues">
      <div class="demo-fields" :lang="selected.lang" :dir="selected.dir">
        <tes-select ref="country" name="country" :label="selected.country" required v-bind="selected.texts">
          <option
            v-for="option in countries"
            :key="option.code"
            :value="option.code"
            :data-keywords="KEYWORDS[option.code]"
          >
            {{ option.name }}
          </option>
        </tes-select>

        <tes-select ref="province" name="province" :label="selected.province" v-bind="selected.texts">
          <optgroup v-for="community in communities" :key="community.name" :label="community.name">
            <option v-for="name in community.provinces" :key="name">{{ name }}</option>
          </optgroup>
        </tes-select>
      </div>

      <div class="demo-actions">
        <button type="submit">Submit</button>
        <button type="reset">Reset</button>
      </div>

      <dl class="demo-readout">
        <div>
          <dt>country</dt>
          <dd><code>{{ JSON.stringify(values.country) }}</code></dd>
        </div>
        <div>
          <dt>province</dt>
          <dd><code>{{ JSON.stringify(values.province) }}</code></dd>
        </div>
      </dl>

      <div class="demo-result" role="status">
        <template v-if="submitted">
          <span class="demo-result-label">FormData</span>
          <code>{{ JSON.stringify(submitted) }}</code>
        </template>
      </div>
    </form>
  </div>
</template>

<script setup lang="ts">
import type { TesSelectElement } from '@teselia/select'
import { computed, onMounted, reactive, ref, shallowRef, useTemplateRef } from 'vue'

const LANGUAGES = [
  { lang: 'en', name: 'English', dir: 'ltr', country: 'Country', province: 'Province of Spain', texts: {} },
  {
    lang: 'es',
    name: 'Spanish',
    dir: 'ltr',
    country: 'País',
    province: 'Provincia',
    texts: {
      'text-required': 'Elige una opción',
      'text-unknown': 'Elige una opción de la lista',
      'text-results': 'Opciones disponibles: {count}',
      'text-result': 'Opción disponible: {option}',
      'text-no-results': 'No hay opciones con ese texto',
    },
  },
  {
    lang: 'ar',
    name: 'Arabic',
    dir: 'rtl',
    country: 'البلد',
    province: 'المقاطعة',
    texts: {
      'text-required': 'اختر خيارًا',
      'text-unknown': 'اختر خيارًا من القائمة',
      'text-results': 'الخيارات المتاحة: {count}',
      'text-result': 'الخيار المتاح: {option}',
      'text-no-results': 'لا توجد خيارات',
    },
  },
]

const COUNTRY_CODES =
  'AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW'

const KEYWORDS: Record<string, string> = {
  GB: 'UK England Scotland Wales Inglaterra Escocia',
  NL: 'Holland Holanda',
  US: 'USA EEUU',
}

const COMMUNITIES = [
  { name: 'Andalucía', provinces: ['Almería', 'Cádiz', 'Córdoba', 'Granada', 'Huelva', 'Jaén', 'Málaga', 'Sevilla'] },
  { name: 'Aragón', provinces: ['Huesca', 'Teruel', 'Zaragoza'] },
  { name: 'Canarias', provinces: ['Las Palmas', 'Santa Cruz de Tenerife'] },
  { name: 'Castilla-La Mancha', provinces: ['Albacete', 'Ciudad Real', 'Cuenca', 'Guadalajara', 'Toledo'] },
  {
    name: 'Castilla y León',
    provinces: ['Ávila', 'Burgos', 'León', 'Palencia', 'Salamanca', 'Segovia', 'Soria', 'Valladolid', 'Zamora'],
  },
  { name: 'Cataluña', provinces: ['Barcelona', 'Girona', 'Lleida', 'Tarragona'] },
  { name: 'Comunitat Valenciana', provinces: ['Alicante', 'Castellón', 'Valencia'] },
  { name: 'Extremadura', provinces: ['Badajoz', 'Cáceres'] },
  { name: 'Galicia', provinces: ['A Coruña', 'Lugo', 'Ourense', 'Pontevedra'] },
  { name: 'País Vasco', provinces: ['Álava', 'Bizkaia', 'Gipuzkoa'] },
  {
    name: 'Una provincia',
    provinces: ['Asturias', 'Cantabria', 'Illes Balears', 'La Rioja', 'Madrid', 'Murcia', 'Navarra'],
  },
  { name: 'Ciudades autónomas', provinces: ['Ceuta', 'Melilla'] },
]

const country = useTemplateRef<TesSelectElement>('country')
const province = useTemplateRef<TesSelectElement>('province')
const selected = shallowRef(LANGUAGES[0])
const isMounted = ref(false)
const values = reactive({ country: '', province: '' })
const submitted = ref<Record<string, FormDataEntryValue> | null>(null)

const communities = computed(() => (isMounted.value ? COMMUNITIES : []))

const countries = computed(() => {
  if (!isMounted.value) return []
  const { lang } = selected.value
  const names = new Intl.DisplayNames(lang, { type: 'region' })
  return COUNTRY_CODES.split(' ')
    .map((code) => ({ code, name: names.of(code) ?? code }))
    .sort((first, second) => first.name.localeCompare(second.name, lang))
})

function showValues(): void {
  values.country = country.value?.value ?? ''
  values.province = province.value?.value ?? ''
}

function showSubmittedData(event: SubmitEvent): void {
  submitted.value = Object.fromEntries(new FormData(event.target as HTMLFormElement))
}

function clearSubmittedData(): void {
  submitted.value = null
  setTimeout(showValues)
}

onMounted(() => (isMounted.value = true))
</script>

<style scoped>
.demo-fields {
  display: grid;
  gap: 1rem;
  inline-size: 100%;
}
</style>
