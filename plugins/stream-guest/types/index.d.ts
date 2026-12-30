declare module 'claude-code' {
  interface PluginState {
    'stream-guest': {
      /** Whether this chat wears the frog skin. */
      isOn: boolean
      /** The row that shows the Froooging bubble now; null while Claude is idle. */
      bubble: string | null
    }
  }
}
