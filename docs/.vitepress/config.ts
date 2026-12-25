import { fileURLToPath } from 'node:url'
import { defineConfig, postcssIsolateStyles } from 'vitepress'

const isTeseliaElement = (tag: string): boolean => tag.startsWith('tes-')

const phoneSource = fileURLToPath(new URL('../../packages/phone/src/index.ts', import.meta.url))
const otpSource = fileURLToPath(new URL('../../packages/otp/src/index.ts', import.meta.url))
const passwordSource = fileURLToPath(new URL('../../packages/password/src/index.ts', import.meta.url))
const dateSource = fileURLToPath(new URL('../../packages/date/src/index.ts', import.meta.url))
const fileSource = fileURLToPath(new URL('../../packages/file/src/index.ts', import.meta.url))
const amountSource = fileURLToPath(new URL('../../packages/amount/src/index.ts', import.meta.url))
const multiselectSource = fileURLToPath(new URL('../../packages/multiselect/src/index.ts', import.meta.url))
const selectSource = fileURLToPath(new URL('../../packages/select/src/index.ts', import.meta.url))

export default defineConfig({
  lang: 'en',
  title: 'Teselia',
  description:
    'Accessible micro components built with Vue 3, shipped as framework-agnostic Web Components. WCAG 2.2 AA by default.',
  head: [['link', { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' }]],
  cleanUrls: true,
  lastUpdated: true,
  sitemap: { hostname: 'https://teselia.caicesardev.com' },

  vue: {
    template: {
      compilerOptions: { isCustomElement: isTeseliaElement },
    },
  },

  vite: {
    css: {
      postcss: { plugins: [postcssIsolateStyles({ includeFiles: [/vp-doc\.css/] })] },
    },
    resolve: {
      alias: {
        '@teselia/phone': phoneSource,
        '@teselia/otp': otpSource,
        '@teselia/password': passwordSource,
        '@teselia/date': dateSource,
        '@teselia/file': fileSource,
        '@teselia/amount': amountSource,
        '@teselia/select': selectSource,
        '@teselia/multiselect': multiselectSource,
      },
    },
  },

  themeConfig: {
    nav: [
      { text: 'Phone', link: '/phone' },
      { text: 'OTP', link: '/otp' },
      { text: 'Password', link: '/password' },
      { text: 'Date', link: '/date' },
      { text: 'File', link: '/file' },
      { text: 'Amount', link: '/amount' },
      { text: 'Select', link: '/select' },
      { text: 'Multiselect', link: '/multiselect' },
    ],

    sidebar: [
      {
        text: 'Components',
        items: [
          { text: 'Phone', link: '/phone' },
          { text: 'OTP', link: '/otp' },
          { text: 'Password', link: '/password' },
          { text: 'Date', link: '/date' },
          { text: 'File', link: '/file' },
          { text: 'Amount', link: '/amount' },
          { text: 'Select', link: '/select' },
          { text: 'Multiselect', link: '/multiselect' },
        ],
      },
    ],

    socialLinks: [{ icon: 'github', link: 'https://github.com/caicesardev/teselia' }],

    editLink: {
      pattern: 'https://github.com/caicesardev/teselia/edit/main/docs/:path',
      text: 'Edit this page on GitHub',
    },

    footer: {
      message: 'Released under the MIT License.',
      copyright: 'Teselia by caicesardev',
    },

    search: { provider: 'local' },
  },
})
