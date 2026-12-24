import 'vue'

declare module 'vue' {
  interface InputHTMLAttributes {
    passwordrules?: string
  }
}
