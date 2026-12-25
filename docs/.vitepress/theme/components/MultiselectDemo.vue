<template>
  <div class="demo-stack">
    <fieldset class="demo-options">
      <legend>Language of the page</legend>
      <label v-for="language in LANGUAGES" :key="language.lang">
        <input v-model="selected" type="radio" :value="language" /> {{ language.name }}
      </label>
    </fieldset>

    <form class="demo" @submit.prevent="showSubmittedData" @reset="clearSubmittedData" @change="showValues">
      <div class="demo-fields" :lang="selected.lang" :dir="selected.dir">
        <tes-multiselect
          ref="spoken"
          name="languages"
          :label="selected.languages"
          :hint="selected.languagesHint"
          required
          v-bind="selected.texts"
        >
          <option v-for="option in languages" :key="option.code" :value="option.code">{{ option.name }}</option>
        </tes-multiselect>

        <tes-multiselect ref="provinces" name="provinces" :label="selected.provinces" :max-options="3" v-bind="selected.texts">
          <optgroup v-for="community in communities" :key="community.name" :label="community.name">
            <option v-for="name in community.provinces" :key="name">{{ name }}</option>
          </optgroup>
        </tes-multiselect>
      </div>

      <div class="demo-actions">
        <button type="submit">Submit</button>
        <button type="reset">Reset</button>
      </div>

      <dl class="demo-readout">
        <div>
          <dt>languages</dt>
          <dd><code>{{ JSON.stringify(values.languages) }}</code></dd>
        </div>
        <div>
          <dt>provinces</dt>
          <dd><code>{{ JSON.stringify(values.provinces) }}</code></dd>
        </div>
      </dl>

      <div class="demo-result" role="status">
        <template v-if="submitted">
          <span class="demo-result-label">FormData</span>
          <code>{{ submitted }}</code>
        </template>
      </div>
    </form>
  </div>
</template>

<script setup lang="ts">
import type { TesMultiselectElement } from '@teselia/multiselect'
import { computed, onMounted, reactive, ref, shallowRef, useTemplateRef } from 'vue'

const LANGUAGES = [
  {
    lang: 'en',
    name: 'English',
    dir: 'ltr',
    languages: 'Languages',
    languagesHint: 'The ones you can work in',
    provinces: 'Provinces of Spain where you work',
    texts: {},
  },
  {
    lang: 'es',
    name: 'Spanish',
    dir: 'ltr',
    languages: 'Lenguas',
    languagesHint: 'Aquellas en las que puedes trabajar',
    provinces: 'Provincias donde trabajas',
    texts: {
      'text-chosen': 'Elegidas: {count}',
      'text-chosen-max': 'Elegidas: {count} de {max}',
      'text-remove': 'Quitar {option}',
      'text-added': 'Añadida: {option}',
      'text-removed': 'Quitada: {option}',
      'text-already-chosen': 'Ya estaba elegida: {option}',
      'text-results': 'Opciones disponibles: {count}',
      'text-result': 'Opción disponible: {option}',
      'text-no-results': 'No hay opciones con ese texto',
      'text-required': 'Elige al menos una opción',
      'text-unknown': 'Elige una opción de la lista',
      'text-max-options': 'Elige {max} opciones como máximo',
    },
  },
  {
    lang: 'ar',
    name: 'Arabic',
    dir: 'rtl',
    languages: 'اللغات',
    languagesHint: 'اللغات التي يمكنك العمل بها',
    provinces: 'المقاطعات التي تعمل فيها',
    texts: {
      'text-chosen': 'المختارة: {count}',
      'text-chosen-max': 'المختارة: {count} من {max}',
      'text-remove': 'إزالة {option}',
      'text-added': 'أضيف: {option}',
      'text-removed': 'أزيل: {option}',
      'text-already-chosen': 'مختار من قبل: {option}',
      'text-results': 'الخيارات المتاحة: {count}',
      'text-result': 'الخيار المتاح: {option}',
      'text-no-results': 'لا توجد خيارات',
      'text-required': 'اختر خيارًا واحدًا على الأقل',
      'text-unknown': 'اختر خيارًا من القائمة',
      'text-max-options': 'الحد الأقصى للخيارات: {max}',
    },
  },
]

const LANGUAGE_CODES =
  'af am ar az be bg bn bs ca cs cy da de el en es et eu fa fi fr ga gl gu ha he hi hr hu hy id ig is it ja ka kk km kn ko ku ky lo lt lv mg mk ml mn mr ms mt my nb ne nl pa pl ps pt ro ru si sk sl so sq sr sv sw ta te th tl tr uk ur uz vi wo xh yo zh zu'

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

const spoken = useTemplateRef<TesMultiselectElement>('spoken')
const provinces = useTemplateRef<TesMultiselectElement>('provinces')
const selected = shallowRef(LANGUAGES[0])
const isMounted = ref(false)
const values = reactive<Record<'languages' | 'provinces', string[]>>({ languages: [], provinces: [] })
const submitted = ref('')

const communities = computed(() => (isMounted.value ? COMMUNITIES : []))

const languages = computed(() => {
  if (!isMounted.value) return []
  const { lang } = selected.value
  const names = new Intl.DisplayNames(lang, { type: 'language' })
  return LANGUAGE_CODES.split(' ')
    .map((code) => ({ code, name: names.of(code) ?? code }))
    .sort((first, second) => first.name.localeCompare(second.name, lang))
})

function showValues(): void {
  values.languages = spoken.value?.value ?? []
  values.provinces = provinces.value?.value ?? []
}

function showSubmittedData(event: SubmitEvent): void {
  const data = new FormData(event.target as HTMLFormElement)
  submitted.value = decodeURIComponent(new URLSearchParams(data as unknown as Record<string, string>).toString())
}

function clearSubmittedData(): void {
  submitted.value = ''
  setTimeout(showValues)
}

onMounted(() => (isMounted.value = true))
</script>

<style scoped>
.demo-fields {
  display: grid;
  gap: 1.5rem;
  inline-size: 100%;
}
</style>
