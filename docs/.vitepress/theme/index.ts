import '@teselia/amount'
import '@teselia/date'
import '@teselia/file'
import '@teselia/multiselect'
import '@teselia/otp'
import '@teselia/password'
import '@teselia/phone'
import '@teselia/select'
import type { Theme } from 'vitepress'
import DefaultTheme from 'vitepress/theme'
import AmountDemo from './components/AmountDemo.vue'
import ComponentGrid from './components/ComponentGrid.vue'
import DateDemo from './components/DateDemo.vue'
import FileDemo from './components/FileDemo.vue'
import MultiselectDemo from './components/MultiselectDemo.vue'
import OtpDemo from './components/OtpDemo.vue'
import PasswordDemo from './components/PasswordDemo.vue'
import PhoneDemo from './components/PhoneDemo.vue'
import SelectDemo from './components/SelectDemo.vue'
import './custom.css'
import './demo.css'

export default {
  extends: DefaultTheme,
  enhanceApp({ app }) {
    app.component('AmountDemo', AmountDemo)
    app.component('ComponentGrid', ComponentGrid)
    app.component('DateDemo', DateDemo)
    app.component('FileDemo', FileDemo)
    app.component('MultiselectDemo', MultiselectDemo)
    app.component('OtpDemo', OtpDemo)
    app.component('PasswordDemo', PasswordDemo)
    app.component('PhoneDemo', PhoneDemo)
    app.component('SelectDemo', SelectDemo)
  },
} satisfies Theme
