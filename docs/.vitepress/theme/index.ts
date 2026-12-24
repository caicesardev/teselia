import '@teselia/date'
import '@teselia/otp'
import '@teselia/password'
import '@teselia/phone'
import type { Theme } from 'vitepress'
import DefaultTheme from 'vitepress/theme'
import BirthdayAutofillSpike from './components/BirthdayAutofillSpike.vue'
import ComponentGrid from './components/ComponentGrid.vue'
import DateDemo from './components/DateDemo.vue'
import OtpDemo from './components/OtpDemo.vue'
import PasswordDemo from './components/PasswordDemo.vue'
import PhoneDemo from './components/PhoneDemo.vue'
import './custom.css'
import './demo.css'

export default {
  extends: DefaultTheme,
  enhanceApp({ app }) {
    app.component('BirthdayAutofillSpike', BirthdayAutofillSpike)
    app.component('ComponentGrid', ComponentGrid)
    app.component('DateDemo', DateDemo)
    app.component('OtpDemo', OtpDemo)
    app.component('PasswordDemo', PasswordDemo)
    app.component('PhoneDemo', PhoneDemo)
  },
} satisfies Theme
